import { Router } from 'express';
import { db, getPermissionsMap, getSettingsMap, logAudit } from '../db.ts';
import {
  getPktDateAndTime,
  requireAuth,
  requireRole,
  validateSafeHttpUrl,
} from '../security.ts';

export const studentRouter = Router();

studentRouter.use(requireAuth, requireRole('student'));

function timeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

function getStudentSchedules(studentId: number) {
  const pkt = getPktDateAndTime();
  const permissions = getPermissionsMap();
  const joinWindowMins = Math.max(
    0,
    Number(permissions.student_join_window_minutes ?? '15') || 15
  );
  const nowMinutes = timeToMinutes(pkt.time);

  const rows = db
    .prepare(`
      SELECT cs.id, cs.course_id, c.title as course_title, c.category as course_category,
             cs.teacher_id, u.full_name as teacher_name,
             cs.student_group, cs.title, cs.description,
             cs.class_date, cs.day_of_week, cs.start_time, cs.end_time,
             cs.zoom_link, cs.status
      FROM class_schedules cs
      JOIN enrollments e ON e.course_id = cs.course_id
        AND e.student_id = ?
        AND e.status != 'dropped'
        AND (cs.student_group = e.student_group OR cs.student_group = 'All')
      JOIN courses c ON c.id = cs.course_id
      JOIN teachers t ON t.id = cs.teacher_id
      JOIN users u ON u.id = t.user_id
      ORDER BY cs.class_date ASC, cs.start_time ASC
    `)
    .all(studentId) as Array<{
      id: number;
      course_id: number;
      course_title: string;
      course_category: string;
      teacher_id: number;
      teacher_name: string;
      student_group: string;
      title: string;
      description: string;
      class_date: string;
      day_of_week: string;
      start_time: string;
      end_time: string;
      zoom_link: string;
      status: string;
    }>;

  let nextMarked = false;
  return rows.map((row) => {
    const startMins = timeToMinutes(row.start_time);
    const endMins = timeToMinutes(row.end_time);
    const isUpcomingStatus = row.status === 'Upcoming';
    const isFutureOrToday =
      row.class_date > pkt.date ||
      (row.class_date === pkt.date && endMins >= nowMinutes);

    let isNextUpcoming = false;
    if (!nextMarked && isUpcomingStatus && isFutureOrToday) {
      isNextUpcoming = true;
      nextMarked = true;
    }

    const canJoin =
      isUpcomingStatus &&
      Boolean(row.zoom_link) &&
      row.class_date === pkt.date &&
      nowMinutes >= startMins - joinWindowMins &&
      nowMinutes <= endMins;

    return {
      ...row,
      isNextUpcoming,
      canJoin,
    };
  });
}

function getStudentAnnouncements(userId: number, studentId: number) {
  const pkt = getPktDateAndTime();
  const rows = db
    .prepare(`
      SELECT DISTINCT a.id, a.title, a.content, a.author_name, a.author_role,
             a.target_scope, a.target_course_id, c.title as course_title,
             a.target_group, a.target_user_ids_json, a.category, a.is_important,
             a.publish_at, a.created_at,
             CASE WHEN ar.user_id IS NOT NULL THEN 1 ELSE 0 END as is_read
      FROM announcements a
      LEFT JOIN courses c ON c.id = a.target_course_id
      LEFT JOIN announcement_reads ar ON ar.announcement_id = a.id AND ar.user_id = ?
      WHERE datetime(a.publish_at) <= datetime('now', '+5 hours')
        AND (
          a.target_scope IN ('all_students', 'all_users')
          OR (
            a.target_scope = 'course'
            AND EXISTS (
              SELECT 1 FROM enrollments e
              WHERE e.student_id = ? AND e.course_id = a.target_course_id AND e.status != 'dropped'
            )
          )
          OR (
            a.target_scope = 'student_group'
            AND EXISTS (
              SELECT 1 FROM enrollments e
              WHERE e.student_id = ? AND e.student_group = a.target_group AND e.status != 'dropped'
            )
          )
          OR a.target_scope = 'selected_users'
        )
      ORDER BY a.is_important DESC, a.publish_at DESC, a.id DESC
    `)
    .all(userId, studentId, studentId) as Array<{
      id: number;
      title: string;
      content: string;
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

  void pkt;

  return rows.filter((row) => {
    if (row.target_scope !== 'selected_users') return true;
    try {
      const ids = JSON.parse(row.target_user_ids_json) as number[];
      return Array.isArray(ids) && ids.includes(userId);
    } catch {
      return false;
    }
  });
}

studentRouter.get('/dashboard', (req, res) => {
  const auth = req.auth!;
  const studentId = auth.studentId!;
  const pkt = getPktDateAndTime();
  const permissions = getPermissionsMap();
  const settings = getSettingsMap();

  const enrolledCourses = db
    .prepare(`
      SELECT e.id as enrollment_id, e.course_id, e.student_group, e.progress_percent, e.status as enrollment_status,
             c.title, c.category, c.short_description, c.start_date, c.end_date,
             COALESCE(u.full_name, cu.full_name) as teacher_name
      FROM enrollments e
      JOIN courses c ON c.id = e.course_id
      LEFT JOIN teachers t ON t.id = e.teacher_id
      LEFT JOIN users u ON u.id = t.user_id
      LEFT JOIN teachers ct ON ct.id = c.instructor_teacher_id
      LEFT JOIN users cu ON cu.id = ct.user_id
      WHERE e.student_id = ? AND e.status != 'dropped'
      ORDER BY e.enrolled_at DESC
    `)
    .all(studentId);

  const schedules = getStudentSchedules(studentId);
  const nextClass = schedules.find((s) => s.isNextUpcoming) ?? null;

  const attendanceCounts = db
    .prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'Present' THEN 1 ELSE 0 END) as present,
        SUM(CASE WHEN status = 'Absent' THEN 1 ELSE 0 END) as absent,
        SUM(CASE WHEN status = 'Late' THEN 1 ELSE 0 END) as late
      FROM attendance
      WHERE student_id = ?
    `)
    .get(studentId) as {
      total: number;
      present: number | null;
      absent: number | null;
      late: number | null;
    };

  const totalClasses = attendanceCounts.total || 0;
  const presentCount = attendanceCounts.present || 0;
  const lateCount = attendanceCounts.late || 0;
  const absentCount = attendanceCounts.absent || 0;
  const attendancePercent =
    totalClasses > 0
      ? Math.round(((presentCount + lateCount) / totalClasses) * 100)
      : 0;

  const upcomingAssignments = db
    .prepare(`
      SELECT a.id, a.title, a.course_id, c.title as course_title, a.deadline, a.status,
             s.id as submission_id, s.status as submission_status
      FROM assignments a
      JOIN enrollments e ON e.course_id = a.course_id AND e.student_id = ? AND e.status != 'dropped'
      JOIN courses c ON c.id = a.course_id
      LEFT JOIN submissions s ON s.assignment_id = a.id AND s.student_id = ?
      WHERE a.status = 'open'
      ORDER BY a.deadline ASC
      LIMIT 5
    `)
    .all(studentId, studentId);

  const announcements = getStudentAnnouncements(auth.userId, studentId);
  const unreadCount = announcements.filter((a) => !a.is_read).length;

  res.json({
    pkt,
    permissions,
    settings,
    enrolledCourses,
    nextClass,
    attendanceOverview: {
      totalClasses,
      present: presentCount,
      absent: absentCount,
      late: lateCount,
      percentage: attendancePercent,
    },
    upcomingAssignments,
    latestAnnouncements: announcements.slice(0, 5),
    unreadAnnouncementsCount: unreadCount,
  });
});

studentRouter.get('/schedule', (req, res) => {
  const studentId = req.auth!.studentId!;
  const pkt = getPktDateAndTime();
  const permissions = getPermissionsMap();
  const schedules = getStudentSchedules(studentId);
  res.json({
    pkt,
    joinWindowMinutes: Number(permissions.student_join_window_minutes ?? '15') || 15,
    schedules,
  });
});

studentRouter.get('/courses', (req, res) => {
  const studentId = req.auth!.studentId!;
  const courses = db
    .prepare(`
      SELECT e.id as enrollment_id, e.course_id, e.student_group, e.progress_percent, e.status as enrollment_status,
             c.slug, c.title, c.category, c.short_description, c.overview, c.focus_areas_json,
             c.start_date, c.end_date, c.status as course_status,
             COALESCE(u.full_name, cu.full_name) as teacher_name,
             COALESCE(t.specialization, ct.specialization) as teacher_specialization
      FROM enrollments e
      JOIN courses c ON c.id = e.course_id
      LEFT JOIN teachers t ON t.id = e.teacher_id
      LEFT JOIN users u ON u.id = t.user_id
      LEFT JOIN teachers ct ON ct.id = c.instructor_teacher_id
      LEFT JOIN users cu ON cu.id = ct.user_id
      WHERE e.student_id = ? AND e.status != 'dropped'
      ORDER BY c.id ASC
    `)
    .all(studentId) as Array<Record<string, unknown>>;

  const materials = db
    .prepare(`
      SELECT sm.id, sm.course_id, sm.title, sm.description, sm.material_type,
             sm.file_url, sm.file_name, sm.external_url, sm.created_at
      FROM study_materials sm
      JOIN enrollments e ON e.course_id = sm.course_id AND e.student_id = ? AND e.status != 'dropped'
      WHERE sm.visibility != 'teachers_only'
      ORDER BY sm.created_at DESC
    `)
    .all(studentId);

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
    materials,
  });
});

studentRouter.get('/attendance', (req, res) => {
  const studentId = req.auth!.studentId!;
  const records = db
    .prepare(`
      SELECT a.id, a.schedule_id, a.course_id, c.title as course_title,
             a.attendance_date, a.status, a.remarks, a.marked_by_name, a.updated_at,
             cs.title as class_title, cs.start_time, cs.end_time
      FROM attendance a
      JOIN courses c ON c.id = a.course_id
      LEFT JOIN class_schedules cs ON cs.id = a.schedule_id
      WHERE a.student_id = ?
      ORDER BY a.attendance_date DESC, a.id DESC
    `)
    .all(studentId) as Array<{ status: string }>;

  const totalClasses = records.length;
  const attended = records.filter(
    (r) => r.status === 'Present' || r.status === 'Late'
  ).length;
  const present = records.filter((r) => r.status === 'Present').length;
  const late = records.filter((r) => r.status === 'Late').length;
  const absent = records.filter((r) => r.status === 'Absent').length;
  const percentage =
    totalClasses > 0 ? Math.round((attended / totalClasses) * 100) : 0;

  res.json({
    summary: {
      totalClasses,
      attended,
      present,
      late,
      absent,
      percentage,
    },
    records,
  });
});

// STRICT READ-ONLY Results: only published results visible to the student
studentRouter.get('/results', (req, res) => {
  const studentId = req.auth!.studentId!;
  const rows = db
    .prepare(`
      SELECT r.id, r.assessment_id, a.title as assessment_name, a.assessment_type,
             a.assessment_date, r.course_id, c.title as course_title,
             r.obtained_marks, r.total_marks, r.grade, r.feedback, r.updated_at
      FROM results r
      JOIN assessments a ON a.id = r.assessment_id
      JOIN courses c ON c.id = r.course_id
      WHERE r.student_id = ? AND r.is_published = 1 AND a.is_published = 1
      ORDER BY a.assessment_date DESC, r.id DESC
    `)
    .all(studentId) as Array<{
      obtained_marks: number;
      total_marks: number;
    }>;

  const totalObtained = rows.reduce((acc, r) => acc + Number(r.obtained_marks || 0), 0);
  const totalPossible = rows.reduce((acc, r) => acc + Number(r.total_marks || 0), 0);
  const overallPercent =
    totalPossible > 0 ? Math.round((totalObtained / totalPossible) * 100) : 0;

  res.json({
    summary: {
      assessmentsCount: rows.length,
      totalObtained,
      totalPossible,
      overallPercent,
    },
    results: rows,
  });
});

studentRouter.get('/assignments', (req, res) => {
  const studentId = req.auth!.studentId!;
  const permissions = getPermissionsMap();
  const assignments = db
    .prepare(`
      SELECT a.id, a.course_id, c.title as course_title, u.full_name as teacher_name,
             a.title, a.description, a.assigned_date, a.deadline,
             a.attachment_url, a.attachment_name, a.status,
             s.id as submission_id, s.submission_type, s.file_url, s.file_name,
             s.submission_link, s.notes as submission_notes,
             s.status as submission_status, s.feedback, s.reviewed_at, s.submitted_at, s.updated_at
      FROM assignments a
      JOIN enrollments e ON e.course_id = a.course_id AND e.student_id = ? AND e.status != 'dropped'
      JOIN courses c ON c.id = a.course_id
      JOIN teachers t ON t.id = a.teacher_id
      JOIN users u ON u.id = t.user_id
      LEFT JOIN submissions s ON s.assignment_id = a.id AND s.student_id = ?
      ORDER BY a.deadline ASC, a.id DESC
    `)
    .all(studentId, studentId);

  res.json({
    canResubmit: permissions.student_can_resubmit_assignments === 'true',
    allowLate: permissions.student_allow_late_submissions === 'true',
    assignments,
  });
});

studentRouter.post('/assignments/:id/submit', (req, res) => {
  const auth = req.auth!;
  const studentId = auth.studentId!;
  const assignmentId = Number(req.params.id);
  const permissions = getPermissionsMap();
  const pkt = getPktDateAndTime();

  const assignment = db
    .prepare(`
      SELECT a.* FROM assignments a
      JOIN enrollments e ON e.course_id = a.course_id AND e.student_id = ? AND e.status != 'dropped'
      WHERE a.id = ?
    `)
    .get(studentId, assignmentId) as
    | { id: number; course_id: number; title: string; deadline: string; status: string }
    | undefined;

  if (!assignment) {
    res.status(404).json({ error: 'Assignment not found for your enrolled courses.' });
    return;
  }

  if (assignment.status !== 'open') {
    res.status(403).json({ error: 'This assignment is closed for submissions.' });
    return;
  }

  const allowLate = permissions.student_allow_late_submissions === 'true';
  if (!allowLate && assignment.deadline && pkt.date > assignment.deadline.slice(0, 10)) {
    res.status(403).json({
      error: 'The submission deadline has passed and late submissions are disabled by the administrator.',
    });
    return;
  }

  const existing = db
    .prepare('SELECT id, status FROM submissions WHERE assignment_id = ? AND student_id = ?')
    .get(assignmentId, studentId) as { id: number; status: string } | undefined;

  if (existing && permissions.student_can_resubmit_assignments !== 'true') {
    res.status(403).json({
      error: 'Resubmitting assignments is currently disabled by administrator rules.',
    });
    return;
  }

  const { submissionType, fileUrl, fileName, submissionLink, notes } = req.body ?? {};
  const type = submissionType === 'link' ? 'link' : 'file';
  const cleanNotes = typeof notes === 'string' ? notes.trim() : '';

  let cleanFileUrl = '';
  let cleanFileName = '';
  let cleanLink = '';

  if (type === 'file') {
    cleanFileUrl = typeof fileUrl === 'string' ? fileUrl.trim() : '';
    cleanFileName = typeof fileName === 'string' ? fileName.trim() : '';
    if (!cleanFileUrl.startsWith('/api/portal/files/download/')) {
      res.status(400).json({ error: 'Please upload a valid submission file.' });
      return;
    }
  } else {
    const validated = validateSafeHttpUrl(String(submissionLink || ''));
    if (!validated) {
      res.status(400).json({
        error: 'Please enter a valid http:// or https:// URL for your submission link.',
      });
      return;
    }
    cleanLink = validated;
  }

  if (existing) {
    db.prepare(`
      UPDATE submissions
      SET submission_type = ?, file_url = ?, file_name = ?, submission_link = ?,
          notes = ?, status = 'Submitted', updated_at = datetime('now')
      WHERE id = ?
    `).run(type, cleanFileUrl, cleanFileName, cleanLink, cleanNotes, existing.id);
  } else {
    db.prepare(`
      INSERT INTO submissions (assignment_id, student_id, submission_type, file_url, file_name, submission_link, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(assignmentId, studentId, type, cleanFileUrl, cleanFileName, cleanLink, cleanNotes);
  }

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'student',
    action: existing ? 'assignment_resubmitted' : 'assignment_submitted',
    entityType: 'assignment',
    entityId: assignmentId,
    details: { title: assignment.title, submissionType: type },
  });

  res.json({ ok: true });
});

studentRouter.get('/materials', (req, res) => {
  const studentId = req.auth!.studentId!;
  const materials = db
    .prepare(`
      SELECT sm.id, sm.course_id, c.title as course_title, sm.title, sm.description,
             sm.material_type, sm.file_url, sm.file_name, sm.external_url,
             sm.visibility, sm.created_at, u.full_name as uploaded_by_name
      FROM study_materials sm
      JOIN enrollments e ON e.course_id = sm.course_id AND e.student_id = ? AND e.status != 'dropped'
      JOIN courses c ON c.id = sm.course_id
      LEFT JOIN users u ON u.id = sm.uploaded_by_user_id
      WHERE sm.visibility != 'teachers_only'
      ORDER BY sm.created_at DESC, sm.id DESC
    `)
    .all(studentId);

  res.json({ materials });
});

studentRouter.get('/announcements', (req, res) => {
  const auth = req.auth!;
  const announcements = getStudentAnnouncements(auth.userId, auth.studentId!);
  res.json({
    unreadCount: announcements.filter((a) => !a.is_read).length,
    announcements,
  });
});

studentRouter.post('/announcements/:id/read', (req, res) => {
  const announcementId = Number(req.params.id);
  db.prepare(`
    INSERT OR IGNORE INTO announcement_reads (announcement_id, user_id)
    VALUES (?, ?)
  `).run(announcementId, req.auth!.userId);
  res.json({ ok: true });
});

studentRouter.post('/announcements/read-all', (req, res) => {
  const auth = req.auth!;
  const announcements = getStudentAnnouncements(auth.userId, auth.studentId!);
  const stmt = db.prepare(`
    INSERT OR IGNORE INTO announcement_reads (announcement_id, user_id)
    VALUES (?, ?)
  `);
  for (const a of announcements) {
    stmt.run(a.id, auth.userId);
  }
  res.json({ ok: true });
});

studentRouter.get('/profile', (req, res) => {
  const auth = req.auth!;
  const permissions = getPermissionsMap();

  const student = db
    .prepare(`
      SELECT s.id, s.student_code, s.student_group, s.enrollment_date,
             u.username, u.email, u.full_name, u.phone, u.avatar_url, u.status
      FROM students s
      JOIN users u ON u.id = s.user_id
      WHERE s.id = ?
    `)
    .get(auth.studentId!);

  const enrollments = db
    .prepare(`
      SELECT c.title as course_title, COALESCE(u.full_name, cu.full_name) as teacher_name
      FROM enrollments e
      JOIN courses c ON c.id = e.course_id
      LEFT JOIN teachers t ON t.id = e.teacher_id
      LEFT JOIN users u ON u.id = t.user_id
      LEFT JOIN teachers ct ON ct.id = c.instructor_teacher_id
      LEFT JOIN users cu ON cu.id = ct.user_id
      WHERE e.student_id = ? AND e.status != 'dropped'
    `)
    .all(auth.studentId!);

  res.json({
    profile: student,
    enrollments,
    canEditProfile: permissions.student_can_edit_profile === 'true',
  });
});

studentRouter.patch('/profile', (req, res) => {
  const auth = req.auth!;
  const permissions = getPermissionsMap();

  if (permissions.student_can_edit_profile !== 'true') {
    res.status(403).json({
      error: 'Profile editing is currently disabled by the administrator.',
    });
    return;
  }

  const { phone, avatarUrl } = req.body ?? {};
  const cleanPhone = typeof phone === 'string' ? phone.trim() : undefined;
  const cleanAvatar =
    typeof avatarUrl === 'string' ? avatarUrl.trim() : undefined;

  if (cleanAvatar !== undefined && cleanAvatar !== '') {
    if (!cleanAvatar.startsWith('/api/portal/files/avatar/')) {
      res.status(400).json({ error: 'Invalid profile image path.' });
      return;
    }
  }

  const current = db
    .prepare('SELECT phone, avatar_url FROM users WHERE id = ?')
    .get(auth.userId) as { phone: string; avatar_url: string };

  db.prepare(`
    UPDATE users
    SET phone = ?, avatar_url = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    cleanPhone !== undefined ? cleanPhone : current.phone,
    cleanAvatar !== undefined ? cleanAvatar : current.avatar_url,
    auth.userId
  );

  logAudit({
    actorUserId: auth.userId,
    actorName: auth.fullName,
    actorRole: 'student',
    action: 'student_profile_updated',
    entityType: 'user',
    entityId: auth.userId,
  });

  res.json({ ok: true });
});
