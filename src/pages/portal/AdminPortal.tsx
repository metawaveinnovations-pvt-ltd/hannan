import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Download,
  Edit3,
  Eye,
  FileText,
  FolderOpen,
  GraduationCap,
  KeyRound,
  LayoutDashboard,
  Lock,
  Plus,
  Search,
  Settings,
  Shield,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  PortalLayout,
  type PortalNavItem,
} from '../../components/portal/PortalLayout';
import { TimetableView, formatTime12h } from '../../components/portal/TimetableView';
import { usePortalAuth } from '../../context/PortalAuthContext';
import type {
  AnnouncementItem,
  PktClock,
  ScheduleItem,
  StudyMaterialItem,
} from '../../types/portal';

interface AdminDashboardData {
  pkt: PktClock;
  stats: {
    totalStudents: number;
    activeStudents: number;
    totalTeachers: number;
    activeTeachers: number;
    totalCourses: number;
    activeCourses: number;
    upcomingClasses: number;
    todaysClassesCount: number;
    pendingResetRequests: number;
    totalSubmissions: number;
    publishedResultsCount: number;
    announcementsCount: number;
  };
  todaysClasses: ScheduleItem[];
  recentAuditLogs: Array<{
    id: number;
    actor_name: string;
    actor_role: string;
    action: string;
    entity_type: string;
    created_at: string;
  }>;
}

interface AdminStudent {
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
  status: 'active' | 'inactive';
  total_classes: number;
  attended_classes: number;
  submissions_count: number;
  enrollments: Array<{
    id: number;
    course_id: number;
    course_title: string;
    teacher_id: number | null;
    teacher_name: string | null;
    student_group: string;
    progress_percent: number;
    status: string;
  }>;
}

interface AdminTeacher {
  id: number;
  user_id: number;
  faculty_code: string;
  specialization: string;
  additional_role: string;
  bio: string;
  username: string;
  email: string;
  full_name: string;
  phone: string;
  status: 'active' | 'inactive';
  has_password: number;
  can_edit_attendance: number;
  can_edit_results: number;
  can_manage_materials: number;
  can_publish_announcements: number;
  assigned_courses_count: number;
  classes_count: number;
  assigned_courses: Array<{ id: number; title: string }>;
}

interface AdminCourse {
  id: number;
  slug: string;
  title: string;
  category: string;
  short_description: string;
  overview: string;
  focus_areas: string[];
  instructor_teacher_id: number | null;
  instructor_name: string | null;
  start_date: string;
  end_date: string;
  progress_percent: number;
  status: 'active' | 'inactive' | 'archived';
  enrolled_count: number;
  schedules_count: number;
  materials_count: number;
}

export function AdminPortal() {
  const {
    user,
    token,
    apiFetch,
    uploadPortalFile,
    downloadProtectedFile,
    refreshMe,
  } = usePortalAuth();

  const [activeTab, setActiveTab] = useState('overview');
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Core data states
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [students, setStudents] = useState<AdminStudent[]>([]);
  const [studentCoursesRef, setStudentCoursesRef] = useState<
    Array<{ id: number; title: string; instructor_teacher_id: number | null }>
  >([]);
  const [teachers, setTeachers] = useState<AdminTeacher[]>([]);
  const [courses, setCourses] = useState<AdminCourse[]>([]);
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [scheduleGroups, setScheduleGroups] = useState<string[]>([
    'Batch 2026-A',
    'Batch 2026-B',
    'All',
  ]);
  const [schedulePkt, setSchedulePkt] = useState<PktClock | undefined>(undefined);

  // Attendance
  const [attendanceData, setAttendanceData] = useState<{
    summary: { total: number; present: number; late: number; absent: number };
    records: Array<{
      id: number;
      attendance_date: string;
      course_title: string;
      class_title: string;
      student_code: string;
      student_name: string;
      teacher_name: string;
      status: 'Present' | 'Absent' | 'Late';
      remarks: string;
    }>;
    schedules: ScheduleItem[];
  }>({ summary: { total: 0, present: 0, late: 0, absent: 0 }, records: [], schedules: [] });
  const [attFilterCourse, setAttFilterCourse] = useState('');
  const [attFilterDate, setAttFilterDate] = useState('');
  const [attMarkScheduleId, setAttMarkScheduleId] = useState('');
  const [attRoster, setAttRoster] = useState<
    Array<{
      studentId: number;
      studentCode: string;
      fullName: string;
      status: 'Present' | 'Absent' | 'Late';
      remarks: string;
    }>
  >([]);

  // Results
  const [resultsPayload, setResultsPayload] = useState<{
    assessments: Array<{
      id: number;
      course_id: number;
      course_title: string;
      title: string;
      assessment_type: string;
      total_marks: number;
      assessment_date: string;
      is_published: number;
      results_count: number;
    }>;
    results: Array<{
      id: number;
      assessment_id: number;
      assessment_title: string;
      course_title: string;
      student_name: string;
      student_code: string;
      obtained_marks: number;
      total_marks: number;
      grade: string;
      feedback: string;
      is_published: number;
    }>;
    enrollments: Array<{
      course_id: number;
      student_id: number;
      student_code: string;
      full_name: string;
    }>;
  }>({ assessments: [], results: [], enrollments: [] });

  // Assignments
  const [assignmentsData, setAssignmentsData] = useState<{
    assignments: Array<{
      id: number;
      course_title: string;
      teacher_name: string;
      title: string;
      deadline: string;
      status: 'open' | 'closed';
      submission_count: number;
      reviewed_count: number;
    }>;
    recentSubmissions: Array<{
      id: number;
      assignment_title: string;
      course_title: string;
      student_name: string;
      student_code: string;
      submission_type: string;
      file_url: string;
      file_name: string;
      submission_link: string;
      status: string;
      submitted_at: string;
    }>;
  }>({ assignments: [], recentSubmissions: [] });

  // Announcements & Materials
  const [announcementsData, setAnnouncementsData] = useState<{
    announcements: AnnouncementItem[];
    users: Array<{ id: number; full_name: string; role: string; email: string }>;
    groups: string[];
  }>({ announcements: [], users: [], groups: ['Batch 2026-A', 'Batch 2026-B'] });
  const [materialsList, setMaterialsList] = useState<StudyMaterialItem[]>([]);

  // Permissions, Settings, Resets, Audit, Reports
  const [permState, setPermState] = useState<Record<string, string>>({});
  const [sysSettings, setSysSettings] = useState<Record<string, string>>({});
  const [resetQueue, setResetQueue] = useState<
    Array<{
      id: number;
      identifier: string;
      role: string;
      matched_user_id: number | null;
      matched_full_name: string | null;
      status: string;
      created_at: string;
    }>
  >([]);
  const [auditLogs, setAuditLogs] = useState<
    Array<{
      id: number;
      actor_name: string;
      actor_role: string;
      action: string;
      entity_type: string;
      entity_id: string;
      details_json: string;
      created_at: string;
    }>
  >([]);
  const [reportsData, setReportsData] = useState<{
    courseAnalytics: Array<{
      id: number;
      title: string;
      enrolled_count: number;
      total_classes: number;
      attended_records: number;
      total_attendance_records: number;
      avg_result_percent: number | null;
    }>;
    teacherActivity: Array<{
      id: number;
      faculty_code: string;
      full_name: string;
      specialization: string;
      courses_count: number;
      scheduled_classes: number;
      assignments_created: number;
    }>;
    assignmentCompletion: Array<{
      id: number;
      title: string;
      course_title: string;
      deadline: string;
      expected_students: number;
      submitted_count: number;
      reviewed_count: number;
    }>;
  }>({ courseAnalytics: [], teacherActivity: [], assignmentCompletion: [] });

  // Search filters
  const [studentSearch, setStudentSearch] = useState('');
  const [teacherSearch, setTeacherSearch] = useState('');

  // Form states — Student
  const [stuModalOpen, setStuModalOpen] = useState(false);
  const [stuForm, setStuForm] = useState({
    fullName: '',
    username: '',
    email: '',
    password: '',
    phone: '',
    studentCode: '',
    studentGroup: 'Batch 2026-A',
    courseIds: [] as number[],
  });
  const [editingStudent, setEditingStudent] = useState<AdminStudent | null>(null);
  const [enrollTargetStudent, setEnrollTargetStudent] =
    useState<AdminStudent | null>(null);
  const [enrollCourseId, setEnrollCourseId] = useState('');
  const [enrollGroup, setEnrollGroup] = useState('Batch 2026-A');
  const [detailStudent, setDetailStudent] = useState<{
    student: AdminStudent;
    enrollments: Array<Record<string, unknown>>;
    attendance: Array<Record<string, unknown>>;
    results: Array<Record<string, unknown>>;
  } | null>(null);

  // Password Reset Modal (Student / Teacher / Queue)
  const [pwResetModal, setPwResetModal] = useState<{
    title: string;
    endpoint: string;
    extraBody?: Record<string, unknown>;
  } | null>(null);
  const [pwResetValue, setPwResetValue] = useState('');

  // Form states — Teacher
  const [teacherModalOpen, setTeacherModalOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<AdminTeacher | null>(null);
  const [tForm, setTForm] = useState({
    fullName: '',
    username: '',
    email: '',
    password: '',
    phone: '',
    facultyCode: '',
    specialization: '',
    additionalRole: '',
    canEditAttendance: true,
    canEditResults: true,
    canManageMaterials: true,
    canPublishAnnouncements: true,
    courseIds: [] as number[],
  });

  // Form states — Course
  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<AdminCourse | null>(null);
  const [cForm, setCForm] = useState({
    title: '',
    category: 'AI & Software',
    shortDescription: '',
    overview: '',
    focusAreasText: '',
    instructorTeacherId: '',
    startDate: '2026-10-01',
    endDate: '2026-12-31',
    progressPercent: '0',
    status: 'active',
  });

  // Form states — Schedule
  const [schedModalOpen, setSchedModalOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<ScheduleItem | null>(null);
  const [schedForm, setSchedForm] = useState({
    courseId: '',
    teacherId: '',
    studentGroup: 'Batch 2026-A',
    title: '',
    description: '',
    classDate: '',
    startTime: '19:00',
    endTime: '20:30',
    zoomLink: '',
    status: 'Upcoming',
  });

  // Form states — Assessments & Results
  const [assessForm, setAssessForm] = useState({
    courseId: '',
    title: '',
    assessmentType: 'Midterm Exam',
    totalMarks: '100',
    assessmentDate: '',
    isPublished: false,
  });
  const [resultForm, setResultForm] = useState({
    assessmentId: '',
    studentId: '',
    obtainedMarks: '',
    grade: '',
    feedback: '',
    isPublished: false,
  });

  // Form states — Announcements
  const [annForm, setAnnForm] = useState({
    title: '',
    content: '',
    targetScope: 'all_students',
    targetCourseId: '',
    targetGroup: 'Batch 2026-A',
    targetUserIds: [] as number[],
    category: 'academy',
    isImportant: false,
    publishAt: '',
  });

  // Form states — Materials
  const [matForm, setMatForm] = useState({
    courseId: '',
    title: '',
    description: '',
    materialType: 'PDF',
    externalUrl: '',
    visibility: 'all_enrolled',
  });
  const [matFile, setMatFile] = useState<File | null>(null);

  // Admin password change
  const [adminCurrentPw, setAdminCurrentPw] = useState('');
  const [adminNewPw, setAdminNewPw] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const attParams = new URLSearchParams();
      if (attFilterCourse) attParams.set('courseId', attFilterCourse);
      if (attFilterDate) attParams.set('date', attFilterDate);

      const [
        dash,
        stu,
        tch,
        crs,
        sch,
        att,
        resP,
        asn,
        ann,
        mats,
        perms,
        sett,
        resets,
        audits,
        reps,
      ] = await Promise.all([
        apiFetch<AdminDashboardData>('/api/portal/admin/dashboard'),
        apiFetch<{
          students: AdminStudent[];
          courses: Array<{
            id: number;
            title: string;
            instructor_teacher_id: number | null;
          }>;
        }>('/api/portal/admin/students'),
        apiFetch<{ teachers: AdminTeacher[] }>('/api/portal/admin/teachers'),
        apiFetch<{ courses: AdminCourse[] }>('/api/portal/admin/courses'),
        apiFetch<{
          pkt: PktClock;
          schedules: ScheduleItem[];
          groups: string[];
        }>('/api/portal/admin/schedules'),
        apiFetch<typeof attendanceData>(
          `/api/portal/admin/attendance?${attParams.toString()}`
        ),
        apiFetch<typeof resultsPayload>('/api/portal/admin/results'),
        apiFetch<typeof assignmentsData>('/api/portal/admin/assignments'),
        apiFetch<typeof announcementsData>('/api/portal/admin/announcements'),
        apiFetch<{ materials: StudyMaterialItem[] }>(
          '/api/portal/admin/materials'
        ),
        apiFetch<{ permissions: Record<string, string> }>(
          '/api/portal/admin/permissions'
        ),
        apiFetch<{ settings: Record<string, string> }>(
          '/api/portal/admin/settings'
        ),
        apiFetch<{ requests: typeof resetQueue }>(
          '/api/portal/admin/password-resets'
        ),
        apiFetch<{ logs: typeof auditLogs }>('/api/portal/admin/audit-logs'),
        apiFetch<typeof reportsData>('/api/portal/admin/reports'),
      ]);

      setDashboard(dash);
      setStudents(stu.students);
      setStudentCoursesRef(stu.courses);
      setTeachers(tch.teachers);
      setCourses(crs.courses);
      setSchedules(sch.schedules);
      setScheduleGroups(sch.groups);
      setSchedulePkt(sch.pkt);
      setAttendanceData(att);
      setResultsPayload(resP);
      setAssignmentsData(asn);
      setAnnouncementsData(ann);
      setMaterialsList(mats.materials);
      setPermState(perms.permissions);
      setSysSettings(sett.settings);
      setResetQueue(resets.requests);
      setAuditLogs(audits.logs);
      setReportsData(reps);

      const firstCourse = crs.courses[0] ? String(crs.courses[0].id) : '';
      const firstTeacher = tch.teachers[0] ? String(tch.teachers[0].id) : '';
      setEnrollCourseId((p) => p || firstCourse);
      setSchedForm((p) => ({
        ...p,
        courseId: p.courseId || firstCourse,
        teacherId: p.teacherId || firstTeacher,
        classDate: p.classDate || sch.pkt.date,
      }));
      setAssessForm((p) => ({
        ...p,
        courseId: p.courseId || firstCourse,
        assessmentDate: p.assessmentDate || sch.pkt.date,
      }));
      setMatForm((p) => ({ ...p, courseId: p.courseId || firstCourse }));
      setAnnForm((p) => ({ ...p, targetCourseId: p.targetCourseId || firstCourse }));
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to load admin portal.',
      });
    }
  }, [apiFetch, attFilterCourse, attFilterDate]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const navItems: PortalNavItem[] = useMemo(
    () => [
      { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'students', label: 'Student Management', icon: GraduationCap },
      { id: 'teachers', label: 'Teacher Management', icon: Users },
      { id: 'courses', label: 'Course Management', icon: BookOpen },
      { id: 'schedule', label: 'Class Schedules', icon: Calendar },
      { id: 'attendance', label: 'Attendance', icon: ClipboardCheck },
      { id: 'results', label: 'Results & Exams', icon: Award },
      { id: 'assignments', label: 'Assignments Monitor', icon: FileText },
      { id: 'announcements', label: 'Announcements', icon: Bell },
      { id: 'materials', label: 'Study Materials', icon: FolderOpen },
      { id: 'permissions', label: 'Permissions', icon: Shield },
      { id: 'reports', label: 'Reports & Export', icon: BarChart3 },
      {
        id: 'settings',
        label: 'Settings & Resets',
        icon: Settings,
        badge: dashboard?.stats.pendingResetRequests || 0,
      },
    ],
    [dashboard?.stats.pendingResetRequests]
  );

  const filteredStudents = useMemo(() => {
    if (!studentSearch.trim()) return students;
    const q = studentSearch.toLowerCase();
    return students.filter(
      (s) =>
        s.full_name.toLowerCase().includes(q) ||
        s.student_code.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.student_group.toLowerCase().includes(q)
    );
  }, [students, studentSearch]);

  const filteredTeachers = useMemo(() => {
    if (!teacherSearch.trim()) return teachers;
    const q = teacherSearch.toLowerCase();
    return teachers.filter(
      (t) =>
        t.full_name.toLowerCase().includes(q) ||
        t.faculty_code.toLowerCase().includes(q) ||
        t.specialization.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q)
    );
  }, [teachers, teacherSearch]);

  // CSV Download using Bearer Auth
  async function handleExportCsv(type: string) {
    if (!token) return;
    try {
      const res = await fetch(`/api/portal/admin/export/${type}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Export failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `idh-${type}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Export failed.',
      });
    }
  }

  // Student handlers
  async function handleSaveStudent(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    try {
      if (editingStudent) {
        await apiFetch(`/api/portal/admin/students/${editingStudent.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            fullName: stuForm.fullName,
            username: stuForm.username,
            email: stuForm.email,
            phone: stuForm.phone,
            studentGroup: stuForm.studentGroup,
          }),
        });
        setBanner({ type: 'ok', text: 'Student details updated.' });
      } else {
        const res = await apiFetch<{ studentCode: string }>(
          '/api/portal/admin/students',
          {
            method: 'POST',
            body: JSON.stringify(stuForm),
          }
        );
        setBanner({
          type: 'ok',
          text: `Student created (${res.studentCode}).`,
        });
      }
      setStuModalOpen(false);
      setEditingStudent(null);
      await loadAll();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save student.',
      });
    }
  }

  async function handleEnrollStudent(e: FormEvent) {
    e.preventDefault();
    if (!enrollTargetStudent) return;
    try {
      await apiFetch(
        `/api/portal/admin/students/${enrollTargetStudent.id}/enrollments`,
        {
          method: 'POST',
          body: JSON.stringify({
            courseId: Number(enrollCourseId),
            studentGroup: enrollGroup,
            status: 'active',
          }),
        }
      );
      setBanner({ type: 'ok', text: 'Course enrollment saved.' });
      setEnrollTargetStudent(null);
      await loadAll();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Enrollment failed.',
      });
    }
  }

  // Teacher handlers
  async function handleSaveTeacher(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    try {
      if (editingTeacher) {
        await apiFetch(`/api/portal/admin/teachers/${editingTeacher.id}`, {
          method: 'PATCH',
          body: JSON.stringify(tForm),
        });
        setBanner({ type: 'ok', text: 'Teacher profile & permissions updated.' });
      } else {
        await apiFetch('/api/portal/admin/teachers', {
          method: 'POST',
          body: JSON.stringify(tForm),
        });
        setBanner({ type: 'ok', text: 'Teacher account created.' });
      }
      setTeacherModalOpen(false);
      setEditingTeacher(null);
      await loadAll();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save teacher.',
      });
    }
  }

  // Course handlers
  async function handleSaveCourse(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    try {
      const payload = {
        title: cForm.title,
        category: cForm.category,
        shortDescription: cForm.shortDescription,
        overview: cForm.overview,
        focusAreas: cForm.focusAreasText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        instructorTeacherId: cForm.instructorTeacherId
          ? Number(cForm.instructorTeacherId)
          : null,
        startDate: cForm.startDate,
        endDate: cForm.endDate,
        progressPercent: Number(cForm.progressPercent || 0),
        status: cForm.status,
      };
      if (editingCourse) {
        await apiFetch(`/api/portal/admin/courses/${editingCourse.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setBanner({ type: 'ok', text: 'Course updated.' });
      } else {
        await apiFetch('/api/portal/admin/courses', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setBanner({ type: 'ok', text: 'New course added.' });
      }
      setCourseModalOpen(false);
      setEditingCourse(null);
      await loadAll();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save course.',
      });
    }
  }

  // Schedule handlers
  async function handleSaveSchedule(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    try {
      const payload = {
        ...schedForm,
        courseId: Number(schedForm.courseId),
        teacherId: Number(schedForm.teacherId),
      };
      if (editingSchedule) {
        await apiFetch(`/api/portal/admin/schedules/${editingSchedule.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setBanner({ type: 'ok', text: 'Class schedule updated.' });
      } else {
        await apiFetch('/api/portal/admin/schedules', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setBanner({ type: 'ok', text: 'Class schedule published (no conflicts).' });
      }
      setSchedModalOpen(false);
      setEditingSchedule(null);
      await loadAll();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save schedule.',
      });
    }
  }

  // Password reset modal submit
  async function handlePwResetSubmit(e: FormEvent) {
    e.preventDefault();
    if (!pwResetModal) return;
    try {
      await apiFetch(pwResetModal.endpoint, {
        method: 'POST',
        body: JSON.stringify({
          ...(pwResetModal.extraBody || {}),
          newPassword: pwResetValue,
        }),
      });
      setPwResetModal(null);
      setPwResetValue('');
      setBanner({ type: 'ok', text: 'Password updated successfully.' });
      await loadAll();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Password update failed.',
      });
    }
  }

  const selectedResAssessObj = useMemo(
    () =>
      resultsPayload.assessments.find(
        (a) => String(a.id) === resultForm.assessmentId
      ) ?? null,
    [resultsPayload.assessments, resultForm.assessmentId]
  );

  const eligibleResStudents = useMemo(() => {
    if (!selectedResAssessObj) return [];
    return resultsPayload.enrollments.filter(
      (e) => e.course_id === selectedResAssessObj.course_id
    );
  }, [resultsPayload.enrollments, selectedResAssessObj]);

  return (
    <PortalLayout
      portalTitle="Admin Portal"
      portalSubtitle="Academy Control Center"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      unreadCount={dashboard?.stats.pendingResetRequests || 0}
      onOpenAnnouncements={() => setActiveTab('announcements')}
    >
      {banner && (
        <div
          className={`mb-5 rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium flex items-center justify-between gap-3 ${
            banner.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-xs font-bold underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 1. OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-[#080808] text-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="inline-block rounded-md bg-[#414340]/40 border border-[#B8B8B5]/40 px-2.5 py-0.5 text-[11px] font-bold text-[#B8B8B5] uppercase tracking-wider">
                IDH Executive Control · PKT (UTC+5)
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-bold mt-2">
                Welcome, {user?.fullName}
              </h2>
              <p className="text-xs sm:text-sm text-[#B8B8B5] mt-1">
                Central administration over students, faculty, courses, conflict-free
                class scheduling, attendance, exams, and system permissions.
              </p>
            </div>
            {dashboard && dashboard.stats.pendingResetRequests > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="rounded-xl bg-[#080808] text-white px-4 py-3 text-xs font-bold text-left hover:opacity-90 shrink-0"
              >
                {dashboard.stats.pendingResetRequests} Pending Password Reset(s) →
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-4">
              <p className="text-xs text-[#414340] font-medium">Students</p>
              <p className="font-display text-2xl font-bold text-[#080808] tabular-nums mt-1">
                {dashboard?.stats.activeStudents ?? 0}{' '}
                <span className="text-xs font-normal text-[#414340]">
                  / {dashboard?.stats.totalStudents ?? 0}
                </span>
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-4">
              <p className="text-xs text-[#414340] font-medium">Faculty Members</p>
              <p className="font-display text-2xl font-bold text-[#080808] tabular-nums mt-1">
                {dashboard?.stats.activeTeachers ?? 0}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-4">
              <p className="text-xs text-[#414340] font-medium">Active Courses</p>
              <p className="font-display text-2xl font-bold text-[#414340] tabular-nums mt-1">
                {dashboard?.stats.activeCourses ?? 0}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-4">
              <p className="text-xs text-[#414340] font-medium">Upcoming Classes</p>
              <p className="font-display text-2xl font-bold text-[#414340] tabular-nums mt-1">
                {dashboard?.stats.upcomingClasses ?? 0}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#080808]">
                  Upcoming Scheduled Classes
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('schedule')}
                  className="text-xs font-semibold text-[#414340] hover:underline"
                >
                  Manage Timetable →
                </button>
              </div>
              {dashboard?.todaysClasses.length ? (
                <div className="space-y-2">
                  {dashboard.todaysClasses.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-lg bg-[#F5F5F3] border border-[#B8B8B5]/60 p-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#080808]">
                          {c.course_title} — {c.title}
                        </p>
                        <p className="text-[#414340] tabular-nums">
                          {c.class_date} · {formatTime12h(c.start_time)} –{' '}
                          {formatTime12h(c.end_time)} PKT · {c.teacher_name}
                        </p>
                      </div>
                      <span className="rounded bg-white border border-[#B8B8B5]/60 px-2 py-0.5 font-semibold text-[#414340]">
                        {c.student_group}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#414340] py-6 text-center">
                  No upcoming classes scheduled yet.
                </p>
              )}
            </div>

            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#080808]">
                  Recent Activity & Audit Trail
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="text-xs font-semibold text-[#414340] hover:underline"
                >
                  Full Logs →
                </button>
              </div>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {dashboard?.recentAuditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-lg bg-[#F5F5F3] border border-[#B8B8B5]/60 px-3 py-2 text-xs flex items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-bold text-[#080808]">
                        {log.actor_name}
                      </span>{' '}
                      <span className="text-[#414340]">({log.actor_role})</span> ·{' '}
                      <span className="font-semibold text-[#414340]">
                        {log.action.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#414340] tabular-nums shrink-0">
                      {log.created_at}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. STUDENT MANAGEMENT */}
      {activeTab === 'students' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-[#B8B8B5] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Search students by name, ID, email, or batch..."
                className="w-full rounded-lg border border-[#B8B8B5]/60 bg-white pl-9 pr-3 py-2 text-xs sm:text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingStudent(null);
                setStuForm({
                  fullName: '',
                  username: '',
                  email: '',
                  password: '',
                  phone: '',
                  studentCode: '',
                  studentGroup: 'Batch 2026-A',
                  courseIds: [],
                });
                setStuModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#080808] px-4 py-2 text-xs font-semibold text-white hover:bg-[#414340]"
            >
              <UserPlus className="h-4 w-4" />
              <span>Add New Student</span>
            </button>
          </div>

          <div className="rounded-xl bg-white border border-[#B8B8B5]/60 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#080808] text-white">
                  <th className="px-4 py-3">Student ID</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Batch</th>
                  <th className="px-4 py-3">Enrolled Courses</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#414340]">
                      No students created yet. Click &ldquo;Add New Student&rdquo; to
                      enroll students.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s) => (
                    <tr key={s.id} className="hover:bg-[#F5F5F3]">
                      <td className="px-4 py-3 font-bold text-[#080808] tabular-nums whitespace-nowrap">
                        {s.student_code}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#080808]">
                          {s.full_name}
                        </p>
                        <p className="text-xs text-[#414340]">
                          @{s.username} · {s.email}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium">
                        {s.student_group}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {s.enrollments.length === 0 ? (
                            <span className="text-xs text-[#414340]">
                              Unenrolled
                            </span>
                          ) : (
                            s.enrollments.map((enr) => (
                              <span
                                key={enr.id}
                                className="inline-flex items-center gap-1 rounded bg-[#F5F5F3] px-2 py-0.5 text-[11px] font-semibold text-[#414340]"
                              >
                                {enr.course_title}
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await apiFetch(
                                      `/api/portal/admin/enrollments/${enr.id}`,
                                      { method: 'DELETE' }
                                    );
                                    await loadAll();
                                  }}
                                  className="text-red-500 hover:text-red-700 ml-0.5"
                                  title="Unenroll"
                                >
                                  ×
                                </button>
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/portal/admin/students/${s.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({
                                status:
                                  s.status === 'active' ? 'inactive' : 'active',
                              }),
                            });
                            await loadAll();
                          }}
                          className={`rounded px-2 py-0.5 text-xs font-semibold ${
                            s.status === 'active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {s.status}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                        <button
                          type="button"
                          onClick={async () => {
                            const det = await apiFetch<typeof detailStudent>(
                              `/api/portal/admin/students/${s.id}/details`
                            );
                            setDetailStudent(det);
                          }}
                          className="rounded border border-[#B8B8B5] px-2 py-1 text-xs font-semibold text-[#080808] hover:bg-white"
                          title="Inspect Details"
                        >
                          <Eye className="h-3.5 w-3.5 inline" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEnrollTargetStudent(s);
                            setEnrollGroup(s.student_group);
                          }}
                          className="rounded border border-[#B8B8B5] px-2 py-1 text-xs font-semibold text-[#414340] hover:bg-white"
                        >
                          + Course
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingStudent(s);
                            setStuForm({
                              fullName: s.full_name,
                              username: s.username,
                              email: s.email,
                              password: '',
                              phone: s.phone,
                              studentCode: s.student_code,
                              studentGroup: s.student_group,
                              courseIds: [],
                            });
                            setStuModalOpen(true);
                          }}
                          className="rounded border border-[#B8B8B5] px-2 py-1 text-xs font-semibold text-[#080808] hover:bg-white"
                          title="Edit"
                        >
                          <Edit3 className="h-3.5 w-3.5 inline" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPwResetModal({
                              title: `Reset Password: ${s.full_name}`,
                              endpoint: `/api/portal/admin/students/${s.id}/reset-password`,
                            });
                            setPwResetValue('');
                          }}
                          className="rounded border border-[#B8B8B5] px-2 py-1 text-xs font-semibold text-[#080808] hover:bg-white"
                          title="Reset Password"
                        >
                          <KeyRound className="h-3.5 w-3.5 inline" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/portal/admin/students/${s.id}`, {
                              method: 'DELETE',
                            });
                            setBanner({ type: 'ok', text: 'Student deleted.' });
                            await loadAll();
                          }}
                          className="rounded border border-red-200 px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. TEACHER MANAGEMENT */}
      {activeTab === 'teachers' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-[#B8B8B5] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={teacherSearch}
                onChange={(e) => setTeacherSearch(e.target.value)}
                placeholder="Search faculty by name, code, specialization..."
                className="w-full rounded-lg border border-[#B8B8B5]/60 bg-white pl-9 pr-3 py-2 text-xs sm:text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingTeacher(null);
                setTForm({
                  fullName: '',
                  username: '',
                  email: '',
                  password: '',
                  phone: '',
                  facultyCode: '',
                  specialization: '',
                  additionalRole: '',
                  canEditAttendance: true,
                  canEditResults: true,
                  canManageMaterials: true,
                  canPublishAnnouncements: true,
                  courseIds: [],
                });
                setTeacherModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#080808] px-4 py-2 text-xs font-semibold text-white hover:bg-[#414340]"
            >
              <Plus className="h-4 w-4" />
              <span>Add Faculty Member</span>
            </button>
          </div>

          <div className="rounded-xl bg-white border border-[#B8B8B5]/60 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#080808] text-white">
                  <th className="px-4 py-3">Faculty Code</th>
                  <th className="px-4 py-3">Instructor</th>
                  <th className="px-4 py-3">Specialization & Courses</th>
                  <th className="px-4 py-3">Credentials</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredTeachers.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F5F5F3]">
                    <td className="px-4 py-3 font-bold text-[#080808] tabular-nums whitespace-nowrap">
                      {t.faculty_code}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#080808]">
                        {t.full_name}
                      </p>
                      <p className="text-xs text-[#414340]">
                        @{t.username} · {t.email}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#080808]">
                        {t.specialization}
                      </p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {t.assigned_courses.map((c) => (
                          <span
                            key={c.id}
                            className="rounded bg-[#F5F5F3] px-2 py-0.5 text-[11px] font-semibold text-[#414340]"
                          >
                            {c.title}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {t.has_password ? (
                        <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                          Password Set
                        </span>
                      ) : (
                        <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                          Needs Password
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/portal/admin/teachers/${t.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({
                              status:
                                t.status === 'active' ? 'inactive' : 'active',
                            }),
                          });
                          await loadAll();
                        }}
                        className={`rounded px-2 py-0.5 text-xs font-semibold ${
                          t.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {t.status}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                      <button
                        type="button"
                        onClick={() => {
                          setPwResetModal({
                            title: `Set / Reset Password: ${t.full_name}`,
                            endpoint: `/api/portal/admin/teachers/${t.id}/reset-password`,
                          });
                          setPwResetValue('');
                        }}
                        className="rounded border border-[#B8B8B5] px-2.5 py-1 text-xs font-semibold text-[#414340] hover:bg-white"
                      >
                        {t.has_password ? 'Reset PW' : 'Activate PW'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTeacher(t);
                          setTForm({
                            fullName: t.full_name,
                            username: t.username,
                            email: t.email,
                            password: '',
                            phone: t.phone,
                            facultyCode: t.faculty_code,
                            specialization: t.specialization,
                            additionalRole: t.additional_role,
                            canEditAttendance: Boolean(t.can_edit_attendance),
                            canEditResults: Boolean(t.can_edit_results),
                            canManageMaterials: Boolean(t.can_manage_materials),
                            canPublishAnnouncements: Boolean(
                              t.can_publish_announcements
                            ),
                            courseIds: t.assigned_courses.map((c) => c.id),
                          });
                          setTeacherModalOpen(true);
                        }}
                        className="rounded border border-[#B8B8B5] px-2 py-1 text-xs font-semibold text-[#080808]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/portal/admin/teachers/${t.id}`, {
                            method: 'DELETE',
                          });
                          setBanner({ type: 'ok', text: 'Teacher removed.' });
                          await loadAll();
                        }}
                        className="rounded border border-red-200 px-2 py-1 text-xs font-semibold text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. COURSE MANAGEMENT */}
      {activeTab === 'courses' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setEditingCourse(null);
                setCForm({
                  title: '',
                  category: 'AI & Software',
                  shortDescription: '',
                  overview: '',
                  focusAreasText: '',
                  instructorTeacherId: teachers[0] ? String(teachers[0].id) : '',
                  startDate: '2026-10-01',
                  endDate: '2026-12-31',
                  progressPercent: '0',
                  status: 'active',
                });
                setCourseModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#080808] px-4 py-2 text-xs font-semibold text-white hover:bg-[#414340]"
            >
              <Plus className="h-4 w-4" />
              <span>Create Course</span>
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {courses.map((c) => (
              <div
                key={c.id}
                className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-[#F5F5F3] px-2 py-0.5 text-[11px] font-bold text-[#414340]">
                      {c.category}
                    </span>
                    <span className="rounded bg-[#F5F5F3] px-2 py-0.5 text-[11px] font-semibold uppercase text-[#080808]">
                      {c.status}
                    </span>
                  </div>
                  <h4 className="font-display text-base font-bold text-[#080808]">
                    {c.title}
                  </h4>
                  <p className="text-xs text-[#414340] line-clamp-2">
                    {c.short_description}
                  </p>
                  <div className="text-xs text-[#414340] pt-1 space-y-0.5">
                    <p>
                      <strong>Instructor:</strong> {c.instructor_name || 'Unassigned'}
                    </p>
                    <p className="tabular-nums">
                      <strong>Enrolled:</strong> {c.enrolled_count} ·{' '}
                      <strong>Classes:</strong> {c.schedules_count}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                  <span className="text-xs font-semibold text-[#414340] tabular-nums">
                    Progress: {c.progress_percent}%
                  </span>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCourse(c);
                        setCForm({
                          title: c.title,
                          category: c.category,
                          shortDescription: c.short_description,
                          overview: c.overview,
                          focusAreasText: c.focus_areas.join('\n'),
                          instructorTeacherId: c.instructor_teacher_id
                            ? String(c.instructor_teacher_id)
                            : '',
                          startDate: c.start_date,
                          endDate: c.end_date,
                          progressPercent: String(c.progress_percent),
                          status: c.status,
                        });
                        setCourseModalOpen(true);
                      }}
                      className="rounded border border-[#B8B8B5] px-2.5 py-1 text-xs font-semibold text-[#080808]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(`/api/portal/admin/courses/${c.id}`, {
                          method: 'DELETE',
                        });
                        await loadAll();
                      }}
                      className="rounded border border-red-200 px-2 py-1 text-xs font-semibold text-red-600"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. CLASS SCHEDULE MANAGEMENT */}
      {activeTab === 'schedule' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-[#414340]">
              Automatic overlap detection prevents double-booking a teacher or
              student batch at the same PKT time.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditingSchedule(null);
                setSchedModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#080808] px-4 py-2 text-xs font-semibold text-white hover:bg-[#414340] shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Schedule New Class</span>
            </button>
          </div>

          <TimetableView
            schedules={schedules}
            pkt={schedulePkt}
            role="admin"
            emptyMessage="No classes scheduled across the academy yet."
          />

          {schedules.length > 0 && (
            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 overflow-x-auto">
              <div className="px-4 py-3 border-b border-[#B8B8B5]/60 font-display text-sm font-bold text-[#080808]">
                Manage Scheduled Sessions
              </div>
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="bg-[#F5F5F3] border-b border-[#B8B8B5]/60 text-[#080808]">
                    <th className="px-4 py-2.5">Date & Time (PKT)</th>
                    <th className="px-4 py-2.5">Course & Topic</th>
                    <th className="px-4 py-2.5">Teacher & Group</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {schedules.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-2.5 tabular-nums whitespace-nowrap">
                        {s.class_date} · {formatTime12h(s.start_time)} –{' '}
                        {formatTime12h(s.end_time)}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="font-semibold text-[#080808]">
                          {s.course_title}
                        </span>{' '}
                        — {s.title}
                      </td>
                      <td className="px-4 py-2.5">
                        {s.teacher_name} · {s.student_group}
                      </td>
                      <td className="px-4 py-2.5">{s.status}</td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap space-x-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSchedule(s);
                            setSchedForm({
                              courseId: String(s.course_id),
                              teacherId: String(s.teacher_id),
                              studentGroup: s.student_group,
                              title: s.title,
                              description: s.description,
                              classDate: s.class_date,
                              startTime: s.start_time,
                              endTime: s.end_time,
                              zoomLink: s.zoom_link,
                              status: s.status,
                            });
                            setSchedModalOpen(true);
                          }}
                          className="rounded border border-[#B8B8B5] px-2.5 py-1 text-xs font-semibold text-[#080808]"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiFetch(`/api/portal/admin/schedules/${s.id}`, {
                              method: 'DELETE',
                            });
                            await loadAll();
                          }}
                          className="rounded border border-red-200 px-2 py-1 text-xs font-semibold text-red-600"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 6. ATTENDANCE MANAGEMENT */}
      {activeTab === 'attendance' && (
        <div className="space-y-6">
          <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="font-display text-base font-bold text-[#080808]">
                Mark or Correct Session Attendance (Admin Override)
              </h3>
              <select
                value={attMarkScheduleId}
                onChange={async (e) => {
                  const sid = e.target.value;
                  setAttMarkScheduleId(sid);
                  if (!sid) {
                    setAttRoster([]);
                    return;
                  }
                  const data = await apiFetch<{
                    roster: Array<{
                      student_id: number;
                      student_code: string;
                      full_name: string;
                      attendance_status: 'Present' | 'Absent' | 'Late' | null;
                      remarks: string | null;
                    }>;
                  }>(`/api/portal/admin/attendance?scheduleId=${sid}`);
                  setAttRoster(
                    data.roster.map((r) => ({
                      studentId: r.student_id,
                      studentCode: r.student_code,
                      fullName: r.full_name,
                      status: r.attendance_status || 'Present',
                      remarks: r.remarks || '',
                    }))
                  );
                }}
                className="rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-xs sm:text-sm min-w-[260px]"
              >
                <option value="">-- Select Schedule Session --</option>
                {attendanceData.schedules.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.class_date} · {s.course_title} — {s.title}
                  </option>
                ))}
              </select>
            </div>
            {attRoster.length > 0 && (
              <div className="space-y-3">
                <div className="overflow-x-auto border border-[#B8B8B5]/60 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-[#080808] text-white">
                        <th className="px-4 py-2">Student</th>
                        <th className="px-4 py-2">Status</th>
                        <th className="px-4 py-2">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {attRoster.map((entry, idx) => (
                        <tr key={entry.studentId}>
                          <td className="px-4 py-2 font-medium">
                            {entry.fullName} ({entry.studentCode})
                          </td>
                          <td className="px-4 py-2">
                            <select
                              value={entry.status}
                              onChange={(e) => {
                                const val = e.target.value as
                                  | 'Present'
                                  | 'Absent'
                                  | 'Late';
                                setAttRoster((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, status: val } : x
                                  )
                                );
                              }}
                              className="rounded border border-[#B8B8B5] px-2 py-1 text-xs"
                            >
                              <option value="Present">Present</option>
                              <option value="Late">Late</option>
                              <option value="Absent">Absent</option>
                            </select>
                          </td>
                          <td className="px-4 py-2">
                            <input
                              type="text"
                              value={entry.remarks}
                              onChange={(e) => {
                                const val = e.target.value;
                                setAttRoster((prev) =>
                                  prev.map((x, i) =>
                                    i === idx ? { ...x, remarks: val } : x
                                  )
                                );
                              }}
                              className="w-full rounded border border-[#B8B8B5]/60 px-2 py-1 text-xs"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch('/api/portal/admin/attendance/mark', {
                      method: 'POST',
                      body: JSON.stringify({
                        scheduleId: Number(attMarkScheduleId),
                        records: attRoster,
                      }),
                    });
                    setBanner({ type: 'ok', text: 'Attendance updated by Admin.' });
                    await loadAll();
                  }}
                  className="rounded-lg bg-[#080808] px-4 py-2 text-xs font-semibold text-white hover:bg-[#414340]"
                >
                  Save Attendance
                </button>
              </div>
            )}
          </div>

          <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <select
                value={attFilterCourse}
                onChange={(e) => setAttFilterCourse(e.target.value)}
                className="rounded-lg border border-[#B8B8B5]/60 bg-[#F5F5F3] px-3 py-1.5 text-xs"
              >
                <option value="">All Courses</option>
                {courses.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.title}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={attFilterDate}
                onChange={(e) => setAttFilterDate(e.target.value)}
                className="rounded-lg border border-[#B8B8B5]/60 bg-[#F5F5F3] px-3 py-1.5 text-xs"
              />
            </div>
            <div className="text-xs font-semibold text-[#080808] tabular-nums">
              Present: {attendanceData.summary.present} · Late:{' '}
              {attendanceData.summary.late} · Absent:{' '}
              {attendanceData.summary.absent}
            </div>
          </div>

          <div className="rounded-xl bg-white border border-[#B8B8B5]/60 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#080808] text-white">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {attendanceData.records.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2.5 tabular-nums">{r.attendance_date}</td>
                    <td className="px-4 py-2.5">{r.course_title}</td>
                    <td className="px-4 py-2.5">
                      {r.student_name} ({r.student_code})
                    </td>
                    <td className="px-4 py-2.5">
                      <select
                        value={r.status}
                        onChange={async (e) => {
                          await apiFetch(`/api/portal/admin/attendance/${r.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({
                              status: e.target.value,
                              remarks: r.remarks,
                            }),
                          });
                          await loadAll();
                        }}
                        className="rounded border border-[#B8B8B5] px-2 py-1 text-xs font-semibold"
                      >
                        <option value="Present">Present</option>
                        <option value="Late">Late</option>
                        <option value="Absent">Absent</option>
                      </select>
                    </td>
                    <td className="px-4 py-2.5 text-[#414340]">
                      {r.remarks || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 7. RESULTS & EXAMS */}
      {activeTab === 'results' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiFetch('/api/portal/admin/assessments', {
                  method: 'POST',
                  body: JSON.stringify({
                    ...assessForm,
                    courseId: Number(assessForm.courseId),
                    totalMarks: Number(assessForm.totalMarks),
                  }),
                });
                setAssessForm((p) => ({ ...p, title: '' }));
                setBanner({ type: 'ok', text: 'Assessment created.' });
                await loadAll();
              }}
              className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-3"
            >
              <h3 className="font-display text-base font-bold text-[#080808]">
                Create Assessment / Exam
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <select
                  required
                  value={assessForm.courseId}
                  onChange={(e) =>
                    setAssessForm((p) => ({ ...p, courseId: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-xs sm:text-sm"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.title}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  placeholder="Type (e.g. Midterm)"
                  value={assessForm.assessmentType}
                  onChange={(e) =>
                    setAssessForm((p) => ({ ...p, assessmentType: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-xs sm:text-sm"
                />
              </div>
              <input
                type="text"
                required
                placeholder="Assessment Title"
                value={assessForm.title}
                onChange={(e) =>
                  setAssessForm((p) => ({ ...p, title: e.target.value }))
                }
                className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  required
                  min={1}
                  placeholder="Total Marks"
                  value={assessForm.totalMarks}
                  onChange={(e) =>
                    setAssessForm((p) => ({ ...p, totalMarks: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
                />
                <input
                  type="date"
                  value={assessForm.assessmentDate}
                  onChange={(e) =>
                    setAssessForm((p) => ({ ...p, assessmentDate: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={assessForm.isPublished}
                  onChange={(e) =>
                    setAssessForm((p) => ({ ...p, isPublished: e.target.checked }))
                  }
                />
                <span>Publish immediately when marks are entered</span>
              </label>
              <div>
                <button
                  type="submit"
                  className="rounded-lg bg-[#080808] px-4 py-2 text-xs font-semibold text-white hover:bg-[#414340]"
                >
                  Create Assessment
                </button>
              </div>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiFetch('/api/portal/admin/results', {
                  method: 'POST',
                  body: JSON.stringify({
                    assessmentId: Number(resultForm.assessmentId),
                    studentId: Number(resultForm.studentId),
                    obtainedMarks: Number(resultForm.obtainedMarks),
                    grade: resultForm.grade,
                    feedback: resultForm.feedback,
                    isPublished: resultForm.isPublished,
                  }),
                });
                setResultForm((p) => ({
                  ...p,
                  obtainedMarks: '',
                  grade: '',
                  feedback: '',
                }));
                setBanner({ type: 'ok', text: 'Student result saved.' });
                await loadAll();
              }}
              className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-3"
            >
              <h3 className="font-display text-base font-bold text-[#080808]">
                Enter / Update Student Result
              </h3>
              <select
                required
                value={resultForm.assessmentId}
                onChange={(e) =>
                  setResultForm((p) => ({
                    ...p,
                    assessmentId: e.target.value,
                    studentId: '',
                  }))
                }
                className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-xs sm:text-sm"
              >
                <option value="">-- Select Assessment --</option>
                {resultsPayload.assessments.map((a) => (
                  <option key={a.id} value={String(a.id)}>
                    {a.course_title}: {a.title} (/{a.total_marks})
                  </option>
                ))}
              </select>
              <select
                required
                value={resultForm.studentId}
                onChange={(e) =>
                  setResultForm((p) => ({ ...p, studentId: e.target.value }))
                }
                className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-xs sm:text-sm"
              >
                <option value="">-- Select Enrolled Student --</option>
                {eligibleResStudents.map((s) => (
                  <option key={s.student_id} value={String(s.student_id)}>
                    {s.full_name} ({s.student_code})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  step="0.5"
                  min={0}
                  max={selectedResAssessObj?.total_marks ?? 1000}
                  required
                  placeholder="Obtained Marks"
                  value={resultForm.obtainedMarks}
                  onChange={(e) =>
                    setResultForm((p) => ({ ...p, obtainedMarks: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  placeholder="Grade (auto if blank)"
                  value={resultForm.grade}
                  onChange={(e) =>
                    setResultForm((p) => ({ ...p, grade: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
                />
              </div>
              <input
                type="text"
                placeholder="Remarks / Feedback"
                value={resultForm.feedback}
                onChange={(e) =>
                  setResultForm((p) => ({ ...p, feedback: e.target.value }))
                }
                className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
              />
              <label className="inline-flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={resultForm.isPublished}
                  onChange={(e) =>
                    setResultForm((p) => ({ ...p, isPublished: e.target.checked }))
                  }
                />
                <span>Visible to Student (Published)</span>
              </label>
              <div>
                <button
                  type="submit"
                  className="rounded-lg bg-[#080808] px-4 py-2 text-xs font-semibold text-white hover:bg-[#414340]"
                >
                  Save Result
                </button>
              </div>
            </form>
          </div>

          <div className="rounded-xl bg-white border border-[#B8B8B5]/60 overflow-x-auto">
            <div className="px-4 py-3 border-b border-[#B8B8B5]/60 font-display text-sm font-bold text-[#080808]">
              Assessments & Publish Control
            </div>
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#080808] text-white">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Assessment</th>
                  <th className="px-4 py-3">Total Marks</th>
                  <th className="px-4 py-3">Entries</th>
                  <th className="px-4 py-3 text-right">Publish / Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {resultsPayload.assessments.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-2.5 tabular-nums">{a.assessment_date}</td>
                    <td className="px-4 py-2.5 font-medium">{a.course_title}</td>
                    <td className="px-4 py-2.5 font-semibold text-[#080808]">
                      {a.title} ({a.assessment_type})
                    </td>
                    <td className="px-4 py-2.5 tabular-nums">{a.total_marks}</td>
                    <td className="px-4 py-2.5 tabular-nums">{a.results_count}</td>
                    <td className="px-4 py-2.5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(
                            `/api/portal/admin/assessments/${a.id}/publish`,
                            {
                              method: 'POST',
                              body: JSON.stringify({
                                isPublished: !Boolean(a.is_published),
                              }),
                            }
                          );
                          setBanner({
                            type: 'ok',
                            text: a.is_published
                              ? 'Results unpublished.'
                              : 'Results published to Student Portal.',
                          });
                          await loadAll();
                        }}
                        className={`rounded px-2.5 py-1 text-xs font-semibold ${
                          a.is_published
                            ? 'bg-emerald-600 text-white'
                            : 'bg-[#080808] text-white'
                        }`}
                      >
                        {a.is_published ? 'Published (Click to Hide)' : 'Publish Results'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/portal/admin/assessments/${a.id}`, {
                            method: 'DELETE',
                          });
                          await loadAll();
                        }}
                        className="rounded border border-red-200 px-2 py-1 text-xs text-red-600"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 8. ASSIGNMENTS MONITOR */}
      {activeTab === 'assignments' && (
        <div className="space-y-6">
          <div className="rounded-xl bg-white border border-[#B8B8B5]/60 overflow-x-auto">
            <div className="px-4 py-3 border-b border-[#B8B8B5]/60 font-display text-sm font-bold text-[#080808]">
              Academy Assignments
            </div>
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#080808] text-white">
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Assignment</th>
                  <th className="px-4 py-3">Faculty</th>
                  <th className="px-4 py-3">Deadline</th>
                  <th className="px-4 py-3">Submissions</th>
                  <th className="px-4 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {assignmentsData.assignments.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-2.5 font-medium">{a.course_title}</td>
                    <td className="px-4 py-2.5 font-semibold text-[#080808]">
                      {a.title}
                    </td>
                    <td className="px-4 py-2.5">{a.teacher_name}</td>
                    <td className="px-4 py-2.5 tabular-nums">{a.deadline}</td>
                    <td className="px-4 py-2.5 tabular-nums">
                      {a.submission_count} ({a.reviewed_count} reviewed)
                    </td>
                    <td className="px-4 py-2.5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiFetch(`/api/portal/admin/assignments/${a.id}`, {
                            method: 'PATCH',
                            body: JSON.stringify({
                              status: a.status === 'open' ? 'closed' : 'open',
                            }),
                          });
                          await loadAll();
                        }}
                        className={`rounded px-2.5 py-1 text-xs font-semibold ${
                          a.status === 'open'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-[#B8B8B5]/40 text-[#080808]'
                        }`}
                      >
                        {a.status}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 9. ANNOUNCEMENTS */}
      {activeTab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch('/api/portal/admin/announcements', {
                method: 'POST',
                body: JSON.stringify({
                  ...annForm,
                  targetCourseId: annForm.targetCourseId
                    ? Number(annForm.targetCourseId)
                    : null,
                }),
              });
              setAnnForm((p) => ({ ...p, title: '', content: '' }));
              setBanner({ type: 'ok', text: 'Announcement published.' });
              await loadAll();
            }}
            className="lg:col-span-5 rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-3 h-fit"
          >
            <h3 className="font-display text-base font-bold text-[#080808]">
              Publish Academy Announcement
            </h3>
            <input
              type="text"
              required
              placeholder="Announcement Title"
              value={annForm.title}
              onChange={(e) =>
                setAnnForm((p) => ({ ...p, title: e.target.value }))
              }
              className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
            />
            <textarea
              rows={4}
              required
              placeholder="Announcement Message..."
              value={annForm.content}
              onChange={(e) =>
                setAnnForm((p) => ({ ...p, content: e.target.value }))
              }
              className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Target Audience
                </label>
                <select
                  value={annForm.targetScope}
                  onChange={(e) =>
                    setAnnForm((p) => ({ ...p, targetScope: e.target.value }))
                  }
                  className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-2.5 py-2 text-xs"
                >
                  <option value="all_students">All Students</option>
                  <option value="all_teachers">All Teachers</option>
                  <option value="all_users">All Portal Users</option>
                  <option value="course">Specific Course</option>
                  <option value="student_group">Student Batch / Group</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Category</label>
                <select
                  value={annForm.category}
                  onChange={(e) =>
                    setAnnForm((p) => ({ ...p, category: e.target.value }))
                  }
                  className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-2.5 py-2 text-xs"
                >
                  <option value="academy">Academy</option>
                  <option value="schedule">Schedule</option>
                  <option value="exam">Exam</option>
                  <option value="assignment">Assignment</option>
                </select>
              </div>
            </div>
            {annForm.targetScope === 'course' && (
              <select
                value={annForm.targetCourseId}
                onChange={(e) =>
                  setAnnForm((p) => ({ ...p, targetCourseId: e.target.value }))
                }
                className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-xs"
              >
                {courses.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.title}
                  </option>
                ))}
              </select>
            )}
            {annForm.targetScope === 'student_group' && (
              <select
                value={annForm.targetGroup}
                onChange={(e) =>
                  setAnnForm((p) => ({ ...p, targetGroup: e.target.value }))
                }
                className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-xs"
              >
                {announcementsData.groups.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            )}
            <label className="inline-flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={annForm.isImportant}
                onChange={(e) =>
                  setAnnForm((p) => ({ ...p, isImportant: e.target.checked }))
                }
              />
              <span>Pin as Important Announcement</span>
            </label>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#080808] py-2.5 text-xs font-semibold text-white hover:bg-[#414340]"
            >
              Publish Announcement
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {announcementsData.announcements.map((a) => (
              <div
                key={a.id}
                className="rounded-xl bg-white border border-[#B8B8B5]/60 p-4 flex items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
                    <span className="rounded bg-[#F5F5F3] px-2 py-0.5 text-[#414340] uppercase">
                      {a.target_scope}
                    </span>
                    {Boolean(a.is_important) && (
                      <span className="rounded bg-[#080808] px-2 py-0.5 text-white uppercase">
                        Important
                      </span>
                    )}
                    <span className="text-[#414340] font-normal">
                      Reads: {a.reads_count ?? 0}
                    </span>
                  </div>
                  <h4 className="font-display text-sm font-bold text-[#080808]">
                    {a.title}
                  </h4>
                  <p className="text-xs text-[#414340]">{a.content}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await apiFetch(`/api/portal/admin/announcements/${a.id}`, {
                      method: 'DELETE',
                    });
                    await loadAll();
                  }}
                  className="text-red-600 hover:text-red-800 p-1 shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 10. STUDY MATERIALS */}
      {activeTab === 'materials' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              let fileUrl = '';
              let fileName = '';
              if (matFile) {
                const up = await uploadPortalFile(matFile, 'file');
                fileUrl = up.url;
                fileName = up.fileName;
              }
              await apiFetch('/api/portal/admin/materials', {
                method: 'POST',
                body: JSON.stringify({
                  ...matForm,
                  courseId: Number(matForm.courseId),
                  fileUrl,
                  fileName,
                }),
              });
              setMatForm((p) => ({
                ...p,
                title: '',
                description: '',
                externalUrl: '',
              }));
              setMatFile(null);
              setBanner({ type: 'ok', text: 'Material published.' });
              await loadAll();
            }}
            className="lg:col-span-4 rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-3 h-fit"
          >
            <h3 className="font-display text-base font-bold text-[#080808]">
              Add Academy Material
            </h3>
            <select
              required
              value={matForm.courseId}
              onChange={(e) =>
                setMatForm((p) => ({ ...p, courseId: e.target.value }))
              }
              className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-xs sm:text-sm"
            >
              {courses.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Title"
              value={matForm.title}
              onChange={(e) =>
                setMatForm((p) => ({ ...p, title: e.target.value }))
              }
              className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
            />
            <select
              value={matForm.visibility}
              onChange={(e) =>
                setMatForm((p) => ({ ...p, visibility: e.target.value }))
              }
              className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-xs sm:text-sm"
            >
              <option value="all_enrolled">Visible to Enrolled Students</option>
              <option value="teachers_only">Teachers Only</option>
              <option value="course_specific">Course Specific</option>
            </select>
            <input
              type="file"
              onChange={(e) => setMatFile(e.target.files?.[0] ?? null)}
              className="w-full text-xs"
            />
            <input
              type="url"
              placeholder="Or External Link https://..."
              value={matForm.externalUrl}
              onChange={(e) =>
                setMatForm((p) => ({ ...p, externalUrl: e.target.value }))
              }
              className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-[#080808] py-2.5 text-xs font-semibold text-white hover:bg-[#414340]"
            >
              Upload Material
            </button>
          </form>

          <div className="lg:col-span-8 space-y-3">
            {materialsList.map((m) => (
              <div
                key={m.id}
                className="rounded-xl bg-white border border-[#B8B8B5]/60 p-4 flex items-center justify-between gap-3"
              >
                <div>
                  <span className="rounded bg-[#F5F5F3] px-2 py-0.5 text-[11px] font-bold text-[#414340]">
                    {m.course_title} · {m.visibility}
                  </span>
                  <h4 className="font-display text-sm font-bold text-[#080808] mt-1">
                    {m.title}
                  </h4>
                </div>
                <div className="flex items-center gap-2">
                  {m.file_url && (
                    <button
                      type="button"
                      onClick={() =>
                        void downloadProtectedFile(
                          m.file_url,
                          m.file_name || m.title
                        )
                      }
                      className="text-xs font-semibold text-[#414340]"
                    >
                      Download
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await apiFetch(`/api/portal/admin/materials/${m.id}`, {
                        method: 'DELETE',
                      });
                      await loadAll();
                    }}
                    className="text-red-600 p-1"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 11. PERMISSIONS & ROLE CONTROLS */}
      {activeTab === 'permissions' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiFetch('/api/portal/admin/permissions', {
              method: 'PUT',
              body: JSON.stringify({ permissions: permState }),
            });
            await refreshMe();
            setBanner({ type: 'ok', text: 'Portal permission rules updated.' });
          }}
          className="rounded-xl bg-white border border-[#B8B8B5]/60 p-6 space-y-6 max-w-3xl"
        >
          <div>
            <h3 className="font-display text-lg font-bold text-[#080808]">
              Role Access & Academic Policy Controls
            </h3>
            <p className="text-xs text-[#414340] mt-0.5">
              Enforced strictly on the backend across Student and Teacher APIs.
            </p>
          </div>

          <div className="space-y-3">
            {[
              ['student_can_edit_profile', 'Allow students to edit phone & profile photo'],
              ['student_can_resubmit_assignments', 'Allow students to resubmit assignments before deadline'],
              ['student_allow_late_submissions', 'Allow late assignment submissions past deadline'],
              ['teacher_can_edit_attendance', 'Allow teachers to mark & edit class attendance'],
              ['teacher_can_edit_results', 'Allow teachers to enter & update student marks'],
              ['teacher_can_publish_results', 'Allow teachers to publish results directly to students'],
              ['teacher_can_manage_materials', 'Allow teachers to upload & delete course materials'],
            ].map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between gap-4 rounded-lg bg-[#F5F5F3] border border-[#B8B8B5]/60 px-4 py-3 text-xs sm:text-sm font-medium text-[#080808]"
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={permState[key] === 'true'}
                  onChange={(e) =>
                    setPermState((p) => ({
                      ...p,
                      [key]: e.target.checked ? 'true' : 'false',
                    }))
                  }
                  className="h-4 w-4 accent-[#414340]"
                />
              </label>
            ))}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-[#080808] mb-1">
                  Student Zoom Join Window (minutes before start)
                </label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={permState.student_join_window_minutes || '15'}
                  onChange={(e) =>
                    setPermState((p) => ({
                      ...p,
                      student_join_window_minutes: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#080808] mb-1">
                  Teacher Attendance Edit Window (hours, 0 = unlimited)
                </label>
                <input
                  type="number"
                  min={0}
                  max={720}
                  value={permState.teacher_attendance_edit_hours || '48'}
                  onChange={(e) =>
                    setPermState((p) => ({
                      ...p,
                      teacher_attendance_edit_hours: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="rounded-lg bg-[#080808] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#414340]"
          >
            Save Permission Rules
          </button>
        </form>
      )}

      {/* 12. REPORTS & CSV EXPORT */}
      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-[#080808]">
              Download Sanitized CSV Reports
            </h3>
            <div className="flex flex-wrap gap-2.5">
              {[
                ['students', 'Students Roster'],
                ['attendance', 'Attendance Records'],
                ['results', 'Exam & Quiz Results'],
                ['schedules', 'Class Timetables'],
                ['assignments', 'Assignment Completion'],
                ['teacher_activity', 'Faculty Activity'],
              ].map(([type, label]) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => void handleExportCsv(type)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#080808] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#414340]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{label} (.csv)</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-white border border-[#B8B8B5]/60 overflow-x-auto">
            <div className="px-4 py-3 border-b border-[#B8B8B5]/60 font-display text-sm font-bold text-[#080808]">
              Course Attendance & Academic Performance Summary
            </div>
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#080808] text-white">
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Enrolled</th>
                  <th className="px-4 py-3">Scheduled Classes</th>
                  <th className="px-4 py-3">Attendance %</th>
                  <th className="px-4 py-3">Avg Result %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {reportsData.courseAnalytics.map((c) => {
                  const attPct =
                    c.total_attendance_records > 0
                      ? Math.round(
                          (c.attended_records / c.total_attendance_records) * 100
                        )
                      : 0;
                  return (
                    <tr key={c.id}>
                      <td className="px-4 py-2.5 font-semibold text-[#080808]">
                        {c.title}
                      </td>
                      <td className="px-4 py-2.5 tabular-nums">{c.enrolled_count}</td>
                      <td className="px-4 py-2.5 tabular-nums">{c.total_classes}</td>
                      <td className="px-4 py-2.5 tabular-nums font-semibold text-[#414340]">
                        {attPct}%
                      </td>
                      <td className="px-4 py-2.5 tabular-nums">
                        {c.avg_result_percent !== null
                          ? `${Math.round(c.avg_result_percent)}%`
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 13. SETTINGS, RESET QUEUE & AUDIT LOGS */}
      {activeTab === 'settings' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiFetch('/api/portal/admin/settings', {
                  method: 'PUT',
                  body: JSON.stringify({ settings: sysSettings }),
                });
                await refreshMe();
                setBanner({ type: 'ok', text: 'System settings saved.' });
              }}
              className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-3"
            >
              <h3 className="font-display text-base font-bold text-[#080808]">
                Academy Configuration
              </h3>
              {[
                ['academy_name', 'Academy Name'],
                ['academic_session', 'Academic Cohort / Session'],
                ['timezone_label', 'Timezone Label'],
                ['default_class_duration_minutes', 'Default Class Duration (minutes)'],
                ['support_phone_primary', 'Primary Support Phone'],
                ['support_phone_secondary', 'Secondary Support Phone'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="block text-xs font-semibold text-[#080808] mb-1">
                    {label}
                  </label>
                  <input
                    type="text"
                    value={sysSettings[key] || ''}
                    onChange={(e) =>
                      setSysSettings((p) => ({ ...p, [key]: e.target.value }))
                    }
                    className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
                  />
                </div>
              ))}
              <button
                type="submit"
                className="rounded-lg bg-[#080808] px-4 py-2 text-xs font-semibold text-white hover:bg-[#414340]"
              >
                Save System Settings
              </button>
            </form>

            <div className="space-y-6">
              <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-3">
                <h3 className="font-display text-base font-bold text-[#080808]">
                  Password Reset Requests Queue
                </h3>
                {resetQueue.length === 0 ? (
                  <p className="text-xs text-[#414340]">No reset requests logged.</p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {resetQueue.map((reqItem) => (
                      <div
                        key={reqItem.id}
                        className="rounded-lg border border-[#B8B8B5]/60 bg-[#F5F5F3] p-3 flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#080808]">
                            {reqItem.identifier}{' '}
                            <span className="uppercase text-[#414340]">
                              ({reqItem.role})
                            </span>
                          </p>
                          <p className="text-[#414340]">
                            Matched:{' '}
                            {reqItem.matched_full_name || 'No exact user match'} ·{' '}
                            {reqItem.created_at}
                          </p>
                        </div>
                        {reqItem.status === 'pending' ? (
                          <button
                            type="button"
                            onClick={() => {
                              setPwResetModal({
                                title: `Resolve Reset: ${reqItem.identifier}`,
                                endpoint: `/api/portal/admin/password-resets/${reqItem.id}/resolve`,
                              });
                              setPwResetValue('');
                            }}
                            className="rounded bg-[#414340] px-2.5 py-1 text-xs font-semibold text-white shrink-0"
                          >
                            Resolve & Set PW
                          </button>
                        ) : (
                          <span className="text-emerald-700 font-semibold">
                            Resolved
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await apiFetch('/api/portal/auth/change-password', {
                    method: 'POST',
                    body: JSON.stringify({
                      currentPassword: adminCurrentPw,
                      newPassword: adminNewPw,
                    }),
                  });
                  setAdminCurrentPw('');
                  setAdminNewPw('');
                  setBanner({ type: 'ok', text: 'Admin password updated.' });
                }}
                className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-3"
              >
                <h3 className="font-display text-base font-bold text-[#080808]">
                  Change Administrator Password
                </h3>
                <input
                  type="password"
                  required
                  placeholder="Current Password (if set)"
                  value={adminCurrentPw}
                  onChange={(e) => setAdminCurrentPw(e.target.value)}
                  className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="New Password (min 8 chars)"
                  value={adminNewPw}
                  onChange={(e) => setAdminNewPw(e.target.value)}
                  className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#414340] px-4 py-2 text-xs font-semibold text-white"
                >
                  Update Admin Password
                </button>
              </form>
            </div>
          </div>

          <div className="rounded-xl bg-white border border-[#B8B8B5]/60 overflow-x-auto">
            <div className="px-4 py-3 border-b border-[#B8B8B5]/60 font-display text-sm font-bold text-[#080808] flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#414340]" />
              <span>System Audit Logs</span>
            </div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#080808] text-white">
                  <th className="px-4 py-2.5">Timestamp</th>
                  <th className="px-4 py-2.5">Actor</th>
                  <th className="px-4 py-2.5">Action</th>
                  <th className="px-4 py-2.5">Target</th>
                  <th className="px-4 py-2.5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {auditLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-2 tabular-nums whitespace-nowrap">
                      {log.created_at}
                    </td>
                    <td className="px-4 py-2 font-semibold">
                      {log.actor_name} ({log.actor_role})
                    </td>
                    <td className="px-4 py-2 text-[#414340] font-semibold">
                      {log.action}
                    </td>
                    <td className="px-4 py-2">
                      {log.entity_type} {log.entity_id ? `#${log.entity_id}` : ''}
                    </td>
                    <td className="px-4 py-2 text-[#414340] font-mono">
                      {log.details_json}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== MODALS ==================== */}

      {/* Add/Edit Student Modal */}
      {stuModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080808]/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveStudent}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-white border border-[#B8B8B5]/60 shadow-2xl"
          >
            <div className="bg-[#080808] px-5 py-4 text-white flex items-center justify-between">
              <h3 className="font-display text-base font-bold">
                {editingStudent ? 'Edit Student' : 'Add New Student'}
              </h3>
              <button
                type="button"
                onClick={() => setStuModalOpen(false)}
                className="text-xs text-[#B8B8B5] hover:text-white"
              >
                Close
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs sm:text-sm">
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={stuForm.fullName}
                  onChange={(e) =>
                    setStuForm((p) => ({ ...p, fullName: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] px-3 py-2"
                />
                <input
                  type="text"
                  required
                  placeholder="Username"
                  value={stuForm.username}
                  onChange={(e) =>
                    setStuForm((p) => ({ ...p, username: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="email"
                  required
                  placeholder="Student Email"
                  value={stuForm.email}
                  onChange={(e) =>
                    setStuForm((p) => ({ ...p, email: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] px-3 py-2"
                />
                <input
                  type="text"
                  placeholder="Phone Number"
                  value={stuForm.phone}
                  onChange={(e) =>
                    setStuForm((p) => ({ ...p, phone: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Batch / Group (e.g. Batch 2026-A)"
                  value={stuForm.studentGroup}
                  onChange={(e) =>
                    setStuForm((p) => ({ ...p, studentGroup: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] px-3 py-2"
                />
                {!editingStudent && (
                  <input
                    type="text"
                    placeholder="Student ID (auto if blank)"
                    value={stuForm.studentCode}
                    onChange={(e) =>
                      setStuForm((p) => ({ ...p, studentCode: e.target.value }))
                    }
                    className="rounded-lg border border-[#B8B8B5] px-3 py-2"
                  />
                )}
              </div>
              {!editingStudent && (
                <>
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="Initial Portal Password (min 8 chars)"
                    value={stuForm.password}
                    onChange={(e) =>
                      setStuForm((p) => ({ ...p, password: e.target.value }))
                    }
                    className="w-full rounded-lg border border-[#B8B8B5] px-3 py-2"
                  />
                  <div>
                    <p className="text-xs font-bold text-[#080808] mb-1.5">
                      Enroll in Courses:
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {studentCoursesRef.map((c) => (
                        <label
                          key={c.id}
                          className="flex items-center gap-2 text-xs bg-[#F5F5F3] rounded px-2 py-1.5 border border-[#B8B8B5]/60"
                        >
                          <input
                            type="checkbox"
                            checked={stuForm.courseIds.includes(c.id)}
                            onChange={(e) => {
                              setStuForm((p) => ({
                                ...p,
                                courseIds: e.target.checked
                                  ? [...p.courseIds, c.id]
                                  : p.courseIds.filter((x) => x !== c.id),
                              }));
                            }}
                          />
                          <span className="truncate">{c.title}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStuModalOpen(false)}
                  className="rounded-lg border border-[#B8B8B5] px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#080808] px-4 py-2 text-xs font-semibold text-white hover:bg-[#414340]"
                >
                  Save Student
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Enroll Student Modal */}
      {enrollTargetStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080808]/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleEnrollStudent}
            className="w-full max-w-md rounded-xl bg-white border border-[#B8B8B5]/60 shadow-2xl overflow-hidden"
          >
            <div className="bg-[#080808] px-5 py-4 text-white flex items-center justify-between">
              <h3 className="font-display text-base font-bold">
                Enroll: {enrollTargetStudent.full_name}
              </h3>
              <button
                type="button"
                onClick={() => setEnrollTargetStudent(null)}
                className="text-xs text-[#B8B8B5]"
              >
                Close
              </button>
            </div>
            <div className="p-5 space-y-3 text-sm">
              <select
                required
                value={enrollCourseId}
                onChange={(e) => setEnrollCourseId(e.target.value)}
                className="w-full rounded-lg border border-[#B8B8B5] px-3 py-2"
              >
                {courses.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.title}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Batch / Group"
                value={enrollGroup}
                onChange={(e) => setEnrollGroup(e.target.value)}
                className="w-full rounded-lg border border-[#B8B8B5] px-3 py-2"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-[#414340] py-2 text-xs font-semibold text-white"
              >
                Confirm Course Enrollment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Student Full Profile Details Modal */}
      {detailStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080808]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl bg-white border border-[#B8B8B5]/60 shadow-2xl">
            <div className="bg-[#080808] px-5 py-4 text-white flex items-center justify-between">
              <h3 className="font-display text-base font-bold">
                Student Record: {detailStudent.student.full_name} (
                {detailStudent.student.student_code})
              </h3>
              <button
                type="button"
                onClick={() => setDetailStudent(null)}
                className="text-xs text-[#B8B8B5]"
              >
                Close
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-[#F5F5F3] p-3 rounded-lg border border-[#B8B8B5]/60">
                <p>Email: {detailStudent.student.email}</p>
                <p>Group: {detailStudent.student.student_group}</p>
                <p>Phone: {detailStudent.student.phone || '—'}</p>
                <p>Enrolled: {detailStudent.student.enrollment_date}</p>
              </div>
              <div>
                <p className="font-bold text-[#080808] mb-1">
                  Enrollments ({detailStudent.enrollments.length})
                </p>
                {detailStudent.enrollments.map((e: any, i) => (
                  <p key={i} className="text-[#080808]">
                    • {e.course_title} ({e.student_group}) — {e.status}
                  </p>
                ))}
              </div>
              <div>
                <p className="font-bold text-[#080808] mb-1">
                  Recent Attendance ({detailStudent.attendance.length})
                </p>
                {detailStudent.attendance.slice(0, 8).map((a: any, i) => (
                  <p key={i} className="text-[#080808]">
                    • {a.attendance_date}: {a.course_title} — {a.status}
                  </p>
                ))}
              </div>
              <div>
                <p className="font-bold text-[#080808] mb-1">
                  Results ({detailStudent.results.length})
                </p>
                {detailStudent.results.map((r: any, i) => (
                  <p key={i} className="text-[#080808]">
                    • {r.course_title} ({r.assessment_title}): {r.obtained_marks}/
                    {r.total_marks} ({r.grade})
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Teacher Modal */}
      {teacherModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080808]/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveTeacher}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-white border border-[#B8B8B5]/60 shadow-2xl"
          >
            <div className="bg-[#080808] px-5 py-4 text-white flex items-center justify-between">
              <h3 className="font-display text-base font-bold">
                {editingTeacher ? 'Edit Faculty Member' : 'Add Faculty Member'}
              </h3>
              <button
                type="button"
                onClick={() => setTeacherModalOpen(false)}
                className="text-xs text-[#B8B8B5]"
              >
                Close
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs sm:text-sm">
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={tForm.fullName}
                  onChange={(e) =>
                    setTForm((p) => ({ ...p, fullName: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] px-3 py-2"
                />
                <input
                  type="text"
                  required
                  placeholder="Username"
                  value={tForm.username}
                  onChange={(e) =>
                    setTForm((p) => ({ ...p, username: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] px-3 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="email"
                  required
                  placeholder="Email"
                  value={tForm.email}
                  onChange={(e) =>
                    setTForm((p) => ({ ...p, email: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] px-3 py-2"
                />
                <input
                  type="text"
                  placeholder="Specialization"
                  value={tForm.specialization}
                  onChange={(e) =>
                    setTForm((p) => ({ ...p, specialization: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] px-3 py-2"
                />
              </div>
              {!editingTeacher && (
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="Initial Password (min 8 chars)"
                  value={tForm.password}
                  onChange={(e) =>
                    setTForm((p) => ({ ...p, password: e.target.value }))
                  }
                  className="w-full rounded-lg border border-[#B8B8B5] px-3 py-2"
                />
              )}
              <div>
                <p className="text-xs font-bold text-[#080808] mb-1">
                  Assigned Courses:
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {courses.map((c) => (
                    <label
                      key={c.id}
                      className="flex items-center gap-2 text-xs bg-[#F5F5F3] rounded px-2 py-1.5 border border-[#B8B8B5]/60"
                    >
                      <input
                        type="checkbox"
                        checked={tForm.courseIds.includes(c.id)}
                        onChange={(e) =>
                          setTForm((p) => ({
                            ...p,
                            courseIds: e.target.checked
                              ? [...p.courseIds, c.id]
                              : p.courseIds.filter((x) => x !== c.id),
                          }))
                        }
                      />
                      <span className="truncate">{c.title}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={tForm.canEditAttendance}
                    onChange={(e) =>
                      setTForm((p) => ({
                        ...p,
                        canEditAttendance: e.target.checked,
                      }))
                    }
                  />
                  <span>Can Edit Attendance</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={tForm.canEditResults}
                    onChange={(e) =>
                      setTForm((p) => ({ ...p, canEditResults: e.target.checked }))
                    }
                  />
                  <span>Can Edit Results</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={tForm.canManageMaterials}
                    onChange={(e) =>
                      setTForm((p) => ({
                        ...p,
                        canManageMaterials: e.target.checked,
                      }))
                    }
                  />
                  <span>Can Manage Materials</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={tForm.canPublishAnnouncements}
                    onChange={(e) =>
                      setTForm((p) => ({
                        ...p,
                        canPublishAnnouncements: e.target.checked,
                      }))
                    }
                  />
                  <span>Can Announce</span>
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTeacherModalOpen(false)}
                  className="rounded-lg border border-[#B8B8B5] px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#080808] px-4 py-2 text-xs font-semibold text-white"
                >
                  Save Faculty
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Course Modal */}
      {courseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080808]/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveCourse}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-white border border-[#B8B8B5]/60 shadow-2xl"
          >
            <div className="bg-[#080808] px-5 py-4 text-white flex items-center justify-between">
              <h3 className="font-display text-base font-bold">
                {editingCourse ? 'Edit Course' : 'Create Course'}
              </h3>
              <button
                type="button"
                onClick={() => setCourseModalOpen(false)}
                className="text-xs text-[#B8B8B5]"
              >
                Close
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs sm:text-sm">
              <input
                type="text"
                required
                placeholder="Course Title"
                value={cForm.title}
                onChange={(e) => setCForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full rounded-lg border border-[#B8B8B5] px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Category"
                  value={cForm.category}
                  onChange={(e) =>
                    setCForm((p) => ({ ...p, category: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] px-3 py-2"
                />
                <select
                  value={cForm.instructorTeacherId}
                  onChange={(e) =>
                    setCForm((p) => ({
                      ...p,
                      instructorTeacherId: e.target.value,
                    }))
                  }
                  className="rounded-lg border border-[#B8B8B5] px-3 py-2"
                >
                  <option value="">-- Instructor --</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={String(t.id)}>
                      {t.full_name}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={2}
                placeholder="Short Description"
                value={cForm.shortDescription}
                onChange={(e) =>
                  setCForm((p) => ({ ...p, shortDescription: e.target.value }))
                }
                className="w-full rounded-lg border border-[#B8B8B5] px-3 py-2"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="date"
                  value={cForm.startDate}
                  onChange={(e) =>
                    setCForm((p) => ({ ...p, startDate: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] px-2 py-2"
                />
                <input
                  type="date"
                  value={cForm.endDate}
                  onChange={(e) =>
                    setCForm((p) => ({ ...p, endDate: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] px-2 py-2"
                />
                <select
                  value={cForm.status}
                  onChange={(e) =>
                    setCForm((p) => ({ ...p, status: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] px-2 py-2"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCourseModalOpen(false)}
                  className="rounded-lg border border-[#B8B8B5] px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#080808] px-4 py-2 text-xs font-semibold text-white"
                >
                  Save Course
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Schedule Modal */}
      {schedModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080808]/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSaveSchedule}
            className="w-full max-w-lg rounded-xl bg-white border border-[#B8B8B5]/60 shadow-2xl overflow-hidden"
          >
            <div className="bg-[#080808] px-5 py-4 text-white flex items-center justify-between">
              <h3 className="font-display text-base font-bold">
                {editingSchedule ? 'Edit Class Schedule' : 'Schedule Class (PKT)'}
              </h3>
              <button
                type="button"
                onClick={() => setSchedModalOpen(false)}
                className="text-xs text-[#B8B8B5]"
              >
                Close
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs sm:text-sm">
              <div className="grid grid-cols-2 gap-3">
                <select
                  required
                  value={schedForm.courseId}
                  onChange={(e) =>
                    setSchedForm((p) => ({ ...p, courseId: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] px-3 py-2"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.title}
                    </option>
                  ))}
                </select>
                <select
                  required
                  value={schedForm.teacherId}
                  onChange={(e) =>
                    setSchedForm((p) => ({ ...p, teacherId: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] px-3 py-2"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={String(t.id)}>
                      {t.full_name}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                required
                placeholder="Session Title / Topic"
                value={schedForm.title}
                onChange={(e) =>
                  setSchedForm((p) => ({ ...p, title: e.target.value }))
                }
                className="w-full rounded-lg border border-[#B8B8B5] px-3 py-2"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="date"
                  required
                  value={schedForm.classDate}
                  onChange={(e) =>
                    setSchedForm((p) => ({ ...p, classDate: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] px-2 py-2"
                />
                <input
                  type="time"
                  required
                  value={schedForm.startTime}
                  onChange={(e) =>
                    setSchedForm((p) => ({ ...p, startTime: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] px-2 py-2"
                />
                <input
                  type="time"
                  required
                  value={schedForm.endTime}
                  onChange={(e) =>
                    setSchedForm((p) => ({ ...p, endTime: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] px-2 py-2"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={schedForm.studentGroup}
                  onChange={(e) =>
                    setSchedForm((p) => ({ ...p, studentGroup: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] px-3 py-2"
                >
                  {scheduleGroups.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
                <select
                  value={schedForm.status}
                  onChange={(e) =>
                    setSchedForm((p) => ({ ...p, status: e.target.value }))
                  }
                  className="rounded-lg border border-[#B8B8B5] px-3 py-2"
                >
                  <option value="Upcoming">Upcoming</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
              <input
                type="url"
                placeholder="Zoom / Meeting Link (https://...)"
                value={schedForm.zoomLink}
                onChange={(e) =>
                  setSchedForm((p) => ({ ...p, zoomLink: e.target.value }))
                }
                className="w-full rounded-lg border border-[#B8B8B5] px-3 py-2"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSchedModalOpen(false)}
                  className="rounded-lg border border-[#B8B8B5] px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#080808] px-4 py-2 text-xs font-semibold text-white"
                >
                  Save Schedule
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Password Reset Modal */}
      {pwResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080808]/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handlePwResetSubmit}
            className="w-full max-w-md rounded-xl bg-white border border-[#B8B8B5]/60 shadow-2xl overflow-hidden"
          >
            <div className="bg-[#080808] px-5 py-4 text-white flex items-center justify-between">
              <h3 className="font-display text-base font-bold">
                {pwResetModal.title}
              </h3>
              <button
                type="button"
                onClick={() => setPwResetModal(null)}
                className="text-xs text-[#B8B8B5]"
              >
                Close
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#080808] mb-1">
                  New Portal Password (min 8 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={pwResetValue}
                  onChange={(e) => setPwResetValue(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPwResetModal(null)}
                  className="rounded-lg border border-[#B8B8B5] px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#414340] px-4 py-2 text-xs font-semibold text-white"
                >
                  Set Password
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </PortalLayout>
  );
}
