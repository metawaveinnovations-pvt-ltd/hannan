import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'idh_portal.db');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL CHECK (role IN ('student', 'teacher', 'admin')),
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      avatar_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role TEXT NOT NULL CHECK (role IN ('student', 'teacher', 'admin')),
      remember_me INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      student_code TEXT NOT NULL UNIQUE,
      student_group TEXT NOT NULL DEFAULT 'Batch 2026-A',
      enrollment_date TEXT NOT NULL DEFAULT (date('now')),
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS teachers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      faculty_code TEXT NOT NULL UNIQUE,
      specialization TEXT NOT NULL DEFAULT '',
      additional_role TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      can_edit_attendance INTEGER NOT NULL DEFAULT 1,
      can_edit_results INTEGER NOT NULL DEFAULT 1,
      can_manage_materials INTEGER NOT NULL DEFAULT 1,
      can_publish_announcements INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      short_description TEXT NOT NULL DEFAULT '',
      overview TEXT NOT NULL DEFAULT '',
      focus_areas_json TEXT NOT NULL DEFAULT '[]',
      instructor_teacher_id INTEGER REFERENCES teachers(id) ON DELETE SET NULL,
      start_date TEXT NOT NULL DEFAULT '',
      end_date TEXT NOT NULL DEFAULT '',
      progress_percent INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'archived')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      teacher_id INTEGER REFERENCES teachers(id) ON DELETE SET NULL,
      student_group TEXT NOT NULL DEFAULT 'Batch 2026-A',
      progress_percent INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'dropped')),
      enrolled_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(student_id, course_id)
    );

    CREATE TABLE IF NOT EXISTS class_schedules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      student_group TEXT NOT NULL DEFAULT 'Batch 2026-A',
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      class_date TEXT NOT NULL,
      day_of_week TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      zoom_link TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Upcoming' CHECK (status IN ('Upcoming', 'Completed', 'Cancelled')),
      created_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      schedule_id INTEGER NOT NULL REFERENCES class_schedules(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      attendance_date TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('Present', 'Absent', 'Late')),
      remarks TEXT NOT NULL DEFAULT '',
      marked_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      marked_by_name TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(schedule_id, student_id)
    );

    CREATE TABLE IF NOT EXISTS assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      assigned_date TEXT NOT NULL,
      deadline TEXT NOT NULL,
      attachment_url TEXT NOT NULL DEFAULT '',
      attachment_name TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assignment_id INTEGER NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      submission_type TEXT NOT NULL CHECK (submission_type IN ('file', 'link')),
      file_url TEXT NOT NULL DEFAULT '',
      file_name TEXT NOT NULL DEFAULT '',
      submission_link TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Submitted' CHECK (status IN ('Submitted', 'Reviewed')),
      feedback TEXT NOT NULL DEFAULT '',
      reviewed_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      reviewed_at TEXT,
      submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(assignment_id, student_id)
    );

    CREATE TABLE IF NOT EXISTS assessments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      teacher_id INTEGER REFERENCES teachers(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      assessment_type TEXT NOT NULL DEFAULT 'Assessment',
      total_marks REAL NOT NULL DEFAULT 100,
      assessment_date TEXT NOT NULL,
      is_published INTEGER NOT NULL DEFAULT 0,
      created_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assessment_id INTEGER NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      obtained_marks REAL NOT NULL DEFAULT 0,
      total_marks REAL NOT NULL DEFAULT 100,
      grade TEXT NOT NULL DEFAULT '',
      feedback TEXT NOT NULL DEFAULT '',
      is_published INTEGER NOT NULL DEFAULT 0,
      updated_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      updated_by_name TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(assessment_id, student_id)
    );

    CREATE TABLE IF NOT EXISTS study_materials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      uploaded_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      material_type TEXT NOT NULL CHECK (material_type IN ('PDF', 'Document', 'Presentation', 'Recording', 'Link')),
      file_url TEXT NOT NULL DEFAULT '',
      file_name TEXT NOT NULL DEFAULT '',
      external_url TEXT NOT NULL DEFAULT '',
      visibility TEXT NOT NULL DEFAULT 'all_enrolled' CHECK (visibility IN ('all_enrolled', 'teachers_only', 'course_specific')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      author_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL,
      target_scope TEXT NOT NULL CHECK (target_scope IN ('all_students', 'all_teachers', 'all_users', 'course', 'student_group', 'selected_users')),
      target_course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL,
      target_group TEXT NOT NULL DEFAULT '',
      target_user_ids_json TEXT NOT NULL DEFAULT '[]',
      category TEXT NOT NULL DEFAULT 'academy' CHECK (category IN ('academy', 'teacher', 'schedule', 'assignment', 'exam')),
      is_important INTEGER NOT NULL DEFAULT 0,
      publish_at TEXT NOT NULL DEFAULT (datetime('now')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS announcement_reads (
      announcement_id INTEGER NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      read_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (announcement_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS portal_permissions (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS password_reset_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      identifier TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('student', 'teacher', 'admin')),
      matched_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'resolved')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      resolved_at TEXT,
      resolved_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL DEFAULT '',
      details_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contact_inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      interested_course TEXT NOT NULL,
      subject TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  seedInitialAcademyData();
}

function seedInitialAcademyData(): void {
  const defaultPermissions: Array<[string, string]> = [
    ['student_can_edit_profile', 'true'],
    ['student_can_resubmit_assignments', 'true'],
    ['student_allow_late_submissions', 'false'],
    ['student_join_window_minutes', '15'],
    ['teacher_can_edit_attendance', 'true'],
    ['teacher_attendance_edit_hours', '48'],
    ['teacher_can_edit_results', 'true'],
    ['teacher_can_publish_results', 'false'],
    ['teacher_can_edit_schedule', 'false'],
    ['teacher_can_manage_materials', 'true'],
  ];

  const insertPermission = db.prepare(
    'INSERT OR IGNORE INTO portal_permissions (key, value) VALUES (?, ?)'
  );
  for (const [k, v] of defaultPermissions) {
    insertPermission.run(k, v);
  }

  const defaultSettings: Array<[string, string]> = [
    ['academy_name', 'Innovative Design Hub'],
    ['academy_short_name', 'IDH'],
    ['academy_tagline', 'The Creative Designing Hub'],
    ['academic_session', '2026 Cohort'],
    ['timezone', 'Asia/Karachi'],
    ['timezone_label', 'Pakistan Standard Time (PKT, UTC+5)'],
    ['default_class_duration_minutes', '90'],
    ['notifications_enabled', 'true'],
    ['support_phone_primary', '03103816085'],
    ['support_phone_secondary', '0316 3042347'],
  ];

  const insertSetting = db.prepare(
    'INSERT OR IGNORE INTO system_settings (key, value) VALUES (?, ?)'
  );
  for (const [k, v] of defaultSettings) {
    insertSetting.run(k, v);
  }

  // Seed the 7 official IDH faculty profiles and 7 official IDH courses once
  const existingCourses = db.prepare('SELECT COUNT(*) as count FROM courses').get() as {
    count: number;
  };
  if (existingCourses.count > 0) {
    return;
  }

  const facultySeed = [
    {
      username: 'abdul.hannan',
      email: 'abdul.hannan@idh.edu.pk',
      full_name: 'Abdul Hannan Memon',
      faculty_code: 'IDH-FAC-001',
      specialization: 'Web Development with AI',
      additional_role: '',
    },
    {
      username: 'ahsan.memon',
      email: 'ahsan.memon@idh.edu.pk',
      full_name: 'Muhammad Ahsan Memon',
      faculty_code: 'IDH-FAC-002',
      specialization: 'Graphic Design',
      additional_role: '',
    },
    {
      username: 'tofeeque.unar',
      email: 'tofeeque.unar@idh.edu.pk',
      full_name: 'Tofeeque Unar',
      faculty_code: 'IDH-FAC-003',
      specialization: 'Digital Marketing',
      additional_role: '',
    },
    {
      username: 'muhammad.ahmed',
      email: 'muhammad.ahmed@idh.edu.pk',
      full_name: 'Muhammad Ahmed',
      faculty_code: 'IDH-FAC-004',
      specialization: 'Artificial Intelligence',
      additional_role: 'Administrator of IDH',
    },
    {
      username: 'ashnad.hussain',
      email: 'ashnad.hussain@idh.edu.pk',
      full_name: 'Muhammad Ashnad Hussain',
      faculty_code: 'IDH-FAC-005',
      specialization: 'English Language & Conversation Club',
      additional_role: '',
    },
    {
      username: 'aleena.fatima',
      email: 'aleena.fatima@idh.edu.pk',
      full_name: 'Syeda Aleena Fatima',
      faculty_code: 'IDH-FAC-006',
      specialization: 'Python Programming',
      additional_role: '',
    },
    {
      username: 'jannat.khizra',
      email: 'jannat.khizra@idh.edu.pk',
      full_name: 'Jannat e Khizra',
      faculty_code: 'IDH-FAC-007',
      specialization: 'Cyber Security',
      additional_role: '',
    },
  ];

  const insertUser = db.prepare(`
    INSERT INTO users (username, email, password_hash, role, status, full_name)
    VALUES (?, ?, '', 'teacher', 'active', ?)
  `);
  const insertTeacher = db.prepare(`
    INSERT INTO teachers (user_id, faculty_code, specialization, additional_role)
    VALUES (?, ?, ?, ?)
  `);

  const teacherMap = new Map<string, number>();

  for (const f of facultySeed) {
    const userRes = insertUser.run(f.username, f.email, f.full_name);
    const userId = Number(userRes.lastInsertRowid);
    const teacherRes = insertTeacher.run(
      userId,
      f.faculty_code,
      f.specialization,
      f.additional_role
    );
    teacherMap.set(f.full_name, Number(teacherRes.lastInsertRowid));
  }

  const courseSeed = [
    {
      slug: 'graphic-design',
      title: 'Graphic Design',
      category: 'Design & Media',
      short_description:
        'Master visual composition, brand identity, typography, and digital design workflows through hands-on creative briefs.',
      overview:
        'Build a strong foundation in visual communication, layout principles, color harmony, and brand-oriented creative design guided by practical exercises.',
      focus_areas: [
        'Visual hierarchy and layout systems',
        'Typography and color discipline',
        'Brand identity and digital media design',
        'Practical portfolio exercises',
      ],
      instructor: 'Muhammad Ahsan Memon',
    },
    {
      slug: 'foundation-of-ai',
      title: 'Foundation of AI',
      category: 'AI & Software',
      short_description:
        'Understand core artificial intelligence concepts, practical workflows, and modern AI applications for the digital era.',
      overview:
        'Gain structured grounding in Artificial Intelligence fundamentals, problem framing, and real-world digital productivity workflows.',
      focus_areas: [
        'Core concepts of Artificial Intelligence',
        'Practical AI tools and workflows',
        'Applied problem-solving exercises',
        'Responsible and effective AI usage',
      ],
      instructor: 'Muhammad Ahmed',
    },
    {
      slug: 'python-programming',
      title: 'Python Programming',
      category: 'AI & Software',
      short_description:
        'Develop structured problem-solving skills and clean coding fundamentals using one of the world’s most versatile languages.',
      overview:
        'Learn logical thinking, foundational programming structures, and practical Python scripting through guided coding exercises.',
      focus_areas: [
        'Programming logic and data structures',
        'Modular functions and clean syntax',
        'Hands-on problem-solving practice',
        'Applied real-world coding exercises',
      ],
      instructor: 'Syeda Aleena Fatima',
    },
    {
      slug: 'web-design-with-ai',
      title: 'Web Design with AI',
      category: 'AI & Software',
      short_description:
        'Combine modern web architecture with AI-assisted workflows to design and build responsive digital experiences.',
      overview:
        'Explore modern web development and interface design enhanced by AI-assisted workflows for building structured, responsive websites.',
      focus_areas: [
        'Modern web layout and responsive structure',
        'AI-assisted web development workflows',
        'User-centered interface composition',
        'Practical project implementation',
      ],
      instructor: 'Abdul Hannan Memon',
    },
    {
      slug: 'english-language-program',
      title: 'English Language Program',
      category: 'Growth & Communication',
      short_description:
        'Strengthen spoken fluency, professional communication, and confidence through interactive conversation practice.',
      overview:
        'Build clarity, vocabulary, and everyday fluency in English through structured language coaching and guided conversation club practice.',
      focus_areas: [
        'Spoken fluency and pronunciation clarity',
        'Interactive Conversation Club sessions',
        'Professional and academic communication',
        'Confidence in real-world dialogue',
      ],
      instructor: 'Muhammad Ashnad Hussain',
    },
    {
      slug: 'digital-marketing',
      title: 'Digital Marketing',
      category: 'Growth & Communication',
      short_description:
        'Learn audience strategy, digital campaign planning, and online brand growth tailored for modern markets.',
      overview:
        'Develop practical skills in digital audience engagement, campaign structure, and strategic brand visibility across online channels.',
      focus_areas: [
        'Digital brand positioning and messaging',
        'Campaign planning and audience strategy',
        'Content and channel execution',
        'Practical growth exercises',
      ],
      instructor: 'Tofeeque Unar',
    },
    {
      slug: 'cyber-security',
      title: 'Cyber Security',
      category: 'Security',
      short_description:
        'Explore foundational security principles, threat awareness, and digital protection practices for safer systems.',
      overview:
        'Understand core cyber security concepts, common digital risks, and defensive practices essential for safeguarding modern systems and data.',
      focus_areas: [
        'Foundational security principles',
        'Digital threat awareness and risk hygiene',
        'System and data protection concepts',
        'Practical security scenarios',
      ],
      instructor: 'Jannat e Khizra',
    },
  ];

  const insertCourse = db.prepare(`
    INSERT INTO courses (
      slug, title, category, short_description, overview,
      focus_areas_json, instructor_teacher_id, start_date, end_date, progress_percent, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, '2026-10-01', '2026-12-31', 0, 'active')
  `);

  for (const c of courseSeed) {
    const teacherId = teacherMap.get(c.instructor) ?? null;
    insertCourse.run(
      c.slug,
      c.title,
      c.category,
      c.short_description,
      c.overview,
      JSON.stringify(c.focus_areas),
      teacherId
    );
  }
}

export function getPermissionsMap(): Record<string, string> {
  const rows = db
    .prepare('SELECT key, value FROM portal_permissions')
    .all() as Array<{ key: string; value: string }>;
  const map: Record<string, string> = {};
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
}

export function getSettingsMap(): Record<string, string> {
  const rows = db
    .prepare('SELECT key, value FROM system_settings')
    .all() as Array<{ key: string; value: string }>;
  const map: Record<string, string> = {};
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
}

export function logAudit(params: {
  actorUserId: number | null;
  actorName: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string | number;
  details?: Record<string, unknown>;
}): void {
  db.prepare(`
    INSERT INTO audit_logs (actor_user_id, actor_name, actor_role, action, entity_type, entity_id, details_json)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    params.actorUserId,
    params.actorName,
    params.actorRole,
    params.action,
    params.entityType,
    String(params.entityId ?? ''),
    JSON.stringify(params.details ?? {})
  );
}
