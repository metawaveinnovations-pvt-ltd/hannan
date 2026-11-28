import { Router } from 'express';
import { db, getPermissionsMap, getSettingsMap, logAudit } from '../db.ts';
import {
  createSession,
  hashPassword,
  requireAuth,
  revokeSession,
  verifyPassword,
  type PortalRole,
} from '../security.ts';

export const authRouter = Router();

function isValidRole(role: unknown): role is PortalRole {
  return role === 'student' || role === 'teacher' || role === 'admin';
}

function getBootstrapStatus() {
  const envPasscode = (process.env.ADMIN_BOOTSTRAP_PASSCODE || '').trim();
  const adminWithPassword = db
    .prepare(
      `SELECT id FROM users WHERE role = 'admin' AND status = 'active' AND password_hash != '' LIMIT 1`
    )
    .get() as { id: number } | undefined;

  return {
    envPasscodeConfigured: Boolean(envPasscode),
    hasClaimedAdmin: Boolean(adminWithPassword),
    adminClaimRequired: !envPasscode && !adminWithPassword,
  };
}

authRouter.get('/bootstrap-status', (_req, res) => {
  const status = getBootstrapStatus();
  res.json({ adminClaimRequired: status.adminClaimRequired });
});

authRouter.post('/claim-admin', (req, res) => {
  const status = getBootstrapStatus();
  if (!status.adminClaimRequired) {
    res.status(409).json({
      error: 'Administrator account is already configured.',
    });
    return;
  }

  const { fullName, username, email, password } = req.body ?? {};
  const cleanName = typeof fullName === 'string' ? fullName.trim() : '';
  const cleanUsername =
    typeof username === 'string' ? username.trim().toLowerCase() : '';
  const cleanEmail =
    typeof email === 'string' ? email.trim().toLowerCase() : '';
  const rawPassword = typeof password === 'string' ? password : '';

  if (cleanName.length < 2) {
    res.status(400).json({ error: 'Please enter the administrator full name.' });
    return;
  }
  if (!/^[a-z0-9._-]{3,40}$/.test(cleanUsername)) {
    res.status(400).json({
      error: 'Username must be 3-40 characters (letters, numbers, ., _, -).',
    });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (rawPassword.length < 8) {
    res.status(400).json({
      error: 'Admin password must be at least 8 characters long.',
    });
    return;
  }

  const passwordHash = hashPassword(rawPassword);

  try {
    db.exec('BEGIN IMMEDIATE');
    const recheck = db
      .prepare(
        `SELECT id FROM users WHERE role = 'admin' AND password_hash != '' LIMIT 1`
      )
      .get();
    if (recheck) {
      db.exec('ROLLBACK');
      res.status(409).json({ error: 'Administrator account is already claimed.' });
      return;
    }

    const existingConflict = db
      .prepare('SELECT id FROM users WHERE lower(username) = ? OR lower(email) = ?')
      .get(cleanUsername, cleanEmail);

    if (existingConflict) {
      db.exec('ROLLBACK');
      res.status(409).json({
        error: 'That username or email is already assigned to another account. Please choose a unique admin email/username.',
      });
      return;
    }

    const result = db
      .prepare(`
        INSERT INTO users (username, email, password_hash, role, status, full_name)
        VALUES (?, ?, ?, 'admin', 'active', ?)
      `)
      .run(cleanUsername, cleanEmail, passwordHash, cleanName);

    const adminUserId = Number(result.lastInsertRowid);
    logAudit({
      actorUserId: adminUserId,
      actorName: cleanName,
      actorRole: 'admin',
      action: 'admin_account_claimed',
      entityType: 'user',
      entityId: adminUserId,
      details: { username: cleanUsername, email: cleanEmail },
    });
    db.exec('COMMIT');

    const session = createSession(adminUserId, 'admin', true);
    res.status(201).json({
      token: session.token,
      expiresAt: session.expiresAt,
      user: {
        userId: adminUserId,
        username: cleanUsername,
        email: cleanEmail,
        fullName: cleanName,
        phone: '',
        avatarUrl: '',
        role: 'admin',
      },
    });
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback failure
    }
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to create admin account.',
    });
  }
});

authRouter.post('/login', (req, res) => {
  const { identifier, password, role, rememberMe } = req.body ?? {};
  const cleanIdentifier =
    typeof identifier === 'string' ? identifier.trim().toLowerCase() : '';
  const rawPassword = typeof password === 'string' ? password : '';

  if (!isValidRole(role)) {
    res.status(400).json({ error: 'Please select a valid portal role.' });
    return;
  }
  if (!cleanIdentifier || !rawPassword) {
    res.status(400).json({
      error: 'Please enter your username/email and password.',
    });
    return;
  }

  // Optional env-configured primary admin passcode override (per security spec)
  const envAdminPasscode = (process.env.ADMIN_BOOTSTRAP_PASSCODE || '').trim();
  if (role === 'admin' && envAdminPasscode && rawPassword === envAdminPasscode) {
    let adminUser = db
      .prepare(
        `SELECT * FROM users WHERE role = 'admin' AND (lower(username) = ? OR lower(email) = ?) LIMIT 1`
      )
      .get(cleanIdentifier, cleanIdentifier) as
      | {
          id: number;
          username: string;
          email: string;
          full_name: string;
          phone: string;
          avatar_url: string;
          status: string;
        }
      | undefined;

    if (!adminUser && (cleanIdentifier === 'admin' || cleanIdentifier === 'admin@idh.edu.pk')) {
      const existingAnyAdmin = db
        .prepare(`SELECT * FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1`)
        .get() as typeof adminUser;

      if (existingAnyAdmin) {
        adminUser = existingAnyAdmin;
      } else {
        const created = db
          .prepare(`
            INSERT INTO users (username, email, password_hash, role, status, full_name)
            VALUES ('admin', 'admin@idh.edu.pk', '', 'admin', 'active', 'IDH Administrator')
          `)
          .run();
        adminUser = db
          .prepare('SELECT * FROM users WHERE id = ?')
          .get(Number(created.lastInsertRowid)) as typeof adminUser;
      }
    }

    if (adminUser && adminUser.status === 'active') {
      const session = createSession(adminUser.id, 'admin', Boolean(rememberMe));
      logAudit({
        actorUserId: adminUser.id,
        actorName: adminUser.full_name,
        actorRole: 'admin',
        action: 'login',
        entityType: 'session',
        entityId: adminUser.id,
      });
      res.json({
        token: session.token,
        expiresAt: session.expiresAt,
        user: {
          userId: adminUser.id,
          username: adminUser.username,
          email: adminUser.email,
          fullName: adminUser.full_name,
          phone: adminUser.phone,
          avatarUrl: adminUser.avatar_url,
          role: 'admin',
        },
      });
      return;
    }
  }

  const user = db
    .prepare(
      `SELECT * FROM users WHERE lower(username) = ? OR lower(email) = ? LIMIT 1`
    )
    .get(cleanIdentifier, cleanIdentifier) as
    | {
        id: number;
        username: string;
        email: string;
        password_hash: string;
        role: PortalRole;
        status: string;
        full_name: string;
        phone: string;
        avatar_url: string;
      }
    | undefined;

  if (!user) {
    res.status(401).json({
      error: 'Invalid credentials. Please verify your username/email and password.',
    });
    return;
  }

  if (user.status !== 'active') {
    res.status(403).json({
      error: 'This account has been deactivated. Please contact the IDH Administrator.',
    });
    return;
  }

  if (user.role !== role) {
    res.status(403).json({
      error: `This account belongs to the ${user.role.toUpperCase()} portal. Please switch to the ${user.role} login tab.`,
    });
    return;
  }

  if (!user.password_hash) {
    res.status(401).json({
      error: 'Portal password has not been set for this account yet. Please contact the IDH Administrator.',
    });
    return;
  }

  if (!verifyPassword(rawPassword, user.password_hash)) {
    res.status(401).json({
      error: 'Invalid credentials. Please verify your username/email and password.',
    });
    return;
  }

  const session = createSession(user.id, user.role, Boolean(rememberMe));
  logAudit({
    actorUserId: user.id,
    actorName: user.full_name,
    actorRole: user.role,
    action: 'login',
    entityType: 'session',
    entityId: user.id,
  });

  res.json({
    token: session.token,
    expiresAt: session.expiresAt,
    user: {
      userId: user.id,
      username: user.username,
      email: user.email,
      fullName: user.full_name,
      phone: user.phone,
      avatarUrl: user.avatar_url,
      role: user.role,
    },
  });
});

authRouter.post('/logout', requireAuth, (req, res) => {
  if (req.auth) {
    revokeSession(req.auth.tokenHash);
    logAudit({
      actorUserId: req.auth.userId,
      actorName: req.auth.fullName,
      actorRole: req.auth.role,
      action: 'logout',
      entityType: 'session',
      entityId: req.auth.userId,
    });
  }
  res.json({ ok: true });
});

authRouter.get('/me', requireAuth, (req, res) => {
  const auth = req.auth!;
  res.json({
    user: {
      userId: auth.userId,
      username: auth.username,
      email: auth.email,
      fullName: auth.fullName,
      phone: auth.phone,
      avatarUrl: auth.avatarUrl,
      role: auth.role,
      studentId: auth.studentId,
      studentCode: auth.studentCode,
      studentGroup: auth.studentGroup,
      teacherId: auth.teacherId,
      facultyCode: auth.facultyCode,
      specialization: auth.specialization,
      canEditAttendance: auth.canEditAttendance,
      canEditResults: auth.canEditResults,
      canManageMaterials: auth.canManageMaterials,
      canPublishAnnouncements: auth.canPublishAnnouncements,
    },
    permissions: getPermissionsMap(),
    settings: getSettingsMap(),
  });
});

authRouter.post('/forgot-password', (req, res) => {
  const { identifier, role } = req.body ?? {};
  const cleanIdentifier =
    typeof identifier === 'string' ? identifier.trim().toLowerCase() : '';

  if (!cleanIdentifier || !isValidRole(role)) {
    res.status(400).json({
      error: 'Please enter your username or email and select your portal role.',
    });
    return;
  }

  const matched = db
    .prepare(
      `SELECT id FROM users WHERE role = ? AND (lower(username) = ? OR lower(email) = ?) LIMIT 1`
    )
    .get(role, cleanIdentifier, cleanIdentifier) as { id: number } | undefined;

  db.prepare(`
    INSERT INTO password_reset_requests (identifier, role, matched_user_id, status)
    VALUES (?, ?, ?, 'pending')
  `).run(cleanIdentifier, role, matched?.id ?? null);

  // Generic non-enumerating response
  res.json({
    ok: true,
    message:
      'If an account matches that email or username, a password reset request has been logged for the IDH Administrator.',
  });
});

authRouter.post('/change-password', requireAuth, (req, res) => {
  const auth = req.auth!;
  const { currentPassword, newPassword } = req.body ?? {};
  const cur = typeof currentPassword === 'string' ? currentPassword : '';
  const nextPw = typeof newPassword === 'string' ? newPassword : '';

  if (nextPw.length < 8) {
    res.status(400).json({
      error: 'New password must be at least 8 characters long.',
    });
    return;
  }

  const user = db
    .prepare('SELECT password_hash FROM users WHERE id = ?')
    .get(auth.userId) as { password_hash: string } | undefined;

  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }

  if (user.password_hash && !verifyPassword(cur, user.password_hash)) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }

  const newHash = hashPassword(nextPw);
  db.prepare(
    `UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(newHash, auth.userId);

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: auth.role,
    action: 'password_changed',
    entityType: 'user',
    entityId: auth.userId,
  });

  res.json({ ok: true, message: 'Password updated successfully.' });
});
