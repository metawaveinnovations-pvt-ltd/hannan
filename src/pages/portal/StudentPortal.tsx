import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Link2,
  Lock,
  Search,
  Upload,
  User,
  Video,
} from 'lucide-react';
import {
  PortalLayout,
  type PortalNavItem,
} from '../../components/portal/PortalLayout';
import { formatTime12h, TimetableView } from '../../components/portal/TimetableView';
import { usePortalAuth } from '../../context/PortalAuthContext';
import type {
  AnnouncementItem,
  PktClock,
  ScheduleItem,
  StudyMaterialItem,
} from '../../types/portal';

interface DashboardData {
  pkt: PktClock;
  enrolledCourses: Array<{
    enrollment_id: number;
    course_id: number;
    student_group: string;
    progress_percent: number;
    enrollment_status: string;
    title: string;
    category: string;
    short_description: string;
    start_date: string;
    end_date: string;
    teacher_name: string | null;
  }>;
  nextClass: ScheduleItem | null;
  attendanceOverview: {
    totalClasses: number;
    present: number;
    absent: number;
    late: number;
    percentage: number;
  };
  upcomingAssignments: Array<{
    id: number;
    title: string;
    course_title: string;
    deadline: string;
    submission_id: number | null;
    submission_status: string | null;
  }>;
  latestAnnouncements: AnnouncementItem[];
  unreadAnnouncementsCount: number;
}

interface StudentCourseDetail {
  enrollment_id: number;
  course_id: number;
  student_group: string;
  progress_percent: number;
  title: string;
  category: string;
  short_description: string;
  overview: string;
  focus_areas: string[];
  start_date: string;
  end_date: string;
  teacher_name: string | null;
  teacher_specialization: string | null;
}

interface AttendanceRecord {
  id: number;
  course_title: string;
  attendance_date: string;
  status: 'Present' | 'Absent' | 'Late';
  remarks: string;
  marked_by_name: string;
  class_title: string | null;
  start_time: string | null;
  end_time: string | null;
}

interface ResultRow {
  id: number;
  assessment_name: string;
  assessment_type: string;
  assessment_date: string;
  course_title: string;
  obtained_marks: number;
  total_marks: number;
  grade: string;
  feedback: string;
  updated_at: string;
}

interface AssignmentRow {
  id: number;
  course_id: number;
  course_title: string;
  teacher_name: string;
  title: string;
  description: string;
  assigned_date: string;
  deadline: string;
  attachment_url: string;
  attachment_name: string;
  status: 'open' | 'closed';
  submission_id: number | null;
  submission_type: 'file' | 'link' | null;
  file_url: string | null;
  file_name: string | null;
  submission_link: string | null;
  submission_notes: string | null;
  submission_status: 'Submitted' | 'Reviewed' | null;
  feedback: string | null;
  submitted_at: string | null;
}

export function StudentPortal() {
  const {
    user,
    apiFetch,
    uploadPortalFile,
    downloadProtectedFile,
    refreshMe,
  } = usePortalAuth();

  const [activeTab, setActiveTab] = useState('overview');
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Data states
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [schedulePkt, setSchedulePkt] = useState<PktClock | undefined>(undefined);
  const [joinWindowMinutes, setJoinWindowMinutes] = useState(15);
  const [courses, setCourses] = useState<StudentCourseDetail[]>([]);
  const [courseMaterials, setCourseMaterials] = useState<StudyMaterialItem[]>([]);
  const [attendanceSummary, setAttendanceSummary] = useState({
    totalClasses: 0,
    attended: 0,
    present: 0,
    late: 0,
    absent: 0,
    percentage: 0,
  });
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [resultsSummary, setResultsSummary] = useState({
    assessmentsCount: 0,
    totalObtained: 0,
    totalPossible: 0,
    overallPercent: 0,
  });
  const [resultsList, setResultsList] = useState<ResultRow[]>([]);
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [canResubmit, setCanResubmit] = useState(true);
  const [allowLate, setAllowLate] = useState(false);
  const [materials, setMaterials] = useState<StudyMaterialItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [profileData, setProfileData] = useState<{
    canEditProfile: boolean;
    enrollments: Array<{ course_title: string; teacher_name: string | null }>;
  }>({ canEditProfile: true, enrollments: [] });

  // Filters & interactive modals
  const [materialSearch, setMaterialSearch] = useState('');
  const [materialCourseFilter, setMaterialCourseFilter] = useState('all');

  // Assignment Submission Modal
  const [submitTarget, setSubmitTarget] = useState<AssignmentRow | null>(null);
  const [subType, setSubType] = useState<'file' | 'link'>('file');
  const [subFile, setSubFile] = useState<File | null>(null);
  const [subLink, setSubLink] = useState('');
  const [subNotes, setSubNotes] = useState('');
  const [submittingWork, setSubmittingWork] = useState(false);

  // Profile & password forms
  const [phoneInput, setPhoneInput] = useState(user?.phone || '');
  const [avatarUrlInput, setAvatarUrlInput] = useState(user?.avatarUrl || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const [dash, sched, crs, att, resData, asn, mats, ann, prof] =
        await Promise.all([
          apiFetch<DashboardData>('/api/portal/student/dashboard'),
          apiFetch<{
            pkt: PktClock;
            joinWindowMinutes: number;
            schedules: ScheduleItem[];
          }>('/api/portal/student/schedule'),
          apiFetch<{
            courses: StudentCourseDetail[];
            materials: StudyMaterialItem[];
          }>('/api/portal/student/courses'),
          apiFetch<{
            summary: typeof attendanceSummary;
            records: AttendanceRecord[];
          }>('/api/portal/student/attendance'),
          apiFetch<{
            summary: typeof resultsSummary;
            results: ResultRow[];
          }>('/api/portal/student/results'),
          apiFetch<{
            canResubmit: boolean;
            allowLate: boolean;
            assignments: AssignmentRow[];
          }>('/api/portal/student/assignments'),
          apiFetch<{ materials: StudyMaterialItem[] }>(
            '/api/portal/student/materials'
          ),
          apiFetch<{ unreadCount: number; announcements: AnnouncementItem[] }>(
            '/api/portal/student/announcements'
          ),
          apiFetch<{
            canEditProfile: boolean;
            profile: { phone: string; avatar_url: string };
            enrollments: Array<{
              course_title: string;
              teacher_name: string | null;
            }>;
          }>('/api/portal/student/profile'),
        ]);

      setDashboard(dash);
      setSchedules(sched.schedules);
      setSchedulePkt(sched.pkt);
      setJoinWindowMinutes(sched.joinWindowMinutes);
      setCourses(crs.courses);
      setCourseMaterials(crs.materials);
      setAttendanceSummary(att.summary);
      setAttendanceRecords(att.records);
      setResultsSummary(resData.summary);
      setResultsList(resData.results);
      setAssignments(asn.assignments);
      setCanResubmit(asn.canResubmit);
      setAllowLate(asn.allowLate);
      setMaterials(mats.materials);
      setAnnouncements(ann.announcements);
      setUnreadCount(ann.unreadCount);
      setProfileData({
        canEditProfile: prof.canEditProfile,
        enrollments: prof.enrollments,
      });
      setPhoneInput(prof.profile?.phone || '');
      setAvatarUrlInput(prof.profile?.avatar_url || '');
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to load portal data.',
      });
    }
  }, [apiFetch]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const navItems: PortalNavItem[] = useMemo(
    () => [
      { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'schedule', label: 'Class Schedule', icon: Calendar },
      { id: 'courses', label: 'My Courses', icon: BookOpen },
      { id: 'attendance', label: 'Attendance', icon: ClipboardCheck },
      { id: 'results', label: 'Results (Read-Only)', icon: Award },
      { id: 'assignments', label: 'Assignments', icon: FileText },
      { id: 'materials', label: 'Study Materials', icon: FolderOpen },
      {
        id: 'announcements',
        label: 'Announcements',
        icon: Bell,
        badge: unreadCount,
      },
      { id: 'profile', label: 'Profile & Password', icon: User },
    ],
    [unreadCount]
  );

  const filteredMaterials = useMemo(() => {
    return materials.filter((m) => {
      if (
        materialCourseFilter !== 'all' &&
        String(m.course_id) !== materialCourseFilter
      ) {
        return false;
      }
      if (materialSearch.trim()) {
        const q = materialSearch.toLowerCase();
        return (
          m.title.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q) ||
          m.course_title.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [materials, materialCourseFilter, materialSearch]);

  async function handleSubmitAssignment(e: FormEvent) {
    e.preventDefault();
    if (!submitTarget) return;
    setSubmittingWork(true);
    setBanner(null);
    try {
      let fileUrl = '';
      let fileName = '';
      if (subType === 'file') {
        if (!subFile) throw new Error('Please choose a file to upload.');
        const uploaded = await uploadPortalFile(subFile, 'file');
        fileUrl = uploaded.url;
        fileName = uploaded.fileName;
      }
      await apiFetch(`/api/portal/student/assignments/${submitTarget.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({
          submissionType: subType,
          fileUrl,
          fileName,
          submissionLink: subLink,
          notes: subNotes,
        }),
      });
      setSubmitTarget(null);
      setSubFile(null);
      setSubLink('');
      setSubNotes('');
      setBanner({ type: 'ok', text: 'Assignment submitted successfully.' });
      await loadAll();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Submission failed.',
      });
    } finally {
      setSubmittingWork(false);
    }
  }

  async function handleMarkRead(id: number) {
    await apiFetch(`/api/portal/student/announcements/${id}/read`, {
      method: 'POST',
    });
    await loadAll();
  }

  async function handleMarkAllRead() {
    await apiFetch('/api/portal/student/announcements/read-all', {
      method: 'POST',
    });
    await loadAll();
  }

  async function handleAvatarUpload(file: File) {
    try {
      const uploaded = await uploadPortalFile(file, 'avatar');
      setAvatarUrlInput(uploaded.url);
      await apiFetch('/api/portal/student/profile', {
        method: 'PATCH',
        body: JSON.stringify({ avatarUrl: uploaded.url }),
      });
      await refreshMe();
      setBanner({ type: 'ok', text: 'Profile picture updated.' });
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Avatar upload failed.',
      });
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setBanner(null);
    try {
      await apiFetch('/api/portal/student/profile', {
        method: 'PATCH',
        body: JSON.stringify({ phone: phoneInput, avatarUrl: avatarUrlInput }),
      });
      await refreshMe();
      setBanner({ type: 'ok', text: 'Student profile updated.' });
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to update profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    if (newPw !== confirmPw) {
      setBanner({ type: 'err', text: 'New passwords do not match.' });
      return;
    }
    try {
      await apiFetch('/api/portal/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw }),
      });
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      setBanner({ type: 'ok', text: 'Password updated successfully.' });
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to change password.',
      });
    }
  }

  return (
    <PortalLayout
      portalTitle="Student Portal"
      portalSubtitle={user?.studentCode || 'IDH Student'}
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      unreadCount={unreadCount}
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
            className="text-xs font-bold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 1. DASHBOARD OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-[#080808] text-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border border-[#414340]/40">
            <div>
              <span className="inline-block rounded-md bg-[#414340]/40 border border-[#B8B8B5]/40 px-2.5 py-0.5 text-[11px] font-bold text-[#B8B8B5] uppercase tracking-wider">
                {user?.studentCode || 'Student'} · {user?.studentGroup || 'Cohort'}
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-bold mt-2">
                Welcome back, {user?.fullName}
              </h2>
              <p className="text-xs sm:text-sm text-[#B8B8B5] mt-1">
                Track your live class schedule (PKT), course progress, attendance,
                published exam marks, and assignments.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 shrink-0">
              <div className="rounded-xl bg-[#080808] border border-white/10 px-4 py-3 text-center">
                <p className="text-[11px] text-[#B8B8B5] font-medium">
                  Enrolled Courses
                </p>
                <p className="font-display text-2xl font-bold text-white tabular-nums mt-0.5">
                  {dashboard?.enrolledCourses.length ?? 0}
                </p>
              </div>
              <div className="rounded-xl bg-[#080808] border border-white/10 px-4 py-3 text-center">
                <p className="text-[11px] text-[#B8B8B5] font-medium">
                  Attendance Rate
                </p>
                <p className="font-display text-2xl font-bold text-white tabular-nums mt-0.5">
                  {dashboard?.attendanceOverview.percentage ?? 0}%
                </p>
              </div>
            </div>
          </div>

          {/* Next Class + Summary Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 rounded-xl bg-white border border-[#B8B8B5]/60 p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="font-display text-base font-bold text-[#080808]">
                  Next Upcoming Class
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('schedule')}
                  className="text-xs font-semibold text-[#414340] hover:underline"
                >
                  Full Timetable →
                </button>
              </div>
              {dashboard?.nextClass ? (
                <div className="rounded-xl bg-[#F5F5F3] border border-[#B8B8B5]/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#414340] uppercase tracking-wider">
                      {dashboard.nextClass.day_of_week},{' '}
                      {dashboard.nextClass.class_date}
                    </p>
                    <h4 className="font-display text-base font-bold text-[#080808]">
                      {dashboard.nextClass.course_title} —{' '}
                      {dashboard.nextClass.title}
                    </h4>
                    <p className="text-xs text-[#414340] tabular-nums">
                      {formatTime12h(dashboard.nextClass.start_time)} –{' '}
                      {formatTime12h(dashboard.nextClass.end_time)} PKT
                      {dashboard.nextClass.teacher_name
                        ? ` · ${dashboard.nextClass.teacher_name}`
                        : ''}
                    </p>
                  </div>
                  {dashboard.nextClass.zoom_link &&
                    (dashboard.nextClass.canJoin ? (
                      <a
                        href={dashboard.nextClass.zoom_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#414340] px-4 py-2 text-xs font-semibold text-white hover:bg-[#414340] shrink-0"
                      >
                        <Video className="h-4 w-4" />
                        <span>Join Class</span>
                      </a>
                    ) : (
                      <span className="rounded-lg border border-[#B8B8B5]/60 bg-white px-3 py-1.5 text-xs font-medium text-[#414340] shrink-0">
                        Opens {joinWindowMinutes}m before start
                      </span>
                    ))}
                </div>
              ) : (
                <p className="text-sm text-[#414340] py-6 text-center bg-[#F5F5F3] rounded-xl">
                  No upcoming classes scheduled yet.
                </p>
              )}
            </div>

            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-3">
              <h3 className="font-display text-base font-bold text-[#080808]">
                Attendance Snapshot
              </h3>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5">
                  <p className="text-[11px] font-medium text-emerald-700">Present</p>
                  <p className="font-display text-lg font-bold text-emerald-800 tabular-nums">
                    {dashboard?.attendanceOverview.present ?? 0}
                  </p>
                </div>
                <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5">
                  <p className="text-[11px] font-medium text-amber-700">Late</p>
                  <p className="font-display text-lg font-bold text-amber-800 tabular-nums">
                    {dashboard?.attendanceOverview.late ?? 0}
                  </p>
                </div>
                <div className="rounded-lg bg-red-50 border border-red-200 p-2.5">
                  <p className="text-[11px] font-medium text-red-700">Absent</p>
                  <p className="font-display text-lg font-bold text-red-800 tabular-nums">
                    {dashboard?.attendanceOverview.absent ?? 0}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('attendance')}
                className="w-full rounded-lg border border-[#B8B8B5]/60 bg-[#F5F5F3] py-2 text-xs font-semibold text-[#080808] hover:bg-[#B8B8B5]/35"
              >
                View Full Attendance History
              </button>
            </div>
          </div>

          {/* Upcoming Assignments & Latest Announcements */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-base font-bold text-[#080808]">
                  Upcoming Assignments
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('assignments')}
                  className="text-xs font-semibold text-[#414340] hover:underline"
                >
                  View All →
                </button>
              </div>
              {dashboard?.upcomingAssignments.length ? (
                <div className="space-y-2.5">
                  {dashboard.upcomingAssignments.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-lg border border-[#B8B8B5]/60 bg-[#F5F5F3] p-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#080808] truncate">
                          {a.title}
                        </p>
                        <p className="text-xs text-[#414340]">
                          {a.course_title} · Due{' '}
                          <span className="tabular-nums font-medium">
                            {a.deadline}
                          </span>
                        </p>
                      </div>
                      <span
                        className={`rounded px-2 py-0.5 text-[11px] font-semibold shrink-0 ${
                          a.submission_status === 'Reviewed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : a.submission_id
                              ? 'bg-[#F5F5F3] border border-[#B8B8B5] text-[#080808]'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {a.submission_status || 'Pending'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#414340] py-6 text-center">
                  No open assignments at the moment.
                </p>
              )}
            </div>

            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-base font-bold text-[#080808]">
                  Latest Announcements
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('announcements')}
                  className="text-xs font-semibold text-[#414340] hover:underline"
                >
                  Open Inbox ({unreadCount} unread) →
                </button>
              </div>
              {dashboard?.latestAnnouncements.length ? (
                <div className="space-y-2.5">
                  {dashboard.latestAnnouncements.map((ann) => (
                    <div
                      key={ann.id}
                      className={`rounded-lg border p-3 ${
                        ann.is_important
                          ? 'bg-[#F5F5F3] border-[#080808]/40'
                          : 'bg-[#F5F5F3] border-[#B8B8B5]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-[#080808] truncate">
                          {ann.title}
                        </p>
                        {!ann.is_read && (
                          <span className="h-2 w-2 rounded-full bg-[#414340] shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-[#414340] line-clamp-2 mt-1">
                        {ann.content}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#414340] py-6 text-center">
                  No announcements published yet.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. CLASS SCHEDULE */}
      {activeTab === 'schedule' && (
        <TimetableView
          schedules={schedules}
          pkt={schedulePkt}
          role="student"
          joinWindowMinutes={joinWindowMinutes}
          emptyMessage="No classes are currently scheduled for your enrolled courses."
        />
      )}

      {/* 3. MY COURSES */}
      {activeTab === 'courses' && (
        <div className="space-y-5">
          {courses.length === 0 ? (
            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-10 text-center text-sm text-[#414340]">
              You are not currently enrolled in any courses. Contact the IDH
              Administrator for course enrollment.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {courses.map((course) => {
                const mats = courseMaterials.filter(
                  (m) => m.course_id === course.course_id
                );
                return (
                  <div
                    key={course.enrollment_id}
                    className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-4 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="inline-block rounded bg-[#F5F5F3] px-2 py-0.5 text-[11px] font-bold text-[#414340]">
                            {course.category}
                          </span>
                          <h3 className="font-display text-lg font-bold text-[#080808] mt-1">
                            {course.title}
                          </h3>
                        </div>
                        <span className="rounded-md bg-[#F5F5F3] border border-[#B8B8B5]/60 px-2.5 py-1 text-xs font-semibold text-[#080808]">
                          {course.student_group}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#414340] leading-relaxed">
                        {course.overview || course.short_description}
                      </p>
                      <div className="grid grid-cols-2 gap-2 text-xs bg-[#F5F5F3] rounded-lg p-3 border border-[#B8B8B5]/60">
                        <div>
                          <span className="text-[#414340]">Assigned Teacher:</span>
                          <p className="font-semibold text-[#080808]">
                            {course.teacher_name || 'TBA'}
                          </p>
                        </div>
                        <div>
                          <span className="text-[#414340]">Duration:</span>
                          <p className="font-semibold text-[#080808] tabular-nums">
                            {course.start_date || '—'} to {course.end_date || '—'}
                          </p>
                        </div>
                      </div>
                      {course.focus_areas.length > 0 && (
                        <div>
                          <p className="text-xs font-bold text-[#080808] mb-1.5">
                            Curriculum Focus Areas
                          </p>
                          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[#414340]">
                            {course.focus_areas.map((area) => (
                              <li key={area} className="flex items-start gap-1.5">
                                <Check className="h-3.5 w-3.5 text-[#414340] shrink-0 mt-0.5" />
                                <span>{area}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>

                    <div className="space-y-3 pt-2 border-t border-[#B8B8B5]/60">
                      <div>
                        <div className="flex justify-between text-xs font-semibold mb-1">
                          <span className="text-[#414340]">Course Progress</span>
                          <span className="text-[#414340] tabular-nums">
                            {course.progress_percent}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[#B8B8B5]/40 overflow-hidden">
                          <div
                            className="h-full bg-[#414340] rounded-full"
                            style={{ width: `${course.progress_percent}%` }}
                          />
                        </div>
                      </div>
                      {mats.length > 0 && (
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#414340]">
                            {mats.length} study material(s) available
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setMaterialCourseFilter(String(course.course_id));
                              setActiveTab('materials');
                            }}
                            className="font-semibold text-[#414340] hover:underline"
                          >
                            Open Materials →
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 4. ATTENDANCE RECORD */}
      {activeTab === 'attendance' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-4">
              <p className="text-xs text-[#414340] font-medium">Total Classes</p>
              <p className="font-display text-2xl font-bold text-[#080808] tabular-nums mt-1">
                {attendanceSummary.totalClasses}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-4">
              <p className="text-xs text-emerald-700 font-medium">Present</p>
              <p className="font-display text-2xl font-bold text-emerald-700 tabular-nums mt-1">
                {attendanceSummary.present}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-4">
              <p className="text-xs text-amber-700 font-medium">Late</p>
              <p className="font-display text-2xl font-bold text-amber-700 tabular-nums mt-1">
                {attendanceSummary.late}
              </p>
            </div>
            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-4">
              <p className="text-xs text-[#414340] font-medium">
                Overall Percentage
              </p>
              <p className="font-display text-2xl font-bold text-[#414340] tabular-nums mt-1">
                {attendanceSummary.percentage}%
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-white border border-[#B8B8B5]/60 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#080808] text-white">
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Course</th>
                  <th className="px-4 py-3 font-semibold">Class Session</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Remarks</th>
                  <th className="px-4 py-3 font-semibold">Marked By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {attendanceRecords.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-[#414340]"
                    >
                      No attendance records posted yet.
                    </td>
                  </tr>
                ) : (
                  attendanceRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-[#F5F5F3]">
                      <td className="px-4 py-3 font-semibold text-[#080808] tabular-nums whitespace-nowrap">
                        {rec.attendance_date}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#080808]">
                        {rec.course_title}
                      </td>
                      <td className="px-4 py-3 text-[#414340]">
                        {rec.class_title || 'Class Session'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`rounded px-2 py-0.5 text-xs font-semibold ${
                            rec.status === 'Present'
                              ? 'bg-emerald-100 text-emerald-800'
                              : rec.status === 'Late'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[#414340]">
                        {rec.remarks || '—'}
                      </td>
                      <td className="px-4 py-3 text-[#414340]">
                        {rec.marked_by_name}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. RESULTS & ASSESSMENTS (STRICT READ-ONLY) */}
      {activeTab === 'results' && (
        <div className="space-y-5">
          <div className="rounded-xl bg-[#F5F5F3] border border-[#414340]/30 px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm text-[#080808]">
            <div className="flex items-center gap-2 font-medium">
              <Lock className="h-4 w-4 text-[#414340] shrink-0" />
              <span>
                Published academic marks and grades are strictly read-only. Only
                instructors and administrators may publish updates.
              </span>
            </div>
            <span className="font-display font-bold text-[#414340] tabular-nums shrink-0">
              Overall: {resultsSummary.overallPercent}%
            </span>
          </div>

          <div className="rounded-xl bg-white border border-[#B8B8B5]/60 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#080808] text-white">
                  <th className="px-4 py-3 font-semibold">Date</th>
                  <th className="px-4 py-3 font-semibold">Course</th>
                  <th className="px-4 py-3 font-semibold">Assessment</th>
                  <th className="px-4 py-3 font-semibold">Marks</th>
                  <th className="px-4 py-3 font-semibold">Grade</th>
                  <th className="px-4 py-3 font-semibold">Teacher Feedback</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {resultsList.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-[#414340]"
                    >
                      No published assessment results available yet.
                    </td>
                  </tr>
                ) : (
                  resultsList.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F5F5F3]">
                      <td className="px-4 py-3 tabular-nums text-[#414340] whitespace-nowrap">
                        {r.assessment_date}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#080808]">
                        {r.course_title}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#080808]">
                          {r.assessment_name}
                        </p>
                        <p className="text-xs text-[#414340]">
                          {r.assessment_type}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-bold text-[#414340] tabular-nums whitespace-nowrap">
                        {r.obtained_marks} / {r.total_marks}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="rounded bg-[#080808] px-2 py-0.5 text-xs font-bold text-white">
                          {r.grade}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[#414340]">
                        {r.feedback || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. ASSIGNMENTS */}
      {activeTab === 'assignments' && (
        <div className="space-y-4">
          {assignments.length === 0 ? (
            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-10 text-center text-sm text-[#414340]">
              No assignments posted for your enrolled courses yet.
            </div>
          ) : (
            assignments.map((a) => {
              const hasSubmitted = Boolean(a.submission_id);
              const canSubmitNow =
                a.status === 'open' && (!hasSubmitted || canResubmit);
              return (
                <div
                  key={a.id}
                  className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-[#F5F5F3] px-2 py-0.5 text-[11px] font-bold text-[#414340]">
                          {a.course_title}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                            a.submission_status === 'Reviewed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : hasSubmitted
                                ? 'bg-[#F5F5F3] border border-[#B8B8B5] text-[#080808]'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {a.submission_status || 'Pending Submission'}
                        </span>
                        {a.status === 'closed' && (
                          <span className="rounded bg-[#B8B8B5]/40 px-2 py-0.5 text-[11px] font-semibold text-[#080808]">
                            Closed
                          </span>
                        )}
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#080808] mt-1.5">
                        {a.title}
                      </h3>
                      <p className="text-xs text-[#414340] tabular-nums mt-0.5">
                        Assigned: {a.assigned_date} · Deadline: {a.deadline} · By{' '}
                        {a.teacher_name}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {a.attachment_url && (
                        <button
                          type="button"
                          onClick={() =>
                            void downloadProtectedFile(
                              a.attachment_url,
                              a.attachment_name || 'assignment-brief'
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#B8B8B5] bg-white px-3 py-1.5 text-xs font-semibold text-[#080808] hover:bg-[#F5F5F3]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Brief</span>
                        </button>
                      )}
                      {canSubmitNow && (
                        <button
                          type="button"
                          onClick={() => {
                            setSubmitTarget(a);
                            setSubType(a.submission_type || 'file');
                            setSubLink(a.submission_link || '');
                            setSubNotes(a.submission_notes || '');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#080808] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#414340]"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <span>
                            {hasSubmitted ? 'Resubmit Work' : 'Submit Assignment'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                  {a.description && (
                    <p className="text-xs sm:text-sm text-[#414340] leading-relaxed">
                      {a.description}
                    </p>
                  )}
                  {hasSubmitted && (
                    <div className="rounded-lg bg-[#F5F5F3] border border-[#B8B8B5]/60 p-3 text-xs space-y-1">
                      <p className="font-semibold text-[#080808]">
                        Your Submission ({a.submission_type?.toUpperCase()}) ·{' '}
                        <span className="text-[#414340]">{a.submitted_at}</span>
                      </p>
                      {a.file_url && (
                        <button
                          type="button"
                          onClick={() =>
                            void downloadProtectedFile(
                              a.file_url!,
                              a.file_name || 'submission'
                            )
                          }
                          className="inline-flex items-center gap-1 text-[#414340] font-semibold hover:underline"
                        >
                          <Download className="h-3 w-3" />
                          <span>{a.file_name || 'Download Uploaded File'}</span>
                        </button>
                      )}
                      {a.submission_link && (
                        <a
                          href={a.submission_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#414340] font-semibold hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>{a.submission_link}</span>
                        </a>
                      )}
                      {a.feedback && (
                        <p className="pt-1 text-emerald-800 font-medium">
                          Teacher Feedback: {a.feedback}
                        </p>
                      )}
                    </div>
                  )}
                  {!allowLate && (
                    <p className="text-[11px] text-[#414340]">
                      Late submissions past deadline are disabled by administrator
                      policy.
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 7. STUDY MATERIALS */}
      {activeTab === 'materials' && (
        <div className="space-y-5">
          <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#B8B8B5] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={materialSearch}
                onChange={(e) => setMaterialSearch(e.target.value)}
                placeholder="Search study guides, slides, recordings..."
                className="w-full rounded-lg border border-[#B8B8B5]/60 bg-[#F5F5F3] pl-9 pr-3 py-2 text-xs sm:text-sm text-[#080808]"
              />
            </div>
            <select
              value={materialCourseFilter}
              onChange={(e) => setMaterialCourseFilter(e.target.value)}
              className="rounded-lg border border-[#B8B8B5]/60 bg-[#F5F5F3] px-3 py-2 text-xs sm:text-sm font-medium text-[#080808]"
            >
              <option value="all">All Enrolled Courses</option>
              {courses.map((c) => (
                <option key={c.course_id} value={String(c.course_id)}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          {filteredMaterials.length === 0 ? (
            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-10 text-center text-sm text-[#414340]">
              No study materials match your filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredMaterials.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl bg-white border border-[#B8B8B5]/60 p-4 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-[#F5F5F3] px-2 py-0.5 text-[11px] font-bold text-[#414340]">
                        {m.material_type}
                      </span>
                      <span className="text-[11px] text-[#414340] truncate">
                        {m.course_title}
                      </span>
                    </div>
                    <h4 className="font-display text-base font-bold text-[#080808] mt-2">
                      {m.title}
                    </h4>
                    {m.description && (
                      <p className="text-xs text-[#414340] mt-1">
                        {m.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                    <span className="text-[11px] text-[#414340]">
                      {m.uploaded_by_name || 'Faculty'}
                    </span>
                    {m.file_url ? (
                      <button
                        type="button"
                        onClick={() =>
                          void downloadProtectedFile(
                            m.file_url,
                            m.file_name || m.title
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#080808] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#414340]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download</span>
                      </button>
                    ) : m.external_url ? (
                      <a
                        href={m.external_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#080808] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#414340]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Open Resource</span>
                      </a>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 8. ANNOUNCEMENTS */}
      {activeTab === 'announcements' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs sm:text-sm text-[#414340] font-medium">
              {unreadCount} unread notification(s)
            </p>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#080808] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#414340]"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Mark All Read</span>
              </button>
            )}
          </div>
          {announcements.length === 0 ? (
            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-10 text-center text-sm text-[#414340]">
              No announcements at this time.
            </div>
          ) : (
            announcements.map((a) => (
              <div
                key={a.id}
                className={`rounded-xl border p-5 space-y-2 ${
                  a.is_important
                    ? 'bg-white border-[#080808] ring-1 ring-[#080808]/20'
                    : 'bg-white border-[#B8B8B5]/60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {Boolean(a.is_important) && (
                      <span className="rounded bg-[#080808] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                        Important
                      </span>
                    )}
                    <span className="rounded bg-[#F5F5F3] border border-[#B8B8B5]/60 px-2 py-0.5 text-[11px] font-semibold text-[#414340] uppercase">
                      {a.category}
                    </span>
                    {a.course_title && (
                      <span className="text-xs font-semibold text-[#414340]">
                        · {a.course_title}
                      </span>
                    )}
                  </div>
                  {!a.is_read ? (
                    <button
                      type="button"
                      onClick={() => void handleMarkRead(a.id)}
                      className="text-xs font-semibold text-[#414340] hover:underline"
                    >
                      Mark as read
                    </button>
                  ) : (
                    <span className="text-[11px] text-[#414340]">Read</span>
                  )}
                </div>
                <h3 className="font-display text-base font-bold text-[#080808]">
                  {a.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#080808] whitespace-pre-line leading-relaxed">
                  {a.content}
                </p>
                <p className="text-[11px] text-[#414340]">
                  Posted by {a.author_name} ({a.author_role}) · {a.publish_at}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {/* 9. PROFILE & PASSWORD */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-xl bg-white border border-[#B8B8B5]/60 p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-[#080808]">
              Student Profile
            </h3>
            <div className="flex items-center gap-4">
              {avatarUrlInput ? (
                <img
                  src={avatarUrlInput}
                  alt={user?.fullName || 'Student'}
                  referrerPolicy="no-referrer"
                  className="h-16 w-16 rounded-full object-cover border border-[#B8B8B5]/60"
                />
              ) : (
                <div className="h-16 w-16 rounded-full bg-[#080808] text-white flex items-center justify-center font-display text-xl font-bold">
                  {user?.fullName?.charAt(0).toUpperCase()}
                </div>
              )}
              {profileData.canEditProfile && (
                <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-1.5 text-xs font-semibold text-[#080808] hover:bg-[#B8B8B5]/35">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Photo</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleAvatarUpload(f);
                    }}
                  />
                </label>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-[#F5F5F3] border border-[#B8B8B5]/60 p-3">
                <p className="text-[#414340]">Full Name</p>
                <p className="font-bold text-[#080808] mt-0.5">{user?.fullName}</p>
              </div>
              <div className="rounded-lg bg-[#F5F5F3] border border-[#B8B8B5]/60 p-3">
                <p className="text-[#414340]">Student ID</p>
                <p className="font-bold text-[#080808] mt-0.5 tabular-nums">
                  {user?.studentCode}
                </p>
              </div>
              <div className="rounded-lg bg-[#F5F5F3] border border-[#B8B8B5]/60 p-3">
                <p className="text-[#414340]">Email</p>
                <p className="font-bold text-[#080808] mt-0.5">{user?.email}</p>
              </div>
              <div className="rounded-lg bg-[#F5F5F3] border border-[#B8B8B5]/60 p-3">
                <p className="text-[#414340]">Batch / Group</p>
                <p className="font-bold text-[#080808] mt-0.5">
                  {user?.studentGroup}
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#080808] mb-1">
                Phone Number
              </label>
              <input
                type="text"
                disabled={!profileData.canEditProfile}
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm text-[#080808] disabled:opacity-60"
              />
            </div>

            {profileData.canEditProfile ? (
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-lg bg-[#080808] px-4 py-2 text-xs font-semibold text-white hover:bg-[#414340] disabled:opacity-60"
              >
                {savingProfile ? 'Saving...' : 'Save Contact Details'}
              </button>
            ) : (
              <p className="text-xs text-amber-700">
                Profile editing is currently locked by the IDH Administrator.
              </p>
            )}
          </form>

          <div className="space-y-6">
            <form
              onSubmit={handleChangePassword}
              className="rounded-xl bg-white border border-[#B8B8B5]/60 p-6 space-y-4"
            >
              <h3 className="font-display text-lg font-bold text-[#080808]">
                Change Password
              </h3>
              <div>
                <label className="block text-xs font-semibold text-[#080808] mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#080808] mb-1">
                  New Password (min 8 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#080808] mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#080808] px-4 py-2 text-xs font-semibold text-white hover:bg-[#414340]"
              >
                Update Password
              </button>
            </form>

            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-6 space-y-2">
              <h4 className="font-display text-sm font-bold text-[#080808]">
                Enrolled Courses & Assigned Faculty
              </h4>
              {profileData.enrollments.map((enr, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 last:border-0"
                >
                  <span className="font-semibold text-[#080808]">
                    {enr.course_title}
                  </span>
                  <span className="text-[#414340]">
                    {enr.teacher_name || 'TBA'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Assignment Submission Modal */}
      {submitTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080808]/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleSubmitAssignment}
            className="w-full max-w-lg rounded-xl bg-white border border-[#B8B8B5]/60 shadow-2xl overflow-hidden"
          >
            <div className="bg-[#080808] px-5 py-4 text-white flex items-center justify-between">
              <h3 className="font-display text-base font-bold">
                Submit: {submitTarget.title}
              </h3>
              <button
                type="button"
                onClick={() => setSubmitTarget(null)}
                className="text-xs text-[#B8B8B5] hover:text-white"
              >
                Close
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSubType('file')}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold border ${
                    subType === 'file'
                      ? 'bg-[#414340] border-[#414340] text-white'
                      : 'bg-[#F5F5F3] border-[#B8B8B5]/60 text-[#080808]'
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload File</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSubType('link')}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold border ${
                    subType === 'link'
                      ? 'bg-[#414340] border-[#414340] text-white'
                      : 'bg-[#F5F5F3] border-[#B8B8B5]/60 text-[#080808]'
                  }`}
                >
                  <Link2 className="h-3.5 w-3.5" />
                  <span>Submit Link</span>
                </button>
              </div>

              {subType === 'file' ? (
                <div>
                  <label className="block text-xs font-semibold text-[#080808] mb-1">
                    Select Assignment File (PDF, DOCX, ZIP, Images · max 10MB)
                  </label>
                  <input
                    type="file"
                    required
                    onChange={(e) => setSubFile(e.target.files?.[0] ?? null)}
                    className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-xs"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-[#080808] mb-1">
                    Project / Drive / GitHub URL
                  </label>
                  <input
                    type="url"
                    required
                    value={subLink}
                    onChange={(e) => setSubLink(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#080808] mb-1">
                  Notes for Instructor (optional)
                </label>
                <textarea
                  rows={3}
                  value={subNotes}
                  onChange={(e) => setSubNotes(e.target.value)}
                  className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSubmitTarget(null)}
                  className="rounded-lg border border-[#B8B8B5] px-4 py-2 text-xs font-semibold text-[#080808]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingWork}
                  className="rounded-lg bg-[#080808] px-4 py-2 text-xs font-semibold text-white hover:bg-[#414340] disabled:opacity-60"
                >
                  {submittingWork ? 'Submitting...' : 'Confirm Submission'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </PortalLayout>
  );
}
