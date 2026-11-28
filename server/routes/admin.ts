import { Router } from 'express';
import { db, getPermissionsMap, getSettingsMap, logAudit } from '../db.ts';
import {
  getPktDateAndTime,
  hashPassword,
  requireAuth,
  requireRole,
  sanitizeCsvCell,
  validateSafeHttpUrl,
} from '../security.ts';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole('admin'));

function computeDayOfWeek(dateStr: string): string {
  const parsed = new Date(`${dateStr}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return 'Monday';
  return parsed.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
}

function calculateGrade(obtained: number, total: number): string {
  if (total <= 0) return 'N/A';
  const pct = (obtained / total) * 100;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B';
  if (pct >= 60) return 'C';
  if (pct >= 50) return 'D';
  if (pct >= 40) return 'E';
  return 'F';
}

function generateStudentCode(): string {
  const year = getPktDateAndTime().date.slice(0, 4) || '2026';
  const rows = db
    .prepare('SELECT student_code FROM students')
    .all() as Array<{ student_code: string }>;
  let maxNum = 0;
  for (const r of rows) {
    const m = r.student_code.match(/(\d+)$/);
    if (m) {
      const n = Number(m[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `IDH-STU-${year}-${String(maxNum + 1).padStart(3, '0')}`;
}

function generateFacultyCode(): string {
  const rows = db
    .prepare('SELECT faculty_code FROM teachers')
    .all() as Array<{ faculty_code: string }>;
  let maxNum = 0;
  for (const r of rows) {
    const m = r.faculty_code.match(/(\d+)$/);
    if (m) {
      const n = Number(m[1]);
      if (n > maxNum) maxNum = n;
    }
  }
  return `IDH-FAC-${String(maxNum + 1).padStart(3, '0')}`;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function checkScheduleConflicts(params: {
  excludeId?: number;
  teacherId: number;
  studentGroup: string;
  classDate: string;
  startTime: string;
  endTime: string;
  status: string;
}): string | null {
  if (params.status === 'Cancelled') return null;

  const excludeId = params.excludeId ?? -1;

  const teacherConflict = db
    .prepare(`
      SELECT cs.id, cs.title, cs.start_time, cs.end_time, c.title as course_title
      FROM class_schedules cs
      JOIN courses c ON c.id = cs.course_id
      WHERE cs.id != ?
        AND cs.teacher_id = ?
        AND cs.class_date = ?
        AND cs.status != 'Cancelled'
        AND cs.start_time < ?
        AND cs.end_time > ?
      LIMIT 1
    `)
    .get(
      excludeId,
      params.teacherId,
      params.classDate,
      params.endTime,
      params.startTime
    ) as
    | { title: string; start_time: string; end_time: string; course_title: string }
    | undefined;

  if (teacherConflict) {
    return `Teacher conflict detected: already scheduled for "${teacherConflict.course_title}" (${teacherConflict.start_time} - ${teacherConflict.end_time}) on ${params.classDate}.`;
  }

  const groupConflict = db
    .prepare(`
      SELECT cs.id, cs.title, cs.start_time, cs.end_time, cs.student_group, c.title as course_title
      FROM class_schedules cs
      JOIN courses c ON c.id = cs.course_id
      WHERE cs.id != ?
        AND cs.class_date = ?
        AND cs.status != 'Cancelled'
        AND cs.start_time < ?
        AND cs.end_time > ?
        AND (
          cs.student_group = ?
          OR cs.student_group = 'All'
          OR ? = 'All'
        )
      LIMIT 1
    `)
    .get(
      excludeId,
      params.classDate,
      params.endTime,
      params.startTime,
      params.studentGroup,
      params.studentGroup
    ) as
    | {
        title: string;
        start_time: string;
        end_time: string;
        student_group: string;
        course_title: string;
      }
    | undefined;

  if (groupConflict) {
    return `Student group conflict detected: ${groupConflict.student_group} already has "${groupConflict.course_title}" (${groupConflict.start_time} - ${groupConflict.end_time}) on ${params.classDate}.`;
  }

  return null;
}

adminRouter.get('/dashboard', (_req, res) => {
  const pkt = getPktDateAndTime();
  const permissions = getPermissionsMap();
  const settings = getSettingsMap();

  const stats = {
    totalStudents: (
      db.prepare('SELECT COUNT(*) as count FROM students').get() as { count: number }
    ).count,
    activeStudents: (
      db
        .prepare(
          `SELECT COUNT(*) as count FROM students s JOIN users u ON u.id = s.user_id WHERE u.status = 'active'`
        )
        .get() as { count: number }
    ).count,
    totalTeachers: (
      db.prepare('SELECT COUNT(*) as count FROM teachers').get() as { count: number }
    ).count,
    activeTeachers: (
      db
        .prepare(
          `SELECT COUNT(*) as count FROM teachers t JOIN users u ON u.id = t.user_id WHERE u.status = 'active'`
        )
        .get() as { count: number }
    ).count,
    totalCourses: (
      db.prepare('SELECT COUNT(*) as count FROM courses').get() as { count: number }
    ).count,
    activeCourses: (
      db
        .prepare(`SELECT COUNT(*) as count FROM courses WHERE status = 'active'`)
        .get() as { count: number }
    ).count,
    upcomingClasses: (
      db
        .prepare(
          `SELECT COUNT(*) as count FROM class_schedules WHERE status = 'Upcoming' AND class_date >= ?`
        )
        .get(pkt.date) as { count: number }
    ).count,
    todaysClassesCount: (
      db
        .prepare(
          `SELECT COUNT(*) as count FROM class_schedules WHERE class_date = ? AND status != 'Cancelled'`
        )
        .get(pkt.date) as { count: number }
    ).count,
    pendingResetRequests: (
      db
        .prepare(
          `SELECT COUNT(*) as count FROM password_reset_requests WHERE status = 'pending'`
        )
        .get() as { count: number }
    ).count,
    totalSubmissions: (
      db.prepare('SELECT COUNT(*) as count FROM submissions').get() as { count: number }
    ).count,
    publishedResultsCount: (
      db
        .prepare('SELECT COUNT(*) as count FROM results WHERE is_published = 1')
        .get() as { count: number }
    ).count,
    announcementsCount: (
      db.prepare('SELECT COUNT(*) as count FROM announcements').get() as { count: number }
    ).count,
  };

  const todaysClasses = db
    .prepare(`
      SELECT cs.*, c.title as course_title, u.full_name as teacher_name
      FROM class_schedules cs
      JOIN courses c ON c.id = cs.course_id
      JOIN teachers t ON t.id = cs.teacher_id
      JOIN users u ON u.id = t.user_id
      WHERE cs.class_date >= ? AND cs.status != 'Cancelled'
      ORDER BY cs.class_date ASC, cs.start_time ASC
      LIMIT 8
    `)
    .all(pkt.date);

  const recentAuditLogs = db
    .prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 12')
    .all();

  res.json({
    pkt,
    permissions,
    settings,
    stats,
    todaysClasses,
    recentAuditLogs,
  });
});

// ======================== STUDENT MANAGEMENT ========================
adminRouter.get('/students', (_req, res) => {
  const students = db
    .prepare(`
      SELECT s.id, s.user_id, s.student_code, s.student_group, s.enrollment_date, s.notes,
             u.username, u.email, u.full_name, u.phone, u.avatar_url, u.status, u.created_at,
             (SELECT COUNT(*) FROM attendance a WHERE a.student_id = s.id) as total_classes,
             (SELECT COUNT(*) FROM attendance a WHERE a.student_id = s.id AND a.status IN ('Present', 'Late')) as attended_classes,
             (SELECT COUNT(*) FROM submissions sub WHERE sub.student_id = s.id) as submissions_count
      FROM students s
      JOIN users u ON u.id = s.user_id
      ORDER BY s.id DESC
    `)
    .all() as Array<Record<string, unknown>>;

  const enrollments = db
    .prepare(`
      SELECT e.*, c.title as course_title, tu.full_name as teacher_name
      FROM enrollments e
      JOIN courses c ON c.id = e.course_id
      LEFT JOIN teachers t ON t.id = e.teacher_id
      LEFT JOIN users tu ON tu.id = t.user_id
      ORDER BY e.id DESC
    `)
    .all() as Array<Record<string, unknown>>;

  const courses = db
    .prepare(`
      SELECT c.id, c.title, c.instructor_teacher_id, u.full_name as instructor_name
      FROM courses c
      LEFT JOIN teachers t ON t.id = c.instructor_teacher_id
      LEFT JOIN users u ON u.id = t.user_id
      WHERE c.status = 'active'
      ORDER BY c.title ASC
    `)
    .all();

  res.json({
    students: students.map((s) => ({
      ...s,
      enrollments: enrollments.filter((e) => e.student_id === s.id),
    })),
    courses,
  });
});

adminRouter.post('/students', (req, res) => {
  const auth = req.auth!;
  const {
    fullName,
    username,
    email,
    password,
    phone,
    studentCode,
    studentGroup,
    enrollmentDate,
    notes,
    courseIds,
  } = req.body ?? {};

  const cleanName = typeof fullName === 'string' ? fullName.trim() : '';
  const cleanUsername =
    typeof username === 'string' ? username.trim().toLowerCase() : '';
  const cleanEmail =
    typeof email === 'string' ? email.trim().toLowerCase() : '';
  const rawPassword = typeof password === 'string' ? password : '';
  const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
  const cleanGroup =
    typeof studentGroup === 'string' && studentGroup.trim()
      ? studentGroup.trim()
      : 'Batch 2026-A';
  const cleanDate =
    typeof enrollmentDate === 'string' && enrollmentDate.trim()
      ? enrollmentDate.trim()
      : getPktDateAndTime().date;
  const cleanNotes = typeof notes === 'string' ? notes.trim() : '';
  const cleanCode =
    typeof studentCode === 'string' && studentCode.trim()
      ? studentCode.trim().toUpperCase()
      : generateStudentCode();

  if (cleanName.length < 2) {
    res.status(400).json({ error: 'Student full name is required.' });
    return;
  }
  if (!/^[a-z0-9._-]{3,40}$/.test(cleanUsername)) {
    res.status(400).json({
      error: 'Username must be 3-40 characters (letters, numbers, ., _, -).',
    });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'Valid student email is required.' });
    return;
  }
  if (rawPassword.length < 8) {
    res.status(400).json({
      error: 'Student portal password must be at least 8 characters long.',
    });
    return;
  }

  const conflict = db
    .prepare('SELECT id FROM users WHERE lower(username) = ? OR lower(email) = ?')
    .get(cleanUsername, cleanEmail);
  if (conflict) {
    res.status(409).json({ error: 'Username or email is already in use.' });
    return;
  }

  const codeConflict = db
    .prepare('SELECT id FROM students WHERE student_code = ?')
    .get(cleanCode);
  if (codeConflict) {
    res.status(409).json({ error: `Student ID ${cleanCode} already exists.` });
    return;
  }

  const passwordHash = hashPassword(rawPassword);

  try {
    db.exec('BEGIN IMMEDIATE');
    const userRes = db
      .prepare(`
        INSERT INTO users (username, email, password_hash, role, status, full_name, phone)
        VALUES (?, ?, ?, 'student', 'active', ?, ?)
      `)
      .run(cleanUsername, cleanEmail, passwordHash, cleanName, cleanPhone);

    const userId = Number(userRes.lastInsertRowid);
    const stuRes = db
      .prepare(`
        INSERT INTO students (user_id, student_code, student_group, enrollment_date, notes)
        VALUES (?, ?, ?, ?, ?)
      `)
      .run(userId, cleanCode, cleanGroup, cleanDate, cleanNotes);

    const studentId = Number(stuRes.lastInsertRowid);

    if (Array.isArray(courseIds)) {
      const findCourse = db.prepare(
        'SELECT id, instructor_teacher_id FROM courses WHERE id = ?'
      );
      const insertEnroll = db.prepare(`
        INSERT OR IGNORE INTO enrollments (student_id, course_id, teacher_id, student_group, progress_percent, status)
        VALUES (?, ?, ?, ?, 0, 'active')
      `);
      for (const rawCid of courseIds) {
        const cid = Number(rawCid);
        const course = findCourse.get(cid) as
          | { id: number; instructor_teacher_id: number | null }
          | undefined;
        if (course) {
          insertEnroll.run(
            studentId,
            course.id,
            course.instructor_teacher_id,
            cleanGroup
          );
        }
      }
    }

    logAudit({
      actorUserId: auth.userId,
      actorName: auth.fullName,
      actorRole: 'admin',
      action: 'student_created',
      entityType: 'student',
      entityId: studentId,
      details: { studentCode: cleanCode, fullName: cleanName },
    });
    db.exec('COMMIT');

    res.status(201).json({ id: studentId, studentCode: cleanCode });
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to create student.',
    });
  }
});

adminRouter.get('/students/:id/details', (req, res) => {
  const studentId = Number(req.params.id);
  const student = db
    .prepare(`
      SELECT s.*, u.username, u.email, u.full_name, u.phone, u.avatar_url, u.status, u.created_at
      FROM students s
      JOIN users u ON u.id = s.user_id
      WHERE s.id = ?
    `)
    .get(studentId);

  if (!student) {
    res.status(404).json({ error: 'Student not found.' });
    return;
  }

  const enrollments = db
    .prepare(`
      SELECT e.*, c.title as course_title, tu.full_name as teacher_name
      FROM enrollments e
      JOIN courses c ON c.id = e.course_id
      LEFT JOIN teachers t ON t.id = e.teacher_id
      LEFT JOIN users tu ON tu.id = t.user_id
      WHERE e.student_id = ?
    `)
    .all(studentId);

  const attendance = db
    .prepare(`
      SELECT a.*, c.title as course_title
      FROM attendance a
      JOIN courses c ON c.id = a.course_id
      WHERE a.student_id = ?
      ORDER BY a.attendance_date DESC
      LIMIT 50
    `)
    .all(studentId);

  const results = db
    .prepare(`
      SELECT r.*, a.title as assessment_title, c.title as course_title
      FROM results r
      JOIN assessments a ON a.id = r.assessment_id
      JOIN courses c ON c.id = r.course_id
      WHERE r.student_id = ?
      ORDER BY r.updated_at DESC
    `)
    .all(studentId);

  const submissions = db
    .prepare(`
      SELECT sub.*, asn.title as assignment_title, c.title as course_title
      FROM submissions sub
      JOIN assignments asn ON asn.id = sub.assignment_id
      JOIN courses c ON c.id = asn.course_id
      WHERE sub.student_id = ?
      ORDER BY sub.submitted_at DESC
    `)
    .all(studentId);

  res.json({ student, enrollments, attendance, results, submissions });
});

adminRouter.patch('/students/:id', (req, res) => {
  const auth = req.auth!;
  const studentId = Number(req.params.id);
  const student = db
    .prepare(`
      SELECT s.*, u.username, u.email, u.full_name, u.phone, u.status
      FROM students s JOIN users u ON u.id = s.user_id
      WHERE s.id = ?
    `)
    .get(studentId) as
    | {
        id: number;
        user_id: number;
        student_code: string;
        student_group: string;
        enrollment_date: string;
        notes: string;
        username: string;
        email: string;
        full_name: string;
        phone: string;
        status: string;
      }
    | undefined;

  if (!student) {
    res.status(404).json({ error: 'Student not found.' });
    return;
  }

  const {
    fullName,
    username,
    email,
    phone,
    status,
    studentGroup,
    enrollmentDate,
    notes,
  } = req.body ?? {};

  const nextName =
    typeof fullName === 'string' && fullName.trim()
      ? fullName.trim()
      : student.full_name;
  const nextUsername =
    typeof username === 'string' && username.trim()
      ? username.trim().toLowerCase()
      : student.username;
  const nextEmail =
    typeof email === 'string' && email.trim()
      ? email.trim().toLowerCase()
      : student.email;
  const nextPhone = typeof phone === 'string' ? phone.trim() : student.phone;
  const nextStatus =
    status === 'inactive' ? 'inactive' : status === 'active' ? 'active' : student.status;
  const nextGroup =
    typeof studentGroup === 'string' && studentGroup.trim()
      ? studentGroup.trim()
      : student.student_group;
  const nextDate =
    typeof enrollmentDate === 'string' && enrollmentDate.trim()
      ? enrollmentDate.trim()
      : student.enrollment_date;
  const nextNotes = typeof notes === 'string' ? notes.trim() : student.notes;

  const conflict = db
    .prepare(
      'SELECT id FROM users WHERE id != ? AND (lower(username) = ? OR lower(email) = ?)'
    )
    .get(student.user_id, nextUsername, nextEmail);
  if (conflict) {
    res.status(409).json({ error: 'Username or email belongs to another account.' });
    return;
  }

  db.prepare(`
    UPDATE users
    SET full_name = ?, username = ?, email = ?, phone = ?, status = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(nextName, nextUsername, nextEmail, nextPhone, nextStatus, student.user_id);

  db.prepare(`
    UPDATE students
    SET student_group = ?, enrollment_date = ?, notes = ?
    WHERE id = ?
  `).run(nextGroup, nextDate, nextNotes, studentId);

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'student_updated',
    entityType: 'student',
    entityId: studentId,
    details: { status: nextStatus, group: nextGroup },
  });

  res.json({ ok: true });
});

adminRouter.post('/students/:id/enrollments', (req, res) => {
  const auth = req.auth!;
  const studentId = Number(req.params.id);
  const { courseId, teacherId, studentGroup, progressPercent, status } = req.body ?? {};
  const cid = Number(courseId);

  const student = db
    .prepare('SELECT id, student_group FROM students WHERE id = ?')
    .get(studentId) as { id: number; student_group: string } | undefined;
  const course = db
    .prepare('SELECT id, instructor_teacher_id FROM courses WHERE id = ?')
    .get(cid) as { id: number; instructor_teacher_id: number | null } | undefined;

  if (!student || !course) {
    res.status(404).json({ error: 'Student or course not found.' });
    return;
  }

  const assignedTeacher =
    teacherId !== undefined && teacherId !== null && teacherId !== ''
      ? Number(teacherId)
      : course.instructor_teacher_id;
  const cleanGroup =
    typeof studentGroup === 'string' && studentGroup.trim()
      ? studentGroup.trim()
      : student.student_group;
  const cleanProgress = Math.max(0, Math.min(100, Number(progressPercent ?? 0) || 0));
  const cleanStatus = ['active', 'completed', 'dropped'].includes(status)
    ? status
    : 'active';

  db.prepare(`
    INSERT INTO enrollments (student_id, course_id, teacher_id, student_group, progress_percent, status)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(student_id, course_id) DO UPDATE SET
      teacher_id = excluded.teacher_id,
      student_group = excluded.student_group,
      progress_percent = excluded.progress_percent,
      status = excluded.status
  `).run(studentId, cid, assignedTeacher, cleanGroup, cleanProgress, cleanStatus);

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'enrollment_updated',
    entityType: 'enrollment',
    entityId: `${studentId}:${cid}`,
    details: { studentId, courseId: cid, status: cleanStatus, group: cleanGroup },
  });

  res.json({ ok: true });
});

adminRouter.delete('/enrollments/:id', (req, res) => {
  const auth = req.auth!;
  const id = Number(req.params.id);
  db.prepare('DELETE FROM enrollments WHERE id = ?').run(id);
  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'enrollment_deleted',
    entityType: 'enrollment',
    entityId: id,
  });
  res.json({ ok: true });
});

adminRouter.post('/students/:id/reset-password', (req, res) => {
  const auth = req.auth!;
  const studentId = Number(req.params.id);
  const rawPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
  if (rawPassword.length < 8) {
    res.status(400).json({ error: 'New password must be at least 8 characters long.' });
    return;
  }

  const stu = db
    .prepare('SELECT user_id FROM students WHERE id = ?')
    .get(studentId) as { user_id: number } | undefined;
  if (!stu) {
    res.status(404).json({ error: 'Student not found.' });
    return;
  }

  db.prepare(`
    UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?
  `).run(hashPassword(rawPassword), stu.user_id);

  db.prepare(`
    UPDATE password_reset_requests
    SET status = 'resolved', resolved_at = datetime('now'), resolved_by_user_id = ?
    WHERE matched_user_id = ? AND status = 'pending'
  `).run(auth.userId, stu.user_id);

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'student_password_reset',
    entityType: 'student',
    entityId: studentId,
  });

  res.json({ ok: true });
});

adminRouter.delete('/students/:id', (req, res) => {
  const auth = req.auth!;
  const studentId = Number(req.params.id);
  const stu = db
    .prepare('SELECT user_id, student_code FROM students WHERE id = ?')
    .get(studentId) as { user_id: number; student_code: string } | undefined;

  if (!stu) {
    res.status(404).json({ error: 'Student not found.' });
    return;
  }

  db.prepare('DELETE FROM users WHERE id = ?').run(stu.user_id);
  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'student_deleted',
    entityType: 'student',
    entityId: studentId,
    details: { studentCode: stu.student_code },
  });
  res.json({ ok: true });
});

// ======================== TEACHER MANAGEMENT ========================
adminRouter.get('/teachers', (_req, res) => {
  const teachers = db
    .prepare(`
      SELECT t.*, u.username, u.email, u.full_name, u.phone, u.avatar_url, u.status,
             u.password_hash != '' as has_password,
             (SELECT COUNT(*) FROM courses c WHERE c.instructor_teacher_id = t.id) as assigned_courses_count,
             (SELECT COUNT(*) FROM class_schedules cs WHERE cs.teacher_id = t.id) as classes_count
      FROM teachers t
      JOIN users u ON u.id = t.user_id
      ORDER BY t.id ASC
    `)
    .all() as Array<Record<string, unknown>>;

  const courses = db
    .prepare('SELECT id, title, instructor_teacher_id FROM courses ORDER BY title ASC')
    .all() as Array<{ id: number; title: string; instructor_teacher_id: number | null }>;

  res.json({
    teachers: teachers.map((t) => ({
      ...t,
      assigned_courses: courses.filter((c) => c.instructor_teacher_id === t.id),
    })),
    courses,
  });
});

adminRouter.post('/teachers', (req, res) => {
  const auth = req.auth!;
  const {
    fullName,
    username,
    email,
    password,
    phone,
    facultyCode,
    specialization,
    additionalRole,
    bio,
    canEditAttendance,
    canEditResults,
    canManageMaterials,
    canPublishAnnouncements,
    courseIds,
  } = req.body ?? {};

  const cleanName = typeof fullName === 'string' ? fullName.trim() : '';
  const cleanUsername =
    typeof username === 'string' ? username.trim().toLowerCase() : '';
  const cleanEmail =
    typeof email === 'string' ? email.trim().toLowerCase() : '';
  const rawPassword = typeof password === 'string' ? password : '';
  const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
  const cleanSpec = typeof specialization === 'string' ? specialization.trim() : '';
  const cleanRole = typeof additionalRole === 'string' ? additionalRole.trim() : '';
  const cleanBio = typeof bio === 'string' ? bio.trim() : '';
  const cleanCode =
    typeof facultyCode === 'string' && facultyCode.trim()
      ? facultyCode.trim().toUpperCase()
      : generateFacultyCode();

  if (cleanName.length < 2) {
    res.status(400).json({ error: 'Teacher full name is required.' });
    return;
  }
  if (!/^[a-z0-9._-]{3,40}$/.test(cleanUsername)) {
    res.status(400).json({
      error: 'Username must be 3-40 characters (letters, numbers, ., _, -).',
    });
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    res.status(400).json({ error: 'Valid teacher email is required.' });
    return;
  }
  if (rawPassword.length < 8) {
    res.status(400).json({
      error: 'Teacher portal password must be at least 8 characters long.',
    });
    return;
  }

  const conflict = db
    .prepare('SELECT id FROM users WHERE lower(username) = ? OR lower(email) = ?')
    .get(cleanUsername, cleanEmail);
  if (conflict) {
    res.status(409).json({ error: 'Username or email is already in use.' });
    return;
  }

  const codeConflict = db
    .prepare('SELECT id FROM teachers WHERE faculty_code = ?')
    .get(cleanCode);
  if (codeConflict) {
    res.status(409).json({ error: `Faculty code ${cleanCode} already exists.` });
    return;
  }

  try {
    db.exec('BEGIN IMMEDIATE');
    const userRes = db
      .prepare(`
        INSERT INTO users (username, email, password_hash, role, status, full_name, phone)
        VALUES (?, ?, ?, 'teacher', 'active', ?, ?)
      `)
      .run(cleanUsername, cleanEmail, hashPassword(rawPassword), cleanName, cleanPhone);

    const userId = Number(userRes.lastInsertRowid);
    const teacherRes = db
      .prepare(`
        INSERT INTO teachers (
          user_id, faculty_code, specialization, additional_role, bio,
          can_edit_attendance, can_edit_results, can_manage_materials, can_publish_announcements
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        userId,
        cleanCode,
        cleanSpec,
        cleanRole,
        cleanBio,
        canEditAttendance === false ? 0 : 1,
        canEditResults === false ? 0 : 1,
        canManageMaterials === false ? 0 : 1,
        canPublishAnnouncements === false ? 0 : 1
      );

    const teacherId = Number(teacherRes.lastInsertRowid);

    if (Array.isArray(courseIds)) {
      const assignCourse = db.prepare(
        'UPDATE courses SET instructor_teacher_id = ? WHERE id = ?'
      );
      for (const rawCid of courseIds) {
        const cid = Number(rawCid);
        if (cid) assignCourse.run(teacherId, cid);
      }
    }

    logAudit({
      actorUserId: auth.userId,
      actorName: auth.fullName,
      actorRole: 'admin',
      action: 'teacher_created',
      entityType: 'teacher',
      entityId: teacherId,
      details: { facultyCode: cleanCode, fullName: cleanName },
    });
    db.exec('COMMIT');

    res.status(201).json({ id: teacherId, facultyCode: cleanCode });
  } catch (err) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore
    }
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to create teacher.',
    });
  }
});

adminRouter.patch('/teachers/:id', (req, res) => {
  const auth = req.auth!;
  const teacherId = Number(req.params.id);
  const teacher = db
    .prepare(`
      SELECT t.*, u.username, u.email, u.full_name, u.phone, u.status
      FROM teachers t JOIN users u ON u.id = t.user_id
      WHERE t.id = ?
    `)
    .get(teacherId) as
    | {
        id: number;
        user_id: number;
        username: string;
        email: string;
        full_name: string;
        phone: string;
        status: string;
        specialization: string;
        additional_role: string;
        bio: string;
        can_edit_attendance: number;
        can_edit_results: number;
        can_manage_materials: number;
        can_publish_announcements: number;
      }
    | undefined;

  if (!teacher) {
    res.status(404).json({ error: 'Teacher not found.' });
    return;
  }

  const {
    fullName,
    username,
    email,
    phone,
    status,
    specialization,
    additionalRole,
    bio,
    canEditAttendance,
    canEditResults,
    canManageMaterials,
    canPublishAnnouncements,
    courseIds,
  } = req.body ?? {};

  const nextName =
    typeof fullName === 'string' && fullName.trim()
      ? fullName.trim()
      : teacher.full_name;
  const nextUsername =
    typeof username === 'string' && username.trim()
      ? username.trim().toLowerCase()
      : teacher.username;
  const nextEmail =
    typeof email === 'string' && email.trim()
      ? email.trim().toLowerCase()
      : teacher.email;
  const nextPhone = typeof phone === 'string' ? phone.trim() : teacher.phone;
  const nextStatus =
    status === 'inactive' ? 'inactive' : status === 'active' ? 'active' : teacher.status;
  const nextSpec =
    typeof specialization === 'string'
      ? specialization.trim()
      : teacher.specialization;
  const nextAddRole =
    typeof additionalRole === 'string'
      ? additionalRole.trim()
      : teacher.additional_role;
  const nextBio = typeof bio === 'string' ? bio.trim() : teacher.bio;

  const conflict = db
    .prepare(
      'SELECT id FROM users WHERE id != ? AND (lower(username) = ? OR lower(email) = ?)'
    )
    .get(teacher.user_id, nextUsername, nextEmail);
  if (conflict) {
    res.status(409).json({ error: 'Username or email belongs to another account.' });
    return;
  }

  db.prepare(`
    UPDATE users
    SET full_name = ?, username = ?, email = ?, phone = ?, status = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(nextName, nextUsername, nextEmail, nextPhone, nextStatus, teacher.user_id);

  db.prepare(`
    UPDATE teachers
    SET specialization = ?, additional_role = ?, bio = ?,
        can_edit_attendance = ?, can_edit_results = ?,
        can_manage_materials = ?, can_publish_announcements = ?
    WHERE id = ?
  `).run(
    nextSpec,
    nextAddRole,
    nextBio,
    typeof canEditAttendance === 'boolean'
      ? canEditAttendance
        ? 1
        : 0
      : teacher.can_edit_attendance,
    typeof canEditResults === 'boolean'
      ? canEditResults
        ? 1
        : 0
      : teacher.can_edit_results,
    typeof canManageMaterials === 'boolean'
      ? canManageMaterials
        ? 1
        : 0
      : teacher.can_manage_materials,
    typeof canPublishAnnouncements === 'boolean'
      ? canPublishAnnouncements
        ? 1
        : 0
      : teacher.can_publish_announcements,
    teacherId
  );

  if (Array.isArray(courseIds)) {
    db.prepare(
      'UPDATE courses SET instructor_teacher_id = NULL WHERE instructor_teacher_id = ?'
    ).run(teacherId);
    const assign = db.prepare(
      'UPDATE courses SET instructor_teacher_id = ? WHERE id = ?'
    );
    for (const rawCid of courseIds) {
      const cid = Number(rawCid);
      if (cid) assign.run(teacherId, cid);
    }
  }

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'teacher_updated',
    entityType: 'teacher',
    entityId: teacherId,
    details: { status: nextStatus },
  });

  res.json({ ok: true });
});

adminRouter.post('/teachers/:id/reset-password', (req, res) => {
  const auth = req.auth!;
  const teacherId = Number(req.params.id);
  const rawPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
  if (rawPassword.length < 8) {
    res.status(400).json({ error: 'New password must be at least 8 characters long.' });
    return;
  }

  const t = db
    .prepare('SELECT user_id FROM teachers WHERE id = ?')
    .get(teacherId) as { user_id: number } | undefined;
  if (!t) {
    res.status(404).json({ error: 'Teacher not found.' });
    return;
  }

  db.prepare(`
    UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?
  `).run(hashPassword(rawPassword), t.user_id);

  db.prepare(`
    UPDATE password_reset_requests
    SET status = 'resolved', resolved_at = datetime('now'), resolved_by_user_id = ?
    WHERE matched_user_id = ? AND status = 'pending'
  `).run(auth.userId, t.user_id);

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'teacher_password_reset',
    entityType: 'teacher',
    entityId: teacherId,
  });

  res.json({ ok: true });
});

adminRouter.delete('/teachers/:id', (req, res) => {
  const auth = req.auth!;
  const teacherId = Number(req.params.id);
  const t = db
    .prepare('SELECT user_id, faculty_code FROM teachers WHERE id = ?')
    .get(teacherId) as { user_id: number; faculty_code: string } | undefined;
  if (!t) {
    res.status(404).json({ error: 'Teacher not found.' });
    return;
  }

  db.prepare('DELETE FROM users WHERE id = ?').run(t.user_id);
  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'teacher_deleted',
    entityType: 'teacher',
    entityId: teacherId,
    details: { facultyCode: t.faculty_code },
  });
  res.json({ ok: true });
});

// ======================== COURSE MANAGEMENT ========================
adminRouter.get('/courses', (_req, res) => {
  const courses = db
    .prepare(`
      SELECT c.*, u.full_name as instructor_name,
             (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status != 'dropped') as enrolled_count,
             (SELECT COUNT(*) FROM class_schedules cs WHERE cs.course_id = c.id) as schedules_count,
             (SELECT COUNT(*) FROM study_materials sm WHERE sm.course_id = c.id) as materials_count
      FROM courses c
      LEFT JOIN teachers t ON t.id = c.instructor_teacher_id
      LEFT JOIN users u ON u.id = t.user_id
      ORDER BY c.id ASC
    `)
    .all() as Array<Record<string, unknown>>;

  const teachers = db
    .prepare(`
      SELECT t.id, t.faculty_code, t.specialization, u.full_name, u.status
      FROM teachers t JOIN users u ON u.id = t.user_id
      WHERE u.status = 'active'
      ORDER BY u.full_name ASC
    `)
    .all();

  res.json({
    courses: courses.map((c) => ({
      ...c,
      focus_areas: (() => {
        try {
          return JSON.parse(String(c.focus_areas_json || '[]'));
        } catch {
          return [];
        }
      })(),
    })),
    teachers,
  });
});

adminRouter.post('/courses', (req, res) => {
  const auth = req.auth!;
  const {
    title,
    slug,
    category,
    shortDescription,
    overview,
    focusAreas,
    instructorTeacherId,
    startDate,
    endDate,
    progressPercent,
    status,
  } = req.body ?? {};

  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanCategory =
    typeof category === 'string' && category.trim()
      ? category.trim()
      : 'AI & Software';
  const cleanSlug =
    typeof slug === 'string' && slug.trim()
      ? slugify(slug)
      : slugify(cleanTitle);

  if (!cleanTitle || !cleanSlug) {
    res.status(400).json({ error: 'Course title is required.' });
    return;
  }

  const existingSlug = db
    .prepare('SELECT id FROM courses WHERE slug = ?')
    .get(cleanSlug);
  const finalSlug = existingSlug ? `${cleanSlug}-${Date.now().toString().slice(-4)}` : cleanSlug;

  const areas = Array.isArray(focusAreas)
    ? focusAreas.map((s) => String(s).trim()).filter(Boolean)
    : [];

  const result = db
    .prepare(`
      INSERT INTO courses (
        slug, title, category, short_description, overview,
        focus_areas_json, instructor_teacher_id, start_date, end_date, progress_percent, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      finalSlug,
      cleanTitle,
      cleanCategory,
      typeof shortDescription === 'string' ? shortDescription.trim() : '',
      typeof overview === 'string' ? overview.trim() : '',
      JSON.stringify(areas),
      instructorTeacherId ? Number(instructorTeacherId) : null,
      typeof startDate === 'string' ? startDate.trim() : '',
      typeof endDate === 'string' ? endDate.trim() : '',
      Math.max(0, Math.min(100, Number(progressPercent ?? 0) || 0)),
      ['active', 'inactive', 'archived'].includes(status) ? status : 'active'
    );

  const courseId = Number(result.lastInsertRowid);
  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'course_created',
    entityType: 'course',
    entityId: courseId,
    details: { title: cleanTitle, category: cleanCategory },
  });

  res.status(201).json({ id: courseId });
});

adminRouter.patch('/courses/:id', (req, res) => {
  const auth = req.auth!;
  const courseId = Number(req.params.id);
  const existing = db
    .prepare('SELECT * FROM courses WHERE id = ?')
    .get(courseId) as Record<string, unknown> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }

  const {
    title,
    category,
    shortDescription,
    overview,
    focusAreas,
    instructorTeacherId,
    startDate,
    endDate,
    progressPercent,
    status,
  } = req.body ?? {};

  const nextTitle =
    typeof title === 'string' && title.trim()
      ? title.trim()
      : String(existing.title);
  const nextCategory =
    typeof category === 'string' && category.trim()
      ? category.trim()
      : String(existing.category);
  const nextShort =
    typeof shortDescription === 'string'
      ? shortDescription.trim()
      : String(existing.short_description);
  const nextOverview =
    typeof overview === 'string' ? overview.trim() : String(existing.overview);
  const nextAreasJson = Array.isArray(focusAreas)
    ? JSON.stringify(focusAreas.map((x) => String(x).trim()).filter(Boolean))
    : String(existing.focus_areas_json);
  const nextTeacher =
    instructorTeacherId === null || instructorTeacherId === ''
      ? null
      : instructorTeacherId !== undefined
        ? Number(instructorTeacherId)
        : (existing.instructor_teacher_id as number | null);
  const nextStart =
    typeof startDate === 'string' ? startDate.trim() : String(existing.start_date);
  const nextEnd =
    typeof endDate === 'string' ? endDate.trim() : String(existing.end_date);
  const nextProgress =
    progressPercent !== undefined
      ? Math.max(0, Math.min(100, Number(progressPercent) || 0))
      : Number(existing.progress_percent);
  const nextStatus = ['active', 'inactive', 'archived'].includes(status)
    ? status
    : String(existing.status);

  db.prepare(`
    UPDATE courses
    SET title = ?, category = ?, short_description = ?, overview = ?,
        focus_areas_json = ?, instructor_teacher_id = ?, start_date = ?,
        end_date = ?, progress_percent = ?, status = ?
    WHERE id = ?
  `).run(
    nextTitle,
    nextCategory,
    nextShort,
    nextOverview,
    nextAreasJson,
    nextTeacher,
    nextStart,
    nextEnd,
    nextProgress,
    nextStatus,
    courseId
  );

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'course_updated',
    entityType: 'course',
    entityId: courseId,
    details: { title: nextTitle, status: nextStatus },
  });

  res.json({ ok: true });
});

adminRouter.delete('/courses/:id', (req, res) => {
  const auth = req.auth!;
  const courseId = Number(req.params.id);
  db.prepare('DELETE FROM courses WHERE id = ?').run(courseId);
  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'course_deleted',
    entityType: 'course',
    entityId: courseId,
  });
  res.json({ ok: true });
});

// ======================== CLASS SCHEDULES ========================
adminRouter.get('/schedules', (req, res) => {
  const pkt = getPktDateAndTime();
  const { courseId, teacherId, status } = req.query;

  const clauses: string[] = [];
  const params: Array<string | number> = [];

  if (courseId) {
    clauses.push('cs.course_id = ?');
    params.push(Number(courseId));
  }
  if (teacherId) {
    clauses.push('cs.teacher_id = ?');
    params.push(Number(teacherId));
  }
  if (status && ['Upcoming', 'Completed', 'Cancelled'].includes(String(status))) {
    clauses.push('cs.status = ?');
    params.push(String(status));
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

  const rows = db
    .prepare(`
      SELECT cs.*, c.title as course_title, c.category as course_category,
             u.full_name as teacher_name, t.faculty_code
      FROM class_schedules cs
      JOIN courses c ON c.id = cs.course_id
      JOIN teachers t ON t.id = cs.teacher_id
      JOIN users u ON u.id = t.user_id
      ${whereSql}
      ORDER BY cs.class_date ASC, cs.start_time ASC
    `)
    .all(...params) as Array<{
      id: number;
      class_date: string;
      end_time: string;
      status: string;
    }>;

  let nextMarked = false;
  const schedules = rows.map((row) => {
    const isFutureOrToday =
      row.class_date > pkt.date ||
      (row.class_date === pkt.date && row.end_time >= pkt.time);
    let isNextUpcoming = false;
    if (!nextMarked && row.status === 'Upcoming' && isFutureOrToday) {
      isNextUpcoming = true;
      nextMarked = true;
    }
    return { ...row, isNextUpcoming };
  });

  const courses = db
    .prepare('SELECT id, title, instructor_teacher_id FROM courses WHERE status = \'active\' ORDER BY title ASC')
    .all();
  const teachers = db
    .prepare(`
      SELECT t.id, u.full_name, t.faculty_code
      FROM teachers t JOIN users u ON u.id = t.user_id
      WHERE u.status = 'active'
      ORDER BY u.full_name ASC
    `)
    .all();
  const groupsRows = db
    .prepare(`
      SELECT DISTINCT student_group FROM students
      UNION
      SELECT DISTINCT student_group FROM enrollments
    `)
    .all() as Array<{ student_group: string }>;

  const groups = Array.from(
    new Set(['Batch 2026-A', 'Batch 2026-B', 'All', ...groupsRows.map((g) => g.student_group)])
  ).filter(Boolean);

  res.json({ pkt, schedules, courses, teachers, groups });
});

adminRouter.post('/schedules', (req, res) => {
  const auth = req.auth!;
  const {
    courseId,
    teacherId,
    studentGroup,
    title,
    description,
    classDate,
    startTime,
    endTime,
    zoomLink,
    status,
  } = req.body ?? {};

  const cid = Number(courseId);
  const tid = Number(teacherId);
  const cleanGroup =
    typeof studentGroup === 'string' && studentGroup.trim()
      ? studentGroup.trim()
      : 'Batch 2026-A';
  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanDesc = typeof description === 'string' ? description.trim() : '';
  const cleanDate = typeof classDate === 'string' ? classDate.trim() : '';
  const cleanStart = typeof startTime === 'string' ? startTime.trim() : '';
  const cleanEnd = typeof endTime === 'string' ? endTime.trim() : '';
  const cleanStatus = ['Upcoming', 'Completed', 'Cancelled'].includes(status)
    ? status
    : 'Upcoming';

  if (!cid || !tid || !cleanTitle || !cleanDate || !cleanStart || !cleanEnd) {
    res.status(400).json({
      error: 'Course, teacher, class title, date, start time, and end time are required.',
    });
    return;
  }
  if (cleanEnd <= cleanStart) {
    res.status(400).json({ error: 'End time must be after start time.' });
    return;
  }

  let safeZoom = '';
  if (zoomLink && String(zoomLink).trim()) {
    const validated = validateSafeHttpUrl(String(zoomLink));
    if (!validated) {
      res.status(400).json({ error: 'Meeting link must be a valid http:// or https:// URL.' });
      return;
    }
    safeZoom = validated;
  }

  const conflictMsg = checkScheduleConflicts({
    teacherId: tid,
    studentGroup: cleanGroup,
    classDate: cleanDate,
    startTime: cleanStart,
    endTime: cleanEnd,
    status: cleanStatus,
  });

  if (conflictMsg) {
    res.status(409).json({ error: conflictMsg });
    return;
  }

  const dayOfWeek = computeDayOfWeek(cleanDate);
  const result = db
    .prepare(`
      INSERT INTO class_schedules (
        course_id, teacher_id, student_group, title, description,
        class_date, day_of_week, start_time, end_time, zoom_link, status, created_by_user_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      cid,
      tid,
      cleanGroup,
      cleanTitle,
      cleanDesc,
      cleanDate,
      dayOfWeek,
      cleanStart,
      cleanEnd,
      safeZoom,
      cleanStatus,
      auth.userId
    );

  const scheduleId = Number(result.lastInsertRowid);
  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'schedule_created',
    entityType: 'class_schedule',
    entityId: scheduleId,
    details: { courseId: cid, teacherId: tid, classDate: cleanDate, startTime: cleanStart },
  });

  res.status(201).json({ id: scheduleId });
});

adminRouter.patch('/schedules/:id', (req, res) => {
  const auth = req.auth!;
  const scheduleId = Number(req.params.id);
  const existing = db
    .prepare('SELECT * FROM class_schedules WHERE id = ?')
    .get(scheduleId) as Record<string, unknown> | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Class schedule not found.' });
    return;
  }

  const {
    courseId,
    teacherId,
    studentGroup,
    title,
    description,
    classDate,
    startTime,
    endTime,
    zoomLink,
    status,
  } = req.body ?? {};

  const cid = courseId !== undefined ? Number(courseId) : Number(existing.course_id);
  const tid = teacherId !== undefined ? Number(teacherId) : Number(existing.teacher_id);
  const cleanGroup =
    typeof studentGroup === 'string' && studentGroup.trim()
      ? studentGroup.trim()
      : String(existing.student_group);
  const cleanTitle =
    typeof title === 'string' && title.trim() ? title.trim() : String(existing.title);
  const cleanDesc =
    typeof description === 'string' ? description.trim() : String(existing.description);
  const cleanDate =
    typeof classDate === 'string' && classDate.trim()
      ? classDate.trim()
      : String(existing.class_date);
  const cleanStart =
    typeof startTime === 'string' && startTime.trim()
      ? startTime.trim()
      : String(existing.start_time);
  const cleanEnd =
    typeof endTime === 'string' && endTime.trim()
      ? endTime.trim()
      : String(existing.end_time);
  const cleanStatus = ['Upcoming', 'Completed', 'Cancelled'].includes(status)
    ? status
    : String(existing.status);

  if (cleanEnd <= cleanStart) {
    res.status(400).json({ error: 'End time must be after start time.' });
    return;
  }

  let safeZoom = String(existing.zoom_link);
  if (zoomLink !== undefined) {
    if (!String(zoomLink).trim()) {
      safeZoom = '';
    } else {
      const validated = validateSafeHttpUrl(String(zoomLink));
      if (!validated) {
        res.status(400).json({ error: 'Meeting link must be a valid http:// or https:// URL.' });
        return;
      }
      safeZoom = validated;
    }
  }

  const conflictMsg = checkScheduleConflicts({
    excludeId: scheduleId,
    teacherId: tid,
    studentGroup: cleanGroup,
    classDate: cleanDate,
    startTime: cleanStart,
    endTime: cleanEnd,
    status: cleanStatus,
  });

  if (conflictMsg) {
    res.status(409).json({ error: conflictMsg });
    return;
  }

  const dayOfWeek = computeDayOfWeek(cleanDate);
  db.prepare(`
    UPDATE class_schedules
    SET course_id = ?, teacher_id = ?, student_group = ?, title = ?, description = ?,
        class_date = ?, day_of_week = ?, start_time = ?, end_time = ?, zoom_link = ?,
        status = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    cid,
    tid,
    cleanGroup,
    cleanTitle,
    cleanDesc,
    cleanDate,
    dayOfWeek,
    cleanStart,
    cleanEnd,
    safeZoom,
    cleanStatus,
    scheduleId
  );

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'schedule_updated',
    entityType: 'class_schedule',
    entityId: scheduleId,
    details: { status: cleanStatus, classDate: cleanDate },
  });

  res.json({ ok: true });
});

adminRouter.delete('/schedules/:id', (req, res) => {
  const auth = req.auth!;
  const scheduleId = Number(req.params.id);
  db.prepare('DELETE FROM class_schedules WHERE id = ?').run(scheduleId);
  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'schedule_deleted',
    entityType: 'class_schedule',
    entityId: scheduleId,
  });
  res.json({ ok: true });
});

// ======================== ATTENDANCE MANAGEMENT ========================
adminRouter.get('/attendance', (req, res) => {
  const { courseId, teacherId, studentId, date, scheduleId } = req.query;
  const clauses: string[] = [];
  const params: Array<string | number> = [];

  if (courseId) {
    clauses.push('a.course_id = ?');
    params.push(Number(courseId));
  }
  if (teacherId) {
    clauses.push('cs.teacher_id = ?');
    params.push(Number(teacherId));
  }
  if (studentId) {
    clauses.push('a.student_id = ?');
    params.push(Number(studentId));
  }
  if (date) {
    clauses.push('a.attendance_date = ?');
    params.push(String(date));
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

  const records = db
    .prepare(`
      SELECT a.*, c.title as course_title, s.student_code, u.full_name as student_name,
             cs.title as class_title, cs.start_time, cs.end_time, tu.full_name as teacher_name
      FROM attendance a
      JOIN courses c ON c.id = a.course_id
      JOIN students s ON s.id = a.student_id
      JOIN users u ON u.id = s.user_id
      LEFT JOIN class_schedules cs ON cs.id = a.schedule_id
      LEFT JOIN teachers t ON t.id = cs.teacher_id
      LEFT JOIN users tu ON tu.id = t.user_id
      ${whereSql}
      ORDER BY a.attendance_date DESC, a.updated_at DESC
      LIMIT 300
    `)
    .all(...params) as Array<{ status: string }>;

  const schedules = db
    .prepare(`
      SELECT cs.id, cs.course_id, c.title as course_title, cs.student_group,
             cs.title, cs.class_date, cs.start_time, cs.end_time, tu.full_name as teacher_name
      FROM class_schedules cs
      JOIN courses c ON c.id = cs.course_id
      JOIN teachers t ON t.id = cs.teacher_id
      JOIN users tu ON tu.id = t.user_id
      ORDER BY cs.class_date DESC, cs.start_time DESC
    `)
    .all() as Array<{ id: number; course_id: number; student_group: string }>;

  let roster: unknown[] = [];
  if (scheduleId) {
    const selected = schedules.find((s) => s.id === Number(scheduleId));
    if (selected) {
      roster = db
        .prepare(`
          SELECT s.id as student_id, s.student_code, u.full_name, e.student_group,
                 att.id as attendance_id, att.status as attendance_status, att.remarks
          FROM enrollments e
          JOIN students s ON s.id = e.student_id
          JOIN users u ON u.id = s.user_id
          LEFT JOIN attendance att ON att.schedule_id = ? AND att.student_id = s.id
          WHERE e.course_id = ? AND e.status != 'dropped' AND u.status = 'active'
            AND (? = 'All' OR e.student_group = ?)
          ORDER BY u.full_name ASC
        `)
        .all(selected.id, selected.course_id, selected.student_group, selected.student_group);
    }
  }

  const courses = db.prepare('SELECT id, title FROM courses ORDER BY title ASC').all();
  const teachers = db
    .prepare(`
      SELECT t.id, u.full_name FROM teachers t JOIN users u ON u.id = t.user_id ORDER BY u.full_name ASC
    `)
    .all();
  const students = db
    .prepare(`
      SELECT s.id, s.student_code, u.full_name FROM students s JOIN users u ON u.id = s.user_id ORDER BY u.full_name ASC
    `)
    .all();

  res.json({
    summary: {
      total: records.length,
      present: records.filter((r) => r.status === 'Present').length,
      late: records.filter((r) => r.status === 'Late').length,
      absent: records.filter((r) => r.status === 'Absent').length,
    },
    records,
    schedules,
    roster,
    courses,
    teachers,
    students,
  });
});

adminRouter.post('/attendance/mark', (req, res) => {
  const auth = req.auth!;
  const { scheduleId, records } = req.body ?? {};
  const schedId = Number(scheduleId);
  if (!schedId || !Array.isArray(records) || records.length === 0) {
    res.status(400).json({ error: 'Schedule ID and attendance records are required.' });
    return;
  }

  const schedule = db
    .prepare('SELECT id, course_id, class_date FROM class_schedules WHERE id = ?')
    .get(schedId) as { id: number; course_id: number; class_date: string } | undefined;

  if (!schedule) {
    res.status(404).json({ error: 'Schedule not found.' });
    return;
  }

  const upsert = db.prepare(`
    INSERT INTO attendance (schedule_id, course_id, student_id, attendance_date, status, remarks, marked_by_user_id, marked_by_name, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(schedule_id, student_id) DO UPDATE SET
      status = excluded.status,
      remarks = excluded.remarks,
      marked_by_user_id = excluded.marked_by_user_id,
      marked_by_name = excluded.marked_by_name,
      updated_at = datetime('now')
  `);

  for (const item of records) {
    const sid = Number(item?.studentId);
    const status = item?.status;
    const remarks = typeof item?.remarks === 'string' ? item.remarks.trim() : '';
    if (!sid || !['Present', 'Absent', 'Late'].includes(status)) {
      res.status(400).json({ error: 'Invalid attendance status entry.' });
      return;
    }
    upsert.run(
      schedId,
      schedule.course_id,
      sid,
      schedule.class_date,
      status,
      remarks,
      auth.userId,
      `${auth.fullName} (Admin)`
    );
  }

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'admin_attendance_marked',
    entityType: 'schedule',
    entityId: schedId,
    details: { count: records.length },
  });

  res.json({ ok: true });
});

adminRouter.patch('/attendance/:id', (req, res) => {
  const auth = req.auth!;
  const id = Number(req.params.id);
  const { status, remarks } = req.body ?? {};
  if (!['Present', 'Absent', 'Late'].includes(status)) {
    res.status(400).json({ error: 'Invalid attendance status.' });
    return;
  }

  db.prepare(`
    UPDATE attendance
    SET status = ?, remarks = ?, marked_by_user_id = ?, marked_by_name = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    status,
    typeof remarks === 'string' ? remarks.trim() : '',
    auth.userId,
    `${auth.fullName} (Admin)`,
    id
  );

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'attendance_corrected',
    entityType: 'attendance',
    entityId: id,
    details: { status },
  });

  res.json({ ok: true });
});

// ======================== RESULTS & ASSESSMENTS ========================
adminRouter.get('/results', (_req, res) => {
  const courses = db.prepare('SELECT id, title FROM courses ORDER BY title ASC').all();
  const assessments = db
    .prepare(`
      SELECT a.*, c.title as course_title,
             (SELECT COUNT(*) FROM results r WHERE r.assessment_id = a.id) as results_count
      FROM assessments a
      JOIN courses c ON c.id = a.course_id
      ORDER BY a.assessment_date DESC, a.id DESC
    `)
    .all();

  const results = db
    .prepare(`
      SELECT r.*, a.title as assessment_title, a.assessment_type, a.assessment_date,
             c.title as course_title, u.full_name as student_name, s.student_code
      FROM results r
      JOIN assessments a ON a.id = r.assessment_id
      JOIN courses c ON c.id = r.course_id
      JOIN students s ON s.id = r.student_id
      JOIN users u ON u.id = s.user_id
      ORDER BY r.updated_at DESC
    `)
    .all();

  const enrollments = db
    .prepare(`
      SELECT e.course_id, s.id as student_id, s.student_code, u.full_name
      FROM enrollments e
      JOIN students s ON s.id = e.student_id
      JOIN users u ON u.id = s.user_id
      WHERE e.status != 'dropped' AND u.status = 'active'
      ORDER BY u.full_name ASC
    `)
    .all();

  res.json({ courses, assessments, results, enrollments });
});

adminRouter.post('/assessments', (req, res) => {
  const auth = req.auth!;
  const { courseId, title, assessmentType, totalMarks, assessmentDate, isPublished } =
    req.body ?? {};
  const cid = Number(courseId);
  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanType = typeof assessmentType === 'string' ? assessmentType.trim() : 'Assessment';
  const maxMarks = Number(totalMarks ?? 100);
  const cleanDate =
    typeof assessmentDate === 'string' && assessmentDate.trim()
      ? assessmentDate.trim()
      : getPktDateAndTime().date;

  if (!cid || !cleanTitle || Number.isNaN(maxMarks) || maxMarks <= 0) {
    res.status(400).json({ error: 'Course, title, and valid total marks are required.' });
    return;
  }

  const course = db
    .prepare('SELECT instructor_teacher_id FROM courses WHERE id = ?')
    .get(cid) as { instructor_teacher_id: number | null } | undefined;
  if (!course) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }

  const result = db
    .prepare(`
      INSERT INTO assessments (course_id, teacher_id, title, assessment_type, total_marks, assessment_date, is_published, created_by_user_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      cid,
      course.instructor_teacher_id,
      cleanTitle,
      cleanType,
      maxMarks,
      cleanDate,
      isPublished ? 1 : 0,
      auth.userId
    );

  const aid = Number(result.lastInsertRowid);
  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'assessment_created',
    entityType: 'assessment',
    entityId: aid,
    details: { courseId: cid, title: cleanTitle },
  });

  res.status(201).json({ id: aid });
});

adminRouter.post('/assessments/:id/publish', (req, res) => {
  const auth = req.auth!;
  const aid = Number(req.params.id);
  const publish = Boolean(req.body?.isPublished);
  const flag = publish ? 1 : 0;

  db.prepare('UPDATE assessments SET is_published = ? WHERE id = ?').run(flag, aid);
  db.prepare('UPDATE results SET is_published = ? WHERE assessment_id = ?').run(flag, aid);

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: publish ? 'results_published' : 'results_unpublished',
    entityType: 'assessment',
    entityId: aid,
  });

  res.json({ ok: true });
});

adminRouter.delete('/assessments/:id', (req, res) => {
  const auth = req.auth!;
  const aid = Number(req.params.id);
  db.prepare('DELETE FROM assessments WHERE id = ?').run(aid);
  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'assessment_deleted',
    entityType: 'assessment',
    entityId: aid,
  });
  res.json({ ok: true });
});

adminRouter.post('/results', (req, res) => {
  const auth = req.auth!;
  const { assessmentId, studentId, obtainedMarks, grade, feedback, isPublished } =
    req.body ?? {};
  const aid = Number(assessmentId);
  const sid = Number(studentId);
  const obtained = Number(obtainedMarks);

  const assessment = db
    .prepare('SELECT * FROM assessments WHERE id = ?')
    .get(aid) as
    | { id: number; course_id: number; total_marks: number; is_published: number }
    | undefined;

  if (!assessment) {
    res.status(404).json({ error: 'Assessment not found.' });
    return;
  }
  if (Number.isNaN(obtained) || obtained < 0 || obtained > assessment.total_marks) {
    res.status(400).json({
      error: `Obtained marks must be between 0 and ${assessment.total_marks}.`,
    });
    return;
  }

  const computedGrade =
    typeof grade === 'string' && grade.trim()
      ? grade.trim()
      : calculateGrade(obtained, assessment.total_marks);
  const publishFlag =
    typeof isPublished === 'boolean' ? (isPublished ? 1 : 0) : assessment.is_published;

  db.prepare(`
    INSERT INTO results (assessment_id, course_id, student_id, obtained_marks, total_marks, grade, feedback, is_published, updated_by_user_id, updated_by_name, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(assessment_id, student_id) DO UPDATE SET
      obtained_marks = excluded.obtained_marks,
      total_marks = excluded.total_marks,
      grade = excluded.grade,
      feedback = excluded.feedback,
      is_published = excluded.is_published,
      updated_by_user_id = excluded.updated_by_user_id,
      updated_by_name = excluded.updated_by_name,
      updated_at = datetime('now')
  `).run(
    aid,
    assessment.course_id,
    sid,
    obtained,
    assessment.total_marks,
    computedGrade,
    typeof feedback === 'string' ? feedback.trim() : '',
    publishFlag,
    auth.userId,
    `${auth.fullName} (Admin)`
  );

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'admin_result_saved',
    entityType: 'result',
    entityId: `${aid}:${sid}`,
    details: { obtainedMarks: obtained, grade: computedGrade, isPublished: Boolean(publishFlag) },
  });

  res.json({ ok: true });
});

adminRouter.delete('/results/:id', (req, res) => {
  const auth = req.auth!;
  const id = Number(req.params.id);
  db.prepare('DELETE FROM results WHERE id = ?').run(id);
  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'result_deleted',
    entityType: 'result',
    entityId: id,
  });
  res.json({ ok: true });
});

// ======================== ASSIGNMENT MONITORING ========================
adminRouter.get('/assignments', (_req, res) => {
  const assignments = db
    .prepare(`
      SELECT a.*, c.title as course_title, tu.full_name as teacher_name,
             (SELECT COUNT(*) FROM submissions s WHERE s.assignment_id = a.id) as submission_count,
             (SELECT COUNT(*) FROM submissions s WHERE s.assignment_id = a.id AND s.status = 'Reviewed') as reviewed_count
      FROM assignments a
      JOIN courses c ON c.id = a.course_id
      JOIN teachers t ON t.id = a.teacher_id
      JOIN users tu ON tu.id = t.user_id
      ORDER BY a.created_at DESC
    `)
    .all();

  const recentSubmissions = db
    .prepare(`
      SELECT sub.*, asn.title as assignment_title, c.title as course_title,
             u.full_name as student_name, s.student_code
      FROM submissions sub
      JOIN assignments asn ON asn.id = sub.assignment_id
      JOIN courses c ON c.id = asn.course_id
      JOIN students s ON s.id = sub.student_id
      JOIN users u ON u.id = s.user_id
      ORDER BY sub.submitted_at DESC
      LIMIT 100
    `)
    .all();

  res.json({ assignments, recentSubmissions });
});

adminRouter.patch('/assignments/:id', (req, res) => {
  const auth = req.auth!;
  const id = Number(req.params.id);
  const existing = db
    .prepare('SELECT * FROM assignments WHERE id = ?')
    .get(id) as { status: string; deadline: string } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Assignment not found.' });
    return;
  }

  const nextStatus =
    req.body?.status === 'closed'
      ? 'closed'
      : req.body?.status === 'open'
        ? 'open'
        : existing.status;
  const nextDeadline =
    typeof req.body?.deadline === 'string' && req.body.deadline.trim()
      ? req.body.deadline.trim()
      : existing.deadline;

  db.prepare('UPDATE assignments SET status = ?, deadline = ? WHERE id = ?').run(
    nextStatus,
    nextDeadline,
    id
  );

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'assignment_updated',
    entityType: 'assignment',
    entityId: id,
    details: { status: nextStatus, deadline: nextDeadline },
  });

  res.json({ ok: true });
});

adminRouter.delete('/assignments/:id', (req, res) => {
  const auth = req.auth!;
  const id = Number(req.params.id);
  db.prepare('DELETE FROM assignments WHERE id = ?').run(id);
  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'assignment_deleted',
    entityType: 'assignment',
    entityId: id,
  });
  res.json({ ok: true });
});

// ======================== ANNOUNCEMENTS ========================
adminRouter.get('/announcements', (_req, res) => {
  const announcements = db
    .prepare(`
      SELECT a.*, c.title as course_title,
             (SELECT COUNT(*) FROM announcement_reads ar WHERE ar.announcement_id = a.id) as reads_count
      FROM announcements a
      LEFT JOIN courses c ON c.id = a.target_course_id
      ORDER BY a.is_important DESC, a.publish_at DESC, a.id DESC
    `)
    .all();

  const courses = db.prepare('SELECT id, title FROM courses ORDER BY title ASC').all();
  const users = db
    .prepare(`SELECT id, full_name, role, email FROM users WHERE status = 'active' ORDER BY role, full_name`)
    .all();
  const groupsRows = db
    .prepare('SELECT DISTINCT student_group FROM students')
    .all() as Array<{ student_group: string }>;

  res.json({
    announcements,
    courses,
    users,
    groups: Array.from(
      new Set(['Batch 2026-A', 'Batch 2026-B', ...groupsRows.map((g) => g.student_group)])
    ).filter(Boolean),
  });
});

adminRouter.post('/announcements', (req, res) => {
  const auth = req.auth!;
  const {
    title,
    content,
    targetScope,
    targetCourseId,
    targetGroup,
    targetUserIds,
    category,
    isImportant,
    publishAt,
  } = req.body ?? {};

  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanContent = typeof content === 'string' ? content.trim() : '';
  const validScopes = [
    'all_students',
    'all_teachers',
    'all_users',
    'course',
    'student_group',
    'selected_users',
  ];
  const scope = validScopes.includes(targetScope) ? targetScope : 'all_users';
  const validCats = ['academy', 'teacher', 'schedule', 'assignment', 'exam'];
  const cat = validCats.includes(category) ? category : 'academy';

  if (!cleanTitle || !cleanContent) {
    res.status(400).json({ error: 'Announcement title and content are required.' });
    return;
  }

  const courseIdVal = scope === 'course' && targetCourseId ? Number(targetCourseId) : null;
  const groupVal =
    scope === 'student_group' && typeof targetGroup === 'string'
      ? targetGroup.trim()
      : '';
  const userIdsVal =
    scope === 'selected_users' && Array.isArray(targetUserIds)
      ? JSON.stringify(targetUserIds.map(Number).filter(Boolean))
      : '[]';
  const publishAtVal =
    typeof publishAt === 'string' && publishAt.trim()
      ? publishAt.trim().replace('T', ' ')
      : `${getPktDateAndTime().date} ${getPktDateAndTime().time}:00`;

  const result = db
    .prepare(`
      INSERT INTO announcements (
        title, content, author_user_id, author_name, author_role,
        target_scope, target_course_id, target_group, target_user_ids_json,
        category, is_important, publish_at
      ) VALUES (?, ?, ?, ?, 'admin', ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      cleanTitle,
      cleanContent,
      auth.userId,
      auth.fullName,
      scope,
      courseIdVal,
      groupVal,
      userIdsVal,
      cat,
      isImportant ? 1 : 0,
      publishAtVal
    );

  const id = Number(result.lastInsertRowid);
  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'announcement_published',
    entityType: 'announcement',
    entityId: id,
    details: { title: cleanTitle, targetScope: scope },
  });

  res.status(201).json({ id });
});

adminRouter.delete('/announcements/:id', (req, res) => {
  const auth = req.auth!;
  const id = Number(req.params.id);
  db.prepare('DELETE FROM announcements WHERE id = ?').run(id);
  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'announcement_deleted',
    entityType: 'announcement',
    entityId: id,
  });
  res.json({ ok: true });
});

// ======================== STUDY MATERIALS ========================
adminRouter.get('/materials', (_req, res) => {
  const materials = db
    .prepare(`
      SELECT sm.*, c.title as course_title, u.full_name as uploaded_by_name
      FROM study_materials sm
      JOIN courses c ON c.id = sm.course_id
      LEFT JOIN users u ON u.id = sm.uploaded_by_user_id
      ORDER BY sm.created_at DESC, sm.id DESC
    `)
    .all();
  const courses = db.prepare('SELECT id, title FROM courses ORDER BY title ASC').all();
  res.json({ materials, courses });
});

adminRouter.post('/materials', (req, res) => {
  const auth = req.auth!;
  const {
    courseId,
    title,
    description,
    materialType,
    fileUrl,
    fileName,
    externalUrl,
    visibility,
  } = req.body ?? {};

  const cid = Number(courseId);
  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const validTypes = ['PDF', 'Document', 'Presentation', 'Recording', 'Link'];
  const mType = validTypes.includes(materialType) ? materialType : 'Document';
  const validVis = ['all_enrolled', 'teachers_only', 'course_specific'];
  const vis = validVis.includes(visibility) ? visibility : 'all_enrolled';

  if (!cid || !cleanTitle) {
    res.status(400).json({ error: 'Course and material title are required.' });
    return;
  }

  let cleanExternal = '';
  if (externalUrl && String(externalUrl).trim()) {
    const validated = validateSafeHttpUrl(String(externalUrl));
    if (!validated) {
      res.status(400).json({ error: 'External URL must be http:// or https://.' });
      return;
    }
    cleanExternal = validated;
  }

  const cleanFileUrl = typeof fileUrl === 'string' ? fileUrl.trim() : '';
  const cleanFileName = typeof fileName === 'string' ? fileName.trim() : '';
  if (!cleanFileUrl && !cleanExternal) {
    res.status(400).json({ error: 'Upload a file or enter a valid resource link.' });
    return;
  }

  const result = db
    .prepare(`
      INSERT INTO study_materials (
        course_id, uploaded_by_user_id, title, description, material_type,
        file_url, file_name, external_url, visibility
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      cid,
      auth.userId,
      cleanTitle,
      typeof description === 'string' ? description.trim() : '',
      mType,
      cleanFileUrl,
      cleanFileName,
      cleanExternal,
      vis
    );

  const id = Number(result.lastInsertRowid);
  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'admin_material_uploaded',
    entityType: 'study_material',
    entityId: id,
    details: { courseId: cid, title: cleanTitle, visibility: vis },
  });

  res.status(201).json({ id });
});

adminRouter.patch('/materials/:id', (req, res) => {
  const id = Number(req.params.id);
  const validVis = ['all_enrolled', 'teachers_only', 'course_specific'];
  if (!validVis.includes(req.body?.visibility)) {
    res.status(400).json({ error: 'Invalid visibility option.' });
    return;
  }
  db.prepare('UPDATE study_materials SET visibility = ? WHERE id = ?').run(
    req.body.visibility,
    id
  );
  res.json({ ok: true });
});

adminRouter.delete('/materials/:id', (req, res) => {
  const auth = req.auth!;
  const id = Number(req.params.id);
  db.prepare('DELETE FROM study_materials WHERE id = ?').run(id);
  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'material_deleted',
    entityType: 'study_material',
    entityId: id,
  });
  res.json({ ok: true });
});

// ======================== PERMISSIONS & SETTINGS ========================
adminRouter.get('/permissions', (_req, res) => {
  res.json({ permissions: getPermissionsMap() });
});

adminRouter.put('/permissions', (req, res) => {
  const auth = req.auth!;
  const incoming = req.body?.permissions;
  if (!incoming || typeof incoming !== 'object') {
    res.status(400).json({ error: 'Permissions map is required.' });
    return;
  }

  const allowedKeys = new Set([
    'student_can_edit_profile',
    'student_can_resubmit_assignments',
    'student_allow_late_submissions',
    'student_join_window_minutes',
    'teacher_can_edit_attendance',
    'teacher_attendance_edit_hours',
    'teacher_can_edit_results',
    'teacher_can_publish_results',
    'teacher_can_edit_schedule',
    'teacher_can_manage_materials',
  ]);

  const upsert = db.prepare(`
    INSERT INTO portal_permissions (key, value, updated_at)
    VALUES (?, ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
  `);

  for (const [key, val] of Object.entries(incoming)) {
    if (allowedKeys.has(key)) {
      upsert.run(key, String(val));
    }
  }

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'permissions_updated',
    entityType: 'portal_permissions',
    details: incoming as Record<string, unknown>,
  });

  res.json({ permissions: getPermissionsMap() });
});

adminRouter.get('/settings', (_req, res) => {
  res.json({ settings: getSettingsMap() });
});

adminRouter.put('/settings', (req, res) => {
  const auth = req.auth!;
  const incoming = req.body?.settings;
  if (!incoming || typeof incoming !== 'object') {
    res.status(400).json({ error: 'Settings map is required.' });
    return;
  }

  const allowedKeys = new Set([
    'academy_name',
    'academy_short_name',
    'academy_tagline',
    'academic_session',
    'timezone',
    'timezone_label',
    'default_class_duration_minutes',
    'notifications_enabled',
    'support_phone_primary',
    'support_phone_secondary',
  ]);

  const upsert = db.prepare(`
    INSERT INTO system_settings (key, value, updated_at)
    VALUES (?, ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
  `);

  for (const [key, val] of Object.entries(incoming)) {
    if (allowedKeys.has(key)) {
      upsert.run(key, String(val).trim());
    }
  }

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'system_settings_updated',
    entityType: 'system_settings',
    details: incoming as Record<string, unknown>,
  });

  res.json({ settings: getSettingsMap() });
});

// ======================== PASSWORD RESET REQUESTS & AUDIT LOGS ========================
adminRouter.get('/password-resets', (_req, res) => {
  const requests = db
    .prepare(`
      SELECT pr.*, u.full_name as matched_full_name, u.username as matched_username, u.email as matched_email
      FROM password_reset_requests pr
      LEFT JOIN users u ON u.id = pr.matched_user_id
      ORDER BY CASE WHEN pr.status = 'pending' THEN 0 ELSE 1 END, pr.created_at DESC
      LIMIT 100
    `)
    .all();
  res.json({ requests });
});

adminRouter.post('/password-resets/:id/resolve', (req, res) => {
  const auth = req.auth!;
  const id = Number(req.params.id);
  const rawNewPassword =
    typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

  const requestRow = db
    .prepare('SELECT * FROM password_reset_requests WHERE id = ?')
    .get(id) as { id: number; matched_user_id: number | null; identifier: string } | undefined;

  if (!requestRow) {
    res.status(404).json({ error: 'Password reset request not found.' });
    return;
  }

  if (rawNewPassword) {
    if (rawNewPassword.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }
    if (requestRow.matched_user_id) {
      db.prepare(`
        UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?
      `).run(hashPassword(rawNewPassword), requestRow.matched_user_id);
    }
  }

  db.prepare(`
    UPDATE password_reset_requests
    SET status = 'resolved', resolved_at = datetime('now'), resolved_by_user_id = ?
    WHERE id = ?
  `).run(auth.userId, id);

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'admin',
    action: 'password_reset_resolved',
    entityType: 'password_reset_request',
    entityId: id,
    details: { identifier: requestRow.identifier, passwordUpdated: Boolean(rawNewPassword) },
  });

  res.json({ ok: true });
});

adminRouter.get('/audit-logs', (_req, res) => {
  const logs = db
    .prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 200')
    .all();
  res.json({ logs });
});

// ======================== REPORTS & CSV EXPORTS ========================
adminRouter.get('/reports', (_req, res) => {
  const courseAnalytics = db
    .prepare(`
      SELECT c.id, c.title, c.category, c.progress_percent,
             (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status != 'dropped') as enrolled_count,
             (SELECT COUNT(*) FROM class_schedules cs WHERE cs.course_id = c.id) as total_classes,
             (SELECT COUNT(*) FROM attendance a WHERE a.course_id = c.id AND a.status IN ('Present', 'Late')) as attended_records,
             (SELECT COUNT(*) FROM attendance a WHERE a.course_id = c.id) as total_attendance_records,
             (SELECT AVG(CASE WHEN r.total_marks > 0 THEN (r.obtained_marks * 100.0 / r.total_marks) END) FROM results r WHERE r.course_id = c.id) as avg_result_percent
      FROM courses c
      ORDER BY c.id ASC
    `)
    .all();

  const teacherActivity = db
    .prepare(`
      SELECT t.id, t.faculty_code, u.full_name, t.specialization, u.status,
             (SELECT COUNT(*) FROM courses c WHERE c.instructor_teacher_id = t.id) as courses_count,
             (SELECT COUNT(*) FROM class_schedules cs WHERE cs.teacher_id = t.id) as scheduled_classes,
             (SELECT COUNT(*) FROM assignments asn WHERE asn.teacher_id = t.id) as assignments_created,
             (SELECT COUNT(*) FROM study_materials sm WHERE sm.uploaded_by_user_id = u.id) as materials_uploaded
      FROM teachers t
      JOIN users u ON u.id = t.user_id
      ORDER BY t.id ASC
    `)
    .all();

  const assignmentCompletion = db
    .prepare(`
      SELECT asn.id, asn.title, c.title as course_title, asn.deadline, asn.status,
             (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = asn.course_id AND e.status != 'dropped') as expected_students,
             (SELECT COUNT(*) FROM submissions s WHERE s.assignment_id = asn.id) as submitted_count,
             (SELECT COUNT(*) FROM submissions s WHERE s.assignment_id = asn.id AND s.status = 'Reviewed') as reviewed_count
      FROM assignments asn
      JOIN courses c ON c.id = asn.course_id
      ORDER BY asn.deadline DESC
    `)
    .all();

  res.json({
    courseAnalytics,
    teacherActivity,
    assignmentCompletion,
  });
});

adminRouter.get('/export/:type', (req, res) => {
  const type = String(req.params.type || '');
  let headers: string[] = [];
  let rows: unknown[][] = [];

  if (type === 'students') {
    headers = ['Student ID', 'Full Name', 'Username', 'Email', 'Phone', 'Batch/Group', 'Status', 'Enrollment Date'];
    const data = db
      .prepare(`
        SELECT s.student_code, u.full_name, u.username, u.email, u.phone, s.student_group, u.status, s.enrollment_date
        FROM students s JOIN users u ON u.id = s.user_id ORDER BY s.id ASC
      `)
      .all() as Array<Record<string, unknown>>;
    rows = data.map((d) => [
      d.student_code,
      d.full_name,
      d.username,
      d.email,
      d.phone,
      d.student_group,
      d.status,
      d.enrollment_date,
    ]);
  } else if (type === 'attendance') {
    headers = ['Date', 'Course', 'Class Title', 'Student ID', 'Student Name', 'Status', 'Remarks', 'Marked By'];
    const data = db
      .prepare(`
        SELECT a.attendance_date, c.title as course_title, COALESCE(cs.title, '') as class_title,
               s.student_code, u.full_name, a.status, a.remarks, a.marked_by_name
        FROM attendance a
        JOIN courses c ON c.id = a.course_id
        JOIN students s ON s.id = a.student_id
        JOIN users u ON u.id = s.user_id
        LEFT JOIN class_schedules cs ON cs.id = a.schedule_id
        ORDER BY a.attendance_date DESC
      `)
      .all() as Array<Record<string, unknown>>;
    rows = data.map((d) => [
      d.attendance_date,
      d.course_title,
      d.class_title,
      d.student_code,
      d.full_name,
      d.status,
      d.remarks,
      d.marked_by_name,
    ]);
  } else if (type === 'results') {
    headers = ['Assessment Date', 'Course', 'Assessment', 'Student ID', 'Student Name', 'Obtained', 'Total', 'Grade', 'Published'];
    const data = db
      .prepare(`
        SELECT a.assessment_date, c.title as course_title, a.title as assessment_title,
               s.student_code, u.full_name, r.obtained_marks, r.total_marks, r.grade, r.is_published
        FROM results r
        JOIN assessments a ON a.id = r.assessment_id
        JOIN courses c ON c.id = r.course_id
        JOIN students s ON s.id = r.student_id
        JOIN users u ON u.id = s.user_id
        ORDER BY a.assessment_date DESC
      `)
      .all() as Array<Record<string, unknown>>;
    rows = data.map((d) => [
      d.assessment_date,
      d.course_title,
      d.assessment_title,
      d.student_code,
      d.full_name,
      d.obtained_marks,
      d.total_marks,
      d.grade,
      d.is_published ? 'Published' : 'Draft',
    ]);
  } else if (type === 'schedules') {
    headers = ['Date', 'Day', 'Start Time', 'End Time', 'Course', 'Teacher', 'Group', 'Title', 'Status'];
    const data = db
      .prepare(`
        SELECT cs.class_date, cs.day_of_week, cs.start_time, cs.end_time, c.title as course_title,
               u.full_name as teacher_name, cs.student_group, cs.title, cs.status
        FROM class_schedules cs
        JOIN courses c ON c.id = cs.course_id
        JOIN teachers t ON t.id = cs.teacher_id
        JOIN users u ON u.id = t.user_id
        ORDER BY cs.class_date ASC, cs.start_time ASC
      `)
      .all() as Array<Record<string, unknown>>;
    rows = data.map((d) => [
      d.class_date,
      d.day_of_week,
      d.start_time,
      d.end_time,
      d.course_title,
      d.teacher_name,
      d.student_group,
      d.title,
      d.status,
    ]);
  } else if (type === 'assignments') {
    headers = ['Course', 'Assignment Title', 'Deadline', 'Status', 'Submissions', 'Reviewed'];
    const data = db
      .prepare(`
        SELECT c.title as course_title, a.title, a.deadline, a.status,
               (SELECT COUNT(*) FROM submissions s WHERE s.assignment_id = a.id) as sub_count,
               (SELECT COUNT(*) FROM submissions s WHERE s.assignment_id = a.id AND s.status = 'Reviewed') as rev_count
        FROM assignments a
        JOIN courses c ON c.id = a.course_id
        ORDER BY a.deadline DESC
      `)
      .all() as Array<Record<string, unknown>>;
    rows = data.map((d) => [
      d.course_title,
      d.title,
      d.deadline,
      d.status,
      d.sub_count,
      d.rev_count,
    ]);
  } else if (type === 'teacher_activity') {
    headers = ['Faculty Code', 'Teacher Name', 'Specialization', 'Status', 'Courses', 'Scheduled Classes', 'Assignments Created'];
    const data = db
      .prepare(`
        SELECT t.faculty_code, u.full_name, t.specialization, u.status,
               (SELECT COUNT(*) FROM courses c WHERE c.instructor_teacher_id = t.id) as courses_count,
               (SELECT COUNT(*) FROM class_schedules cs WHERE cs.teacher_id = t.id) as classes_count,
               (SELECT COUNT(*) FROM assignments a WHERE a.teacher_id = t.id) as asn_count
        FROM teachers t JOIN users u ON u.id = t.user_id ORDER BY t.id ASC
      `)
      .all() as Array<Record<string, unknown>>;
    rows = data.map((d) => [
      d.faculty_code,
      d.full_name,
      d.specialization,
      d.status,
      d.courses_count,
      d.classes_count,
      d.asn_count,
    ]);
  } else {
    res.status(400).json({ error: 'Unknown export report type.' });
    return;
  }

  const csvLines = [
    headers.map(sanitizeCsvCell).join(','),
    ...rows.map((r) => r.map(sanitizeCsvCell).join(',')),
  ];

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="idh-${type}-${getPktDateAndTime().date}.csv"`
  );
  res.send(csvLines.join('\r\n'));
});
