import { Router } from 'express';
import { db, getPermissionsMap, getSettingsMap, logAudit } from '../db.ts';
import {
  getPktDateAndTime,
  requireAuth,
  requireRole,
  validateSafeHttpUrl,
} from '../security.ts';

export const teacherRouter = Router();

teacherRouter.use(requireAuth, requireRole('teacher'));

function getTeacherCourseIds(teacherId: number): number[] {
  const rows = db
    .prepare(`
      SELECT DISTINCT id as course_id FROM courses WHERE instructor_teacher_id = ?
      UNION
      SELECT DISTINCT course_id FROM enrollments WHERE teacher_id = ? AND status != 'dropped'
      UNION
      SELECT DISTINCT course_id FROM class_schedules WHERE teacher_id = ?
    `)
    .all(teacherId, teacherId, teacherId) as Array<{ course_id: number }>;
  return rows.map((r) => r.course_id);
}

function assertCourseAssigned(teacherId: number, courseId: number): boolean {
  return getTeacherCourseIds(teacherId).includes(courseId);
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

function getTeacherAnnouncements(userId: number, teacherId: number) {
  const courseIds = getTeacherCourseIds(teacherId);
  const rows = db
    .prepare(`
      SELECT a.*, c.title as course_title,
             CASE WHEN ar.user_id IS NOT NULL THEN 1 ELSE 0 END as is_read
      FROM announcements a
      LEFT JOIN courses c ON c.id = a.target_course_id
      LEFT JOIN announcement_reads ar ON ar.announcement_id = a.id AND ar.user_id = ?
      WHERE datetime(a.publish_at) <= datetime('now', '+5 hours')
        AND (
          a.target_scope IN ('all_teachers', 'all_users')
          OR a.author_user_id = ?
          OR a.target_scope = 'course'
          OR a.target_scope = 'selected_users'
        )
      ORDER BY a.is_important DESC, a.publish_at DESC, a.id DESC
    `)
    .all(userId, userId) as Array<{
      id: number;
      title: string;
      content: string;
      author_user_id: number;
      author_name: string;
      author_role: string;
      target_scope: string;
      target_course_id: number | null;
      course_title: string | null;
      target_group: string;
      target_user_ids_json: string;
      category: string;
      is_important: number;
      publish_at: string;
      created_at: string;
      is_read: number;
    }>;

  return rows.filter((row) => {
    if (row.author_user_id === userId) return true;
    if (row.target_scope === 'course') {
      return row.target_course_id !== null && courseIds.includes(row.target_course_id);
    }
    if (row.target_scope === 'selected_users') {
      try {
        const ids = JSON.parse(row.target_user_ids_json) as number[];
        return Array.isArray(ids) && ids.includes(userId);
      } catch {
        return false;
      }
    }
    return true;
  });
}

teacherRouter.get('/dashboard', (req, res) => {
  const auth = req.auth!;
  const teacherId = auth.teacherId!;
  const pkt = getPktDateAndTime();
  const permissions = getPermissionsMap();
  const settings = getSettingsMap();
  const courseIds = getTeacherCourseIds(teacherId);

  const courses =
    courseIds.length > 0
      ? db
          .prepare(`
            SELECT c.id, c.title, c.category, c.progress_percent, c.status,
                   (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status != 'dropped') as student_count
            FROM courses c
            WHERE c.id IN (${courseIds.map(() => '?').join(',')})
          `)
          .all(...courseIds)
      : [];

  const totalStudentsRow =
    courseIds.length > 0
      ? (db
          .prepare(`
            SELECT COUNT(DISTINCT student_id) as count
            FROM enrollments
            WHERE status != 'dropped' AND (teacher_id = ? OR course_id IN (${courseIds.map(() => '?').join(',')}))
          `)
          .get(teacherId, ...courseIds) as { count: number })
      : { count: 0 };

  const schedules = db
    .prepare(`
      SELECT cs.*, c.title as course_title
      FROM class_schedules cs
      JOIN courses c ON c.id = cs.course_id
      WHERE cs.teacher_id = ?
      ORDER BY cs.class_date ASC, cs.start_time ASC
    `)
    .all(teacherId) as Array<{
      id: number;
      class_date: string;
      start_time: string;
      end_time: string;
      status: string;
    }>;

  const todaysClasses = schedules.filter((s) => s.class_date === pkt.date);
  const upcomingClasses = schedules.filter(
    (s) =>
      s.status === 'Upcoming' &&
      (s.class_date > pkt.date || (s.class_date === pkt.date && s.end_time >= pkt.time))
  );

  const pendingReviews = db
    .prepare(`
      SELECT COUNT(*) as count
      FROM submissions s
      JOIN assignments a ON a.id = s.assignment_id
      WHERE a.teacher_id = ? AND s.status = 'Submitted'
    `)
    .get(teacherId) as { count: number };

  const announcements = getTeacherAnnouncements(auth.userId, teacherId);

  res.json({
    pkt,
    permissions,
    settings,
    courses,
    totalAssignedStudents: totalStudentsRow.count,
    todaysClasses,
    upcomingClasses: upcomingClasses.slice(0, 6),
    nextClass: upcomingClasses[0] ?? null,
    pendingAssignmentsCount: pendingReviews.count,
    recentAnnouncements: announcements.slice(0, 5),
    unreadAnnouncementsCount: announcements.filter((a) => !a.is_read).length,
  });
});

teacherRouter.get('/schedule', (req, res) => {
  const teacherId = req.auth!.teacherId!;
  const pkt = getPktDateAndTime();
  const rows = db
    .prepare(`
      SELECT cs.*, c.title as course_title, c.category as course_category
      FROM class_schedules cs
      JOIN courses c ON c.id = cs.course_id
      WHERE cs.teacher_id = ?
      ORDER BY cs.class_date ASC, cs.start_time ASC
    `)
    .all(teacherId) as Array<{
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

  res.json({ pkt, schedules });
});

teacherRouter.get('/courses', (req, res) => {
  const teacherId = req.auth!.teacherId!;
  const courseIds = getTeacherCourseIds(teacherId);
  if (courseIds.length === 0) {
    res.json({ courses: [] });
    return;
  }

  const placeholders = courseIds.map(() => '?').join(',');
  const courses = db
    .prepare(`
      SELECT c.*,
             (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status != 'dropped') as student_count
      FROM courses c
      WHERE c.id IN (${placeholders})
      ORDER BY c.id ASC
    `)
    .all(...courseIds) as Array<Record<string, unknown>>;

  const materials = db
    .prepare(`
      SELECT * FROM study_materials
      WHERE course_id IN (${placeholders})
      ORDER BY created_at DESC
    `)
    .all(...courseIds);

  const schedules = db
    .prepare(`
      SELECT * FROM class_schedules
      WHERE course_id IN (${placeholders}) AND teacher_id = ?
      ORDER BY class_date ASC, start_time ASC
    `)
    .all(...courseIds, teacherId);

  const enrollments = db
    .prepare(`
      SELECT e.course_id, e.student_id, e.student_group, e.progress_percent,
             s.student_code, u.full_name, u.email, u.avatar_url
      FROM enrollments e
      JOIN students s ON s.id = e.student_id
      JOIN users u ON u.id = s.user_id
      WHERE e.course_id IN (${placeholders}) AND e.status != 'dropped'
      ORDER BY u.full_name ASC
    `)
    .all(...courseIds);

  res.json({
    courses: courses.map((c) => ({
      ...c,
      students: enrollments.filter((e: any) => e.course_id === c.id),
      materials: materials.filter((m: any) => m.course_id === c.id),
      schedules: schedules.filter((s: any) => s.course_id === c.id),
    })),
  });
});

teacherRouter.patch('/courses/:id/progress', (req, res) => {
  const auth = req.auth!;
  const courseId = Number(req.params.id);
  if (!assertCourseAssigned(auth.teacherId!, courseId)) {
    res.status(403).json({ error: 'You are not assigned to this course.' });
    return;
  }
  const progress = Math.max(0, Math.min(100, Number(req.body?.progressPercent ?? 0)));
  db.prepare('UPDATE courses SET progress_percent = ? WHERE id = ?').run(progress, courseId);
  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'teacher',
    action: 'course_progress_updated',
    entityType: 'course',
    entityId: courseId,
    details: { progress },
  });
  res.json({ ok: true });
});

teacherRouter.get('/students', (req, res) => {
  const teacherId = req.auth!.teacherId!;
  const courseIds = getTeacherCourseIds(teacherId);
  if (courseIds.length === 0) {
    res.json({ students: [] });
    return;
  }

  const placeholders = courseIds.map(() => '?').join(',');
  const students = db
    .prepare(`
      SELECT e.id as enrollment_id, e.course_id, c.title as course_title,
             e.student_group, e.progress_percent, e.status as enrollment_status,
             s.id as student_id, s.student_code,
             u.full_name, u.email, u.phone, u.avatar_url,
             (SELECT COUNT(*) FROM attendance a WHERE a.student_id = s.id AND a.course_id = e.course_id) as total_classes,
             (SELECT COUNT(*) FROM attendance a WHERE a.student_id = s.id AND a.course_id = e.course_id AND a.status IN ('Present', 'Late')) as attended_classes,
             (SELECT COUNT(*) FROM submissions sub JOIN assignments asn ON asn.id = sub.assignment_id WHERE sub.student_id = s.id AND asn.course_id = e.course_id) as submitted_assignments,
             (SELECT COUNT(*) FROM assignments asn WHERE asn.course_id = e.course_id) as total_assignments
      FROM enrollments e
      JOIN students s ON s.id = e.student_id
      JOIN users u ON u.id = s.user_id
      JOIN courses c ON c.id = e.course_id
      WHERE e.status != 'dropped' AND u.status = 'active'
        AND (e.teacher_id = ? OR e.course_id IN (${placeholders}))
      ORDER BY c.title ASC, u.full_name ASC
    `)
    .all(teacherId, ...courseIds);

  res.json({ students });
});

teacherRouter.get('/attendance', (req, res) => {
  const teacherId = req.auth!.teacherId!;
  const scheduleId = req.query.scheduleId ? Number(req.query.scheduleId) : null;

  const schedules = db
    .prepare(`
      SELECT cs.id, cs.course_id, c.title as course_title, cs.student_group,
             cs.title, cs.class_date, cs.start_time, cs.end_time, cs.status
      FROM class_schedules cs
      JOIN courses c ON c.id = cs.course_id
      WHERE cs.teacher_id = ?
      ORDER BY cs.class_date DESC, cs.start_time DESC
    `)
    .all(teacherId) as Array<{
      id: number;
      course_id: number;
      student_group: string;
    }>;

  let roster: unknown[] = [];
  if (scheduleId) {
    const selected = schedules.find((s) => s.id === scheduleId);
    if (!selected) {
      res.status(403).json({ error: 'Schedule not assigned to you.' });
      return;
    }
    roster = db
      .prepare(`
        SELECT s.id as student_id, s.student_code, u.full_name, e.student_group,
               att.id as attendance_id, att.status as attendance_status, att.remarks,
               att.marked_by_name, att.updated_at
        FROM enrollments e
        JOIN students s ON s.id = e.student_id
        JOIN users u ON u.id = s.user_id
        LEFT JOIN attendance att ON att.schedule_id = ? AND att.student_id = s.id
        WHERE e.course_id = ? AND e.status != 'dropped' AND u.status = 'active'
          AND (? = 'All' OR e.student_group = ?)
        ORDER BY u.full_name ASC
      `)
      .all(scheduleId, selected.course_id, selected.student_group, selected.student_group);
  }

  const history = db
    .prepare(`
      SELECT a.*, c.title as course_title, u.full_name as student_name, s.student_code,
             cs.title as class_title
      FROM attendance a
      JOIN class_schedules cs ON cs.id = a.schedule_id
      JOIN courses c ON c.id = a.course_id
      JOIN students s ON s.id = a.student_id
      JOIN users u ON u.id = s.user_id
      WHERE cs.teacher_id = ?
      ORDER BY a.attendance_date DESC, a.updated_at DESC
      LIMIT 150
    `)
    .all(teacherId);

  res.json({ schedules, roster, history });
});

teacherRouter.post('/attendance/mark', (req, res) => {
  const auth = req.auth!;
  const permissions = getPermissionsMap();

  if (permissions.teacher_can_edit_attendance !== 'true' || !auth.canEditAttendance) {
    res.status(403).json({
      error: 'Attendance editing is currently restricted by the administrator.',
    });
    return;
  }

  const { scheduleId, records } = req.body ?? {};
  const schedId = Number(scheduleId);
  if (!schedId || !Array.isArray(records) || records.length === 0) {
    res.status(400).json({ error: 'Schedule ID and attendance records are required.' });
    return;
  }

  const schedule = db
    .prepare('SELECT * FROM class_schedules WHERE id = ? AND teacher_id = ?')
    .get(schedId, auth.teacherId!) as
    | { id: number; course_id: number; class_date: string }
    | undefined;

  if (!schedule) {
    res.status(403).json({ error: 'Schedule is not assigned to you.' });
    return;
  }

  const editWindowHours =
    Number(permissions.teacher_attendance_edit_hours ?? '48') || 48;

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
    const studentId = Number(item?.studentId);
    const status = item?.status;
    const remarks = typeof item?.remarks === 'string' ? item.remarks.trim() : '';

    if (!studentId || !['Present', 'Absent', 'Late'].includes(status)) {
      res.status(400).json({ error: 'Invalid attendance status entry.' });
      return;
    }

    const enrolled = db
      .prepare(
        `SELECT id FROM enrollments WHERE student_id = ? AND course_id = ? AND status != 'dropped'`
      )
      .get(studentId, schedule.course_id);
    if (!enrolled) {
      res.status(403).json({ error: 'Cannot mark attendance for an unenrolled student.' });
      return;
    }

    const existing = db
      .prepare('SELECT updated_at FROM attendance WHERE schedule_id = ? AND student_id = ?')
      .get(schedId, studentId) as { updated_at: string } | undefined;

    if (existing && editWindowHours > 0) {
      const prevMs = Date.parse(existing.updated_at.replace(' ', 'T') + 'Z');
      if (!Number.isNaN(prevMs)) {
        const elapsedHours = (Date.now() - prevMs) / (1000 * 60 * 60);
        if (elapsedHours > editWindowHours) {
          res.status(403).json({
            error: `Attendance edit window (${editWindowHours}h) has expired for this record. Contact Admin to correct older attendance.`,
          });
          return;
        }
      }
    }

    upsert.run(
      schedId,
      schedule.course_id,
      studentId,
      schedule.class_date,
      status,
      remarks,
      auth.userId,
      auth.fullName
    );
  }

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'teacher',
    action: 'attendance_marked',
    entityType: 'schedule',
    entityId: schedId,
    details: { count: records.length, date: schedule.class_date },
  });

  res.json({ ok: true });
});

teacherRouter.get('/assignments', (req, res) => {
  const teacherId = req.auth!.teacherId!;
  const courseIds = getTeacherCourseIds(teacherId);
  if (courseIds.length === 0) {
    res.json({ assignments: [], courses: [] });
    return;
  }

  const placeholders = courseIds.map(() => '?').join(',');
  const courses = db
    .prepare(`SELECT id, title FROM courses WHERE id IN (${placeholders}) ORDER BY title ASC`)
    .all(...courseIds);

  const assignments = db
    .prepare(`
      SELECT a.*, c.title as course_title,
             (SELECT COUNT(*) FROM submissions s WHERE s.assignment_id = a.id) as submission_count,
             (SELECT COUNT(*) FROM submissions s WHERE s.assignment_id = a.id AND s.status = 'Reviewed') as reviewed_count
      FROM assignments a
      JOIN courses c ON c.id = a.course_id
      WHERE a.teacher_id = ? OR a.course_id IN (${placeholders})
      ORDER BY a.created_at DESC
    `)
    .all(teacherId, ...courseIds);

  res.json({ assignments, courses });
});

teacherRouter.post('/assignments', (req, res) => {
  const auth = req.auth!;
  const { courseId, title, description, deadline, attachmentUrl, attachmentName } =
    req.body ?? {};
  const cid = Number(courseId);
  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanDesc = typeof description === 'string' ? description.trim() : '';
  const cleanDeadline = typeof deadline === 'string' ? deadline.trim() : '';
  const cleanAttachUrl =
    typeof attachmentUrl === 'string' ? attachmentUrl.trim() : '';
  const cleanAttachName =
    typeof attachmentName === 'string' ? attachmentName.trim() : '';

  if (!cid || !assertCourseAssigned(auth.teacherId!, cid)) {
    res.status(403).json({ error: 'You can only create assignments for your assigned courses.' });
    return;
  }
  if (!cleanTitle || !cleanDeadline) {
    res.status(400).json({ error: 'Assignment title and deadline are required.' });
    return;
  }

  const pkt = getPktDateAndTime();
  const result = db
    .prepare(`
      INSERT INTO assignments (course_id, teacher_id, title, description, assigned_date, deadline, attachment_url, attachment_name)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      cid,
      auth.teacherId!,
      cleanTitle,
      cleanDesc,
      pkt.date,
      cleanDeadline,
      cleanAttachUrl,
      cleanAttachName
    );

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'teacher',
    action: 'assignment_created',
    entityType: 'assignment',
    entityId: Number(result.lastInsertRowid),
    details: { courseId: cid, title: cleanTitle },
  });

  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

teacherRouter.get('/assignments/:id/submissions', (req, res) => {
  const teacherId = req.auth!.teacherId!;
  const assignmentId = Number(req.params.id);
  const assignment = db
    .prepare('SELECT * FROM assignments WHERE id = ?')
    .get(assignmentId) as { id: number; course_id: number; teacher_id: number } | undefined;

  if (!assignment || !assertCourseAssigned(teacherId, assignment.course_id)) {
    res.status(403).json({ error: 'Access denied to this assignment.' });
    return;
  }

  const submissions = db
    .prepare(`
      SELECT sub.*, s.student_code, u.full_name as student_name, u.email as student_email
      FROM submissions sub
      JOIN students s ON s.id = sub.student_id
      JOIN users u ON u.id = s.user_id
      WHERE sub.assignment_id = ?
      ORDER BY sub.submitted_at DESC
    `)
    .all(assignmentId);

  res.json({ assignment, submissions });
});

teacherRouter.patch('/submissions/:id/review', (req, res) => {
  const auth = req.auth!;
  const submissionId = Number(req.params.id);
  const { feedback, status } = req.body ?? {};
  const cleanFeedback = typeof feedback === 'string' ? feedback.trim() : '';
  const nextStatus = status === 'Submitted' ? 'Submitted' : 'Reviewed';

  const sub = db
    .prepare(`
      SELECT sub.id, a.course_id
      FROM submissions sub
      JOIN assignments a ON a.id = sub.assignment_id
      WHERE sub.id = ?
    `)
    .get(submissionId) as { id: number; course_id: number } | undefined;

  if (!sub || !assertCourseAssigned(auth.teacherId!, sub.course_id)) {
    res.status(403).json({ error: 'You cannot review submissions outside your assigned courses.' });
    return;
  }

  db.prepare(`
    UPDATE submissions
    SET feedback = ?, status = ?, reviewed_by_user_id = ?, reviewed_at = datetime('now'), updated_at = datetime('now')
    WHERE id = ?
  `).run(cleanFeedback, nextStatus, auth.userId, submissionId);

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'teacher',
    action: 'submission_reviewed',
    entityType: 'submission',
    entityId: submissionId,
    details: { status: nextStatus },
  });

  res.json({ ok: true });
});

teacherRouter.get('/results', (req, res) => {
  const teacherId = req.auth!.teacherId!;
  const courseIds = getTeacherCourseIds(teacherId);
  if (courseIds.length === 0) {
    res.json({ courses: [], assessments: [], results: [], students: [] });
    return;
  }

  const placeholders = courseIds.map(() => '?').join(',');
  const courses = db
    .prepare(`SELECT id, title FROM courses WHERE id IN (${placeholders}) ORDER BY title ASC`)
    .all(...courseIds);

  const assessments = db
    .prepare(`
      SELECT a.*, c.title as course_title
      FROM assessments a
      JOIN courses c ON c.id = a.course_id
      WHERE a.course_id IN (${placeholders})
      ORDER BY a.assessment_date DESC, a.id DESC
    `)
    .all(...courseIds);

  const results = db
    .prepare(`
      SELECT r.*, a.title as assessment_title, a.assessment_type, c.title as course_title,
             u.full_name as student_name, s.student_code
      FROM results r
      JOIN assessments a ON a.id = r.assessment_id
      JOIN courses c ON c.id = r.course_id
      JOIN students s ON s.id = r.student_id
      JOIN users u ON u.id = s.user_id
      WHERE r.course_id IN (${placeholders})
      ORDER BY r.updated_at DESC
    `)
    .all(...courseIds);

  const students = db
    .prepare(`
      SELECT e.course_id, s.id as student_id, s.student_code, u.full_name
      FROM enrollments e
      JOIN students s ON s.id = e.student_id
      JOIN users u ON u.id = s.user_id
      WHERE e.course_id IN (${placeholders}) AND e.status != 'dropped' AND u.status = 'active'
      ORDER BY u.full_name ASC
    `)
    .all(...courseIds);

  res.json({ courses, assessments, results, students });
});

teacherRouter.post('/assessments', (req, res) => {
  const auth = req.auth!;
  const permissions = getPermissionsMap();
  if (permissions.teacher_can_edit_results !== 'true' || !auth.canEditResults) {
    res.status(403).json({
      error: 'Results and assessment editing is currently restricted by the administrator.',
    });
    return;
  }

  const { courseId, title, assessmentType, totalMarks, assessmentDate } =
    req.body ?? {};
  const cid = Number(courseId);
  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanType = typeof assessmentType === 'string' ? assessmentType.trim() : 'Assessment';
  const maxMarks = Number(totalMarks ?? 100);
  const dateStr =
    typeof assessmentDate === 'string' && assessmentDate.trim()
      ? assessmentDate.trim()
      : getPktDateAndTime().date;

  if (!cid || !assertCourseAssigned(auth.teacherId!, cid)) {
    res.status(403).json({ error: 'You can only create assessments for your assigned courses.' });
    return;
  }
  if (!cleanTitle || Number.isNaN(maxMarks) || maxMarks <= 0) {
    res.status(400).json({ error: 'Valid assessment title and total marks are required.' });
    return;
  }

  const result = db
    .prepare(`
      INSERT INTO assessments (course_id, teacher_id, title, assessment_type, total_marks, assessment_date, is_published, created_by_user_id)
      VALUES (?, ?, ?, ?, ?, ?, 0, ?)
    `)
    .run(cid, auth.teacherId!, cleanTitle, cleanType, maxMarks, dateStr, auth.userId);

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'teacher',
    action: 'assessment_created',
    entityType: 'assessment',
    entityId: Number(result.lastInsertRowid),
    details: { courseId: cid, title: cleanTitle, totalMarks: maxMarks },
  });

  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

teacherRouter.post('/results', (req, res) => {
  const auth = req.auth!;
  const permissions = getPermissionsMap();
  if (permissions.teacher_can_edit_results !== 'true' || !auth.canEditResults) {
    res.status(403).json({
      error: 'Results management is currently restricted by the administrator.',
    });
    return;
  }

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

  if (!assessment || !assertCourseAssigned(auth.teacherId!, assessment.course_id)) {
    res.status(403).json({ error: 'You can only enter marks for your assigned courses.' });
    return;
  }

  const enrolled = db
    .prepare(
      `SELECT id FROM enrollments WHERE student_id = ? AND course_id = ? AND status != 'dropped'`
    )
    .get(sid, assessment.course_id);
  if (!enrolled) {
    res.status(403).json({ error: 'Student is not enrolled in this assigned course.' });
    return;
  }

  if (Number.isNaN(obtained) || obtained < 0 || obtained > assessment.total_marks) {
    res.status(400).json({
      error: `Obtained marks must be between 0 and ${assessment.total_marks}.`,
    });
    return;
  }

  const canPublish = permissions.teacher_can_publish_results === 'true';
  const publishFlag =
    canPublish && typeof isPublished === 'boolean'
      ? isPublished
        ? 1
        : 0
      : assessment.is_published;

  const computedGrade =
    typeof grade === 'string' && grade.trim()
      ? grade.trim()
      : calculateGrade(obtained, assessment.total_marks);
  const cleanFeedback = typeof feedback === 'string' ? feedback.trim() : '';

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
    cleanFeedback,
    publishFlag,
    auth.userId,
    auth.fullName
  );

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'teacher',
    action: 'result_upserted',
    entityType: 'result',
    entityId: `${aid}:${sid}`,
    details: { assessmentId: aid, studentId: sid, obtainedMarks: obtained, grade: computedGrade },
  });

  res.json({ ok: true });
});

teacherRouter.get('/materials', (req, res) => {
  const teacherId = req.auth!.teacherId!;
  const courseIds = getTeacherCourseIds(teacherId);
  if (courseIds.length === 0) {
    res.json({ courses: [], materials: [] });
    return;
  }
  const placeholders = courseIds.map(() => '?').join(',');
  const courses = db
    .prepare(`SELECT id, title FROM courses WHERE id IN (${placeholders}) ORDER BY title ASC`)
    .all(...courseIds);

  const materials = db
    .prepare(`
      SELECT sm.*, c.title as course_title
      FROM study_materials sm
      JOIN courses c ON c.id = sm.course_id
      WHERE sm.course_id IN (${placeholders})
      ORDER BY sm.created_at DESC
    `)
    .all(...courseIds);

  res.json({ courses, materials });
});

teacherRouter.post('/materials', (req, res) => {
  const auth = req.auth!;
  const permissions = getPermissionsMap();
  if (permissions.teacher_can_manage_materials !== 'true' || !auth.canManageMaterials) {
    res.status(403).json({ error: 'Managing study materials is restricted by the administrator.' });
    return;
  }

  const { courseId, title, description, materialType, fileUrl, fileName, externalUrl } =
    req.body ?? {};
  const cid = Number(courseId);
  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanDesc = typeof description === 'string' ? description.trim() : '';
  const validTypes = ['PDF', 'Document', 'Presentation', 'Recording', 'Link'];
  const mType = validTypes.includes(materialType) ? materialType : 'Document';

  if (!cid || !assertCourseAssigned(auth.teacherId!, cid)) {
    res.status(403).json({ error: 'You can only upload materials to your assigned courses.' });
    return;
  }
  if (!cleanTitle) {
    res.status(400).json({ error: 'Material title is required.' });
    return;
  }

  const cleanFileUrl = typeof fileUrl === 'string' ? fileUrl.trim() : '';
  const cleanFileName = typeof fileName === 'string' ? fileName.trim() : '';
  let cleanExternal = '';

  if (externalUrl) {
    const validated = validateSafeHttpUrl(String(externalUrl));
    if (!validated) {
      res.status(400).json({ error: 'Please enter a valid http:// or https:// URL.' });
      return;
    }
    cleanExternal = validated;
  }

  if (!cleanFileUrl && !cleanExternal) {
    res.status(400).json({ error: 'Please upload a file or provide a resource URL.' });
    return;
  }

  const result = db
    .prepare(`
      INSERT INTO study_materials (course_id, uploaded_by_user_id, title, description, material_type, file_url, file_name, external_url, visibility)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'all_enrolled')
    `)
    .run(cid, auth.userId, cleanTitle, cleanDesc, mType, cleanFileUrl, cleanFileName, cleanExternal);

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'teacher',
    action: 'material_uploaded',
    entityType: 'study_material',
    entityId: Number(result.lastInsertRowid),
    details: { courseId: cid, title: cleanTitle, type: mType },
  });

  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

teacherRouter.delete('/materials/:id', (req, res) => {
  const auth = req.auth!;
  const materialId = Number(req.params.id);
  const mat = db
    .prepare('SELECT id, course_id FROM study_materials WHERE id = ?')
    .get(materialId) as { id: number; course_id: number } | undefined;

  if (!mat || !assertCourseAssigned(auth.teacherId!, mat.course_id)) {
    res.status(403).json({ error: 'Access denied.' });
    return;
  }

  db.prepare('DELETE FROM study_materials WHERE id = ?').run(materialId);
  res.json({ ok: true });
});

teacherRouter.get('/announcements', (req, res) => {
  const auth = req.auth!;
  const courseIds = getTeacherCourseIds(auth.teacherId!);
  const courses =
    courseIds.length > 0
      ? db
          .prepare(
            `SELECT id, title FROM courses WHERE id IN (${courseIds.map(() => '?').join(',')}) ORDER BY title ASC`
          )
          .all(...courseIds)
      : [];

  const announcements = getTeacherAnnouncements(auth.userId, auth.teacherId!);
  res.json({ courses, announcements });
});

teacherRouter.post('/announcements', (req, res) => {
  const auth = req.auth!;
  if (!auth.canPublishAnnouncements) {
    res.status(403).json({ error: 'Publishing announcements is disabled for your account.' });
    return;
  }

  const { title, content, courseId, isImportant, category } = req.body ?? {};
  const cid = Number(courseId);
  const cleanTitle = typeof title === 'string' ? title.trim() : '';
  const cleanContent = typeof content === 'string' ? content.trim() : '';

  if (!cid || !assertCourseAssigned(auth.teacherId!, cid)) {
    res.status(403).json({ error: 'Please select one of your assigned courses.' });
    return;
  }
  if (!cleanTitle || !cleanContent) {
    res.status(400).json({ error: 'Announcement title and content are required.' });
    return;
  }

  const validCats = ['teacher', 'schedule', 'assignment', 'exam'];
  const cleanCat = validCats.includes(category) ? category : 'teacher';

  const result = db
    .prepare(`
      INSERT INTO announcements (title, content, author_user_id, author_name, author_role, target_scope, target_course_id, category, is_important)
      VALUES (?, ?, ?, ?, 'teacher', 'course', ?, ?, ?)
    `)
    .run(cleanTitle, cleanContent, auth.userId, auth.fullName, cid, cleanCat, isImportant ? 1 : 0);

  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

teacherRouter.post('/announcements/:id/read', (req, res) => {
  db.prepare(`
    INSERT OR IGNORE INTO announcement_reads (announcement_id, user_id)
    VALUES (?, ?)
  `).run(Number(req.params.id), req.auth!.userId);
  res.json({ ok: true });
});

teacherRouter.get('/profile', (req, res) => {
  const auth = req.auth!;
  const teacher = db
    .prepare(`
      SELECT t.*, u.username, u.email, u.full_name, u.phone, u.avatar_url, u.status
      FROM teachers t
      JOIN users u ON u.id = t.user_id
      WHERE t.id = ?
    `)
    .get(auth.teacherId!);

  const courseIds = getTeacherCourseIds(auth.teacherId!);
  const courses =
    courseIds.length > 0
      ? db
          .prepare(
            `SELECT id, title, category FROM courses WHERE id IN (${courseIds.map(() => '?').join(',')})`
          )
          .all(...courseIds)
      : [];

  res.json({ profile: teacher, assignedCourses: courses });
});

teacherRouter.patch('/profile', (req, res) => {
  const auth = req.auth!;
  const { phone, avatarUrl, bio } = req.body ?? {};

  const current = db
    .prepare('SELECT phone, avatar_url FROM users WHERE id = ?')
    .get(auth.userId) as { phone: string; avatar_url: string };

  const currentTeacher = db
    .prepare('SELECT bio FROM teachers WHERE id = ?')
    .get(auth.teacherId!) as { bio: string };

  const cleanPhone = typeof phone === 'string' ? phone.trim() : current.phone;
  const cleanAvatar =
    typeof avatarUrl === 'string' ? avatarUrl.trim() : current.avatar_url;
  const cleanBio = typeof bio === 'string' ? bio.trim() : currentTeacher.bio;

  if (cleanAvatar && !cleanAvatar.startsWith('/api/portal/files/avatar/')) {
    res.status(400).json({ error: 'Invalid profile picture URL.' });
    return;
  }

  db.prepare(`
    UPDATE users SET phone = ?, avatar_url = ?, updated_at = datetime('now') WHERE id = ?
  `).run(cleanPhone, cleanAvatar, auth.userId);
  db.prepare('UPDATE teachers SET bio = ? WHERE id = ?').run(cleanBio, auth.teacherId!);

  res.json({ ok: true });
});
