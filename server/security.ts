import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import { db } from './db.ts';

export type PortalRole = 'student' | 'teacher' | 'admin';

export interface AuthContext {
  userId: number;
  username: string;
  email: string;
  fullName: string;
  phone: string;
  avatarUrl: string;
  role: PortalRole;
  studentId: number | null;
  studentCode: string | null;
  studentGroup: string | null;
  teacherId: number | null;
  facultyCode: string | null;
  specialization: string | null;
  canEditAttendance: boolean;
  canEditResults: boolean;
  canManageMaterials: boolean;
  canPublishAnnouncements: boolean;
  tokenHash: string;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

export const UPLOAD_ROOT = path.resolve(process.cwd(), 'uploads');
export const AVATAR_UPLOAD_DIR = path.join(UPLOAD_ROOT, 'avatars');
export const PORTAL_FILE_DIR = path.join(UPLOAD_ROOT, 'files');

for (const dir of [UPLOAD_ROOT, AVATAR_UPLOAD_DIR, PORTAL_FILE_DIR]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(derived, expectedBuf);
  } catch {
    return false;
  }
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function createSession(
  userId: number,
  role: PortalRole,
  rememberMe: boolean
): { token: string; expiresAt: string } {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const ttlMs = rememberMe
    ? 7 * 24 * 60 * 60 * 1000
    : 12 * 60 * 60 * 1000;
  const expiresAt = new Date(Date.now() + ttlMs).toISOString();

  db.prepare(`
    INSERT INTO sessions (token_hash, user_id, role, remember_me, expires_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(tokenHash, userId, role, rememberMe ? 1 : 0, expiresAt);

  return { token, expiresAt };
}

export function revokeSession(tokenHash: string): void {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') return null;
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token || null;
}

export function resolveAuthFromToken(rawToken: string): AuthContext | null {
  const tokenHash = hashToken(rawToken);
  const session = db
    .prepare(`
      SELECT s.token_hash, s.user_id, s.role as session_role, s.expires_at,
             u.username, u.email, u.full_name, u.phone, u.avatar_url, u.role as user_role, u.status
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?
    `)
    .get(tokenHash) as
    | {
        token_hash: string;
        user_id: number;
        session_role: PortalRole;
        expires_at: string;
        username: string;
        email: string;
        full_name: string;
        phone: string;
        avatar_url: string;
        user_role: PortalRole;
        status: string;
      }
    | undefined;

  if (!session) return null;
  if (session.status !== 'active') return null;
  if (session.session_role !== session.user_role) return null;

  const expiresMs = Date.parse(session.expires_at);
  if (Number.isNaN(expiresMs) || expiresMs < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }

  const studentRow =
    session.user_role === 'student'
      ? (db
          .prepare('SELECT id, student_code, student_group FROM students WHERE user_id = ?')
          .get(session.user_id) as
          | { id: number; student_code: string; student_group: string }
          | undefined)
      : undefined;

  const teacherRow =
    session.user_role === 'teacher'
      ? (db
          .prepare(`
            SELECT id, faculty_code, specialization,
                   can_edit_attendance, can_edit_results,
                   can_manage_materials, can_publish_announcements
            FROM teachers WHERE user_id = ?
          `)
          .get(session.user_id) as
          | {
              id: number;
              faculty_code: string;
              specialization: string;
              can_edit_attendance: number;
              can_edit_results: number;
              can_manage_materials: number;
              can_publish_announcements: number;
            }
          | undefined)
      : undefined;

  return {
    userId: session.user_id,
    username: session.username,
    email: session.email,
    fullName: session.full_name,
    phone: session.phone,
    avatarUrl: session.avatar_url,
    role: session.user_role,
    studentId: studentRow?.id ?? null,
    studentCode: studentRow?.student_code ?? null,
    studentGroup: studentRow?.student_group ?? null,
    teacherId: teacherRow?.id ?? null,
    facultyCode: teacherRow?.faculty_code ?? null,
    specialization: teacherRow?.specialization ?? null,
    canEditAttendance: Boolean(teacherRow?.can_edit_attendance),
    canEditResults: Boolean(teacherRow?.can_edit_results),
    canManageMaterials: Boolean(teacherRow?.can_manage_materials),
    canPublishAnnouncements: Boolean(teacherRow?.can_publish_announcements),
    tokenHash,
  };
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const ctx = resolveAuthFromToken(token);
  if (!ctx) {
    res.status(401).json({ error: 'Invalid or expired session. Please log in again.' });
    return;
  }
  req.auth = ctx;
  next();
}

export function requireRole(...roles: PortalRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.auth) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.auth.role)) {
      res.status(403).json({
        error: 'Access denied. You do not have permission to access this portal resource.',
      });
      return;
    }
    next();
  };
}

export function validateSafeHttpUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function getPktDateAndTime(): { date: string; time: string } {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = formatter.formatToParts(new Date());
  const lookup = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return {
    date: `${lookup.year}-${lookup.month}-${lookup.day}`,
    time: `${lookup.hour}:${lookup.minute}`,
  };
}

export function resolveSafeFilePath(rootDir: string, filename: string): string | null {
  if (!filename || filename.includes('/') || filename.includes('\\') || filename.includes('..')) {
    return null;
  }
  const resolved = path.resolve(rootDir, filename);
  if (!resolved.startsWith(rootDir + path.sep)) {
    return null;
  }
  return resolved;
}
