import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  LayoutDashboard,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
  User,
  Users,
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

interface TeacherDashboard {
  pkt: PktClock;
  courses: Array<{
    id: number;
    title: string;
    category: string;
    progress_percent: number;
    student_count: number;
  }>;
  totalAssignedStudents: number;
  todaysClasses: ScheduleItem[];
  upcomingClasses: ScheduleItem[];
  nextClass: ScheduleItem | null;
  pendingAssignmentsCount: number;
  recentAnnouncements: AnnouncementItem[];
  unreadAnnouncementsCount: number;
}

interface TeacherCourse {
  id: number;
  title: string;
  category: string;
  short_description: string;
  start_date: string;
  end_date: string;
  progress_percent: number;
  student_count: number;
  students: Array<{
    student_id: number;
    student_code: string;
    full_name: string;
    email: string;
    student_group: string;
  }>;
  materials: StudyMaterialItem[];
  schedules: ScheduleItem[];
}

interface TeacherStudentRow {
  enrollment_id: number;
  course_id: number;
  course_title: string;
  student_group: string;
  progress_percent: number;
  student_id: number;
  student_code: string;
  full_name: string;
  email: string;
  phone: string;
  total_classes: number;
  attended_classes: number;
  submitted_assignments: number;
  total_assignments: number;
}

interface RosterStudent {
  student_id: number;
  student_code: string;
  full_name: string;
  student_group: string;
  attendance_status: 'Present' | 'Absent' | 'Late' | null;
  remarks: string | null;
}

interface TeacherAssignment {
  id: number;
  course_id: number;
  course_title: string;
  title: string;
  description: string;
  assigned_date: string;
  deadline: string;
  attachment_url: string;
  attachment_name: string;
  status: string;
  submission_count: number;
  reviewed_count: number;
}

interface SubmissionItem {
  id: number;
  student_id: number;
  student_code: string;
  student_name: string;
  student_email: string;
  submission_type: 'file' | 'link';
  file_url: string;
  file_name: string;
  submission_link: string;
  notes: string;
  status: 'Submitted' | 'Reviewed';
  feedback: string;
  submitted_at: string;
}

export function TeacherPortal() {
  const {
    user,
    permissions,
    apiFetch,
    uploadPortalFile,
    downloadProtectedFile,
    refreshMe,
  } = usePortalAuth();

  const [activeTab, setActiveTab] = useState('overview');
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // Dashboard & Schedule
  const [dashboard, setDashboard] = useState<TeacherDashboard | null>(null);
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [schedulePkt, setSchedulePkt] = useState<PktClock | undefined>(undefined);

  // Courses & Students
  const [courses, setCourses] = useState<TeacherCourse[]>([]);
  const [students, setStudents] = useState<TeacherStudentRow[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [studentCourseFilter, setStudentCourseFilter] = useState('all');

  // Attendance
  const [attSchedules, setAttSchedules] = useState<ScheduleItem[]>([]);
  const [selectedScheduleId, setSelectedScheduleId] = useState<string>('');
  const [rosterEntries, setRosterEntries] = useState<
    Array<{
      studentId: number;
      studentCode: string;
      fullName: string;
      status: 'Present' | 'Absent' | 'Late';
      remarks: string;
    }>
  >([]);
  const [attHistory, setAttHistory] = useState<
    Array<{
      id: number;
      attendance_date: string;
      course_title: string;
      class_title: string;
      student_code: string;
      student_name: string;
      status: string;
      remarks: string;
    }>
  >([]);

  // Assignments
  const [assignments, setAssignments] = useState<TeacherAssignment[]>([]);
  const [asnCourses, setAsnCourses] = useState<Array<{ id: number; title: string }>>(
    []
  );
  const [newAsnTitle, setNewAsnTitle] = useState('');
  const [newAsnCourseId, setNewAsnCourseId] = useState('');
  const [newAsnDeadline, setNewAsnDeadline] = useState('');
  const [newAsnDesc, setNewAsnDesc] = useState('');
  const [newAsnFile, setNewAsnFile] = useState<File | null>(null);
  const [activeSubmissionsAsn, setActiveSubmissionsAsn] =
    useState<TeacherAssignment | null>(null);
  const [submissionsList, setSubmissionsList] = useState<SubmissionItem[]>([]);
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<number, string>>({});

  // Results & Assessments
  const [resData, setResData] = useState<{
    courses: Array<{ id: number; title: string }>;
    assessments: Array<{
      id: number;
      course_id: number;
      course_title: string;
      title: string;
      assessment_type: string;
      total_marks: number;
      assessment_date: string;
      is_published: number;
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
    students: Array<{
      course_id: number;
      student_id: number;
      student_code: string;
      full_name: string;
    }>;
  }>({ courses: [], assessments: [], results: [], students: [] });

  const [newAssessCourseId, setNewAssessCourseId] = useState('');
  const [newAssessTitle, setNewAssessTitle] = useState('');
  const [newAssessType, setNewAssessType] = useState('Quiz');
  const [newAssessMax, setNewAssessMax] = useState('100');
  const [newAssessDate, setNewAssessDate] = useState('');

  const [markAssessId, setMarkAssessId] = useState('');
  const [markStudentId, setMarkStudentId] = useState('');
  const [markObtained, setMarkObtained] = useState('');
  const [markGrade, setMarkGrade] = useState('');
  const [markFeedback, setMarkFeedback] = useState('');
  const [markPublish, setMarkPublish] = useState(false);

  // Materials
  const [materials, setMaterials] = useState<StudyMaterialItem[]>([]);
  const [matCourseId, setMatCourseId] = useState('');
  const [matTitle, setMatTitle] = useState('');
  const [matDesc, setMatDesc] = useState('');
  const [matType, setMatType] = useState<StudyMaterialItem['material_type']>('PDF');
  const [matFile, setMatFile] = useState<File | null>(null);
  const [matUrl, setMatUrl] = useState('');

  // Announcements
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [annCourseId, setAnnCourseId] = useState('');
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');
  const [annImportant, setAnnImportant] = useState(false);

  // Profile
  const [phoneInput, setPhoneInput] = useState('');
  const [bioInput, setBioInput] = useState('');
  const [avatarInput, setAvatarInput] = useState('');
  const [profileInfo, setProfileInfo] = useState<{
    faculty_code?: string;
    specialization?: string;
    additional_role?: string;
  }>({});
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');

  const loadRoster = useCallback(
    async (scheduleId: string) => {
      if (!scheduleId) {
        setRosterEntries([]);
        return;
      }
      const data = await apiFetch<{
        roster: RosterStudent[];
      }>(`/api/portal/teacher/attendance?scheduleId=${scheduleId}`);
      setRosterEntries(
        data.roster.map((r) => ({
          studentId: r.student_id,
          studentCode: r.student_code,
          fullName: r.full_name,
          status: r.attendance_status || 'Present',
          remarks: r.remarks || '',
        }))
      );
    },
    [apiFetch]
  );

  const loadAll = useCallback(async () => {
    try {
      const [dash, sched, crs, stu, att, asn, resPayload, mat, ann, prof] =
        await Promise.all([
          apiFetch<TeacherDashboard>('/api/portal/teacher/dashboard'),
          apiFetch<{ pkt: PktClock; schedules: ScheduleItem[] }>(
            '/api/portal/teacher/schedule'
          ),
          apiFetch<{ courses: TeacherCourse[] }>('/api/portal/teacher/courses'),
          apiFetch<{ students: TeacherStudentRow[] }>(
            '/api/portal/teacher/students'
          ),
          apiFetch<{
            schedules: ScheduleItem[];
            history: typeof attHistory;
          }>('/api/portal/teacher/attendance'),
          apiFetch<{
            assignments: TeacherAssignment[];
            courses: Array<{ id: number; title: string }>;
          }>('/api/portal/teacher/assignments'),
          apiFetch<typeof resData>('/api/portal/teacher/results'),
          apiFetch<{
            courses: Array<{ id: number; title: string }>;
            materials: StudyMaterialItem[];
          }>('/api/portal/teacher/materials'),
          apiFetch<{
            courses: Array<{ id: number; title: string }>;
            announcements: AnnouncementItem[];
          }>('/api/portal/teacher/announcements'),
          apiFetch<{
            profile: {
              faculty_code: string;
              specialization: string;
              additional_role: string;
              phone: string;
              bio: string;
              avatar_url: string;
            };
          }>('/api/portal/teacher/profile'),
        ]);

      setDashboard(dash);
      setSchedules(sched.schedules);
      setSchedulePkt(sched.pkt);
      setCourses(crs.courses);
      setStudents(stu.students);
      setAttSchedules(att.schedules);
      setAttHistory(att.history);
      setAssignments(asn.assignments);
      setAsnCourses(asn.courses);
      setResData(resPayload);
      setMaterials(mat.materials);
      setAnnouncements(ann.announcements);
      setUnreadCount(dash.unreadAnnouncementsCount);
      setProfileInfo(prof.profile || {});
      setPhoneInput(prof.profile?.phone || '');
      setBioInput(prof.profile?.bio || '');
      setAvatarInput(prof.profile?.avatar_url || '');

      const defaultCourseId = asn.courses[0] ? String(asn.courses[0].id) : '';
      setNewAsnCourseId((prev) => prev || defaultCourseId);
      setNewAssessCourseId((prev) => prev || defaultCourseId);
      setMatCourseId((prev) => prev || defaultCourseId);
      setAnnCourseId((prev) => prev || defaultCourseId);
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to load faculty portal.',
      });
    }
  }, [apiFetch]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const navItems: PortalNavItem[] = useMemo(
    () => [
      { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'schedule', label: 'Teaching Schedule', icon: Calendar },
      { id: 'courses', label: 'My Courses', icon: BookOpen },
      { id: 'students', label: 'My Students', icon: Users },
      { id: 'attendance', label: 'Attendance', icon: ClipboardCheck },
      { id: 'assignments', label: 'Assignments', icon: FileText },
      { id: 'results', label: 'Results & Marks', icon: Award },
      { id: 'materials', label: 'Learning Materials', icon: FolderOpen },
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

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      if (
        studentCourseFilter !== 'all' &&
        String(s.course_id) !== studentCourseFilter
      ) {
        return false;
      }
      if (studentSearch.trim()) {
        const q = studentSearch.toLowerCase();
        return (
          s.full_name.toLowerCase().includes(q) ||
          s.student_code.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [students, studentCourseFilter, studentSearch]);

  const selectedAssessObj = useMemo(
    () => resData.assessments.find((a) => String(a.id) === markAssessId) ?? null,
    [resData.assessments, markAssessId]
  );

  const eligibleStudentsForAssessment = useMemo(() => {
    if (!selectedAssessObj) return [];
    return resData.students.filter(
      (s) => s.course_id === selectedAssessObj.course_id
    );
  }, [resData.students, selectedAssessObj]);

  async function handleSaveAttendance(e: FormEvent) {
    e.preventDefault();
    if (!selectedScheduleId || rosterEntries.length === 0) return;
    setBanner(null);
    try {
      await apiFetch('/api/portal/teacher/attendance/mark', {
        method: 'POST',
        body: JSON.stringify({
          scheduleId: Number(selectedScheduleId),
          records: rosterEntries.map((r) => ({
            studentId: r.studentId,
            status: r.status,
            remarks: r.remarks,
          })),
        }),
      });
      setBanner({ type: 'ok', text: 'Class attendance saved successfully.' });
      await loadAll();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save attendance.',
      });
    }
  }

  async function handleCreateAssignment(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    try {
      let attachmentUrl = '';
      let attachmentName = '';
      if (newAsnFile) {
        const up = await uploadPortalFile(newAsnFile, 'file');
        attachmentUrl = up.url;
        attachmentName = up.fileName;
      }
      await apiFetch('/api/portal/teacher/assignments', {
        method: 'POST',
        body: JSON.stringify({
          courseId: Number(newAsnCourseId),
          title: newAsnTitle,
          description: newAsnDesc,
          deadline: newAsnDeadline,
          attachmentUrl,
          attachmentName,
        }),
      });
      setNewAsnTitle('');
      setNewAsnDesc('');
      setNewAsnDeadline('');
      setNewAsnFile(null);
      setBanner({ type: 'ok', text: 'Assignment created for your course.' });
      await loadAll();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to create assignment.',
      });
    }
  }

  async function openSubmissionsDrawer(asn: TeacherAssignment) {
    setActiveSubmissionsAsn(asn);
    try {
      const data = await apiFetch<{ submissions: SubmissionItem[] }>(
        `/api/portal/teacher/assignments/${asn.id}/submissions`
      );
      setSubmissionsList(data.submissions);
      const drafts: Record<number, string> = {};
      for (const s of data.submissions) {
        drafts[s.id] = s.feedback || '';
      }
      setFeedbackDrafts(drafts);
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to load submissions.',
      });
    }
  }

  async function handleReviewSubmission(subId: number) {
    try {
      await apiFetch(`/api/portal/teacher/submissions/${subId}/review`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: 'Reviewed',
          feedback: feedbackDrafts[subId] || '',
        }),
      });
      if (activeSubmissionsAsn) {
        await openSubmissionsDrawer(activeSubmissionsAsn);
      }
      setBanner({ type: 'ok', text: 'Submission marked as reviewed.' });
      await loadAll();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to review submission.',
      });
    }
  }

  async function handleCreateAssessment(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    try {
      await apiFetch('/api/portal/teacher/assessments', {
        method: 'POST',
        body: JSON.stringify({
          courseId: Number(newAssessCourseId),
          title: newAssessTitle,
          assessmentType: newAssessType,
          totalMarks: Number(newAssessMax),
          assessmentDate: newAssessDate,
        }),
      });
      setNewAssessTitle('');
      setNewAssessDate('');
      setBanner({ type: 'ok', text: 'Assessment created.' });
      await loadAll();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to create assessment.',
      });
    }
  }

  async function handleSaveResult(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    try {
      await apiFetch('/api/portal/teacher/results', {
        method: 'POST',
        body: JSON.stringify({
          assessmentId: Number(markAssessId),
          studentId: Number(markStudentId),
          obtainedMarks: Number(markObtained),
          grade: markGrade,
          feedback: markFeedback,
          isPublished: markPublish,
        }),
      });
      setMarkObtained('');
      setMarkGrade('');
      setMarkFeedback('');
      setBanner({ type: 'ok', text: 'Student marks saved.' });
      await loadAll();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save marks.',
      });
    }
  }

  async function handleUploadMaterial(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    try {
      let fileUrl = '';
      let fileName = '';
      if (matFile) {
        const up = await uploadPortalFile(matFile, 'file');
        fileUrl = up.url;
        fileName = up.fileName;
      }
      await apiFetch('/api/portal/teacher/materials', {
        method: 'POST',
        body: JSON.stringify({
          courseId: Number(matCourseId),
          title: matTitle,
          description: matDesc,
          materialType: matType,
          fileUrl,
          fileName,
          externalUrl: matUrl,
        }),
      });
      setMatTitle('');
      setMatDesc('');
      setMatFile(null);
      setMatUrl('');
      setBanner({ type: 'ok', text: 'Study material uploaded.' });
      await loadAll();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to upload material.',
      });
    }
  }

  async function handleDeleteMaterial(id: number) {
    try {
      await apiFetch(`/api/portal/teacher/materials/${id}`, { method: 'DELETE' });
      setBanner({ type: 'ok', text: 'Study material removed.' });
      await loadAll();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Delete failed.',
      });
    }
  }

  async function handlePublishAnnouncement(e: FormEvent) {
    e.preventDefault();
    setBanner(null);
    try {
      await apiFetch('/api/portal/teacher/announcements', {
        method: 'POST',
        body: JSON.stringify({
          courseId: Number(annCourseId),
          title: annTitle,
          content: annContent,
          category: 'teacher',
          isImportant: annImportant,
        }),
      });
      setAnnTitle('');
      setAnnContent('');
      setAnnImportant(false);
      setBanner({ type: 'ok', text: 'Course announcement published.' });
      await loadAll();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to publish announcement.',
      });
    }
  }

  async function handleUpdateCourseProgress(courseId: number, progress: number) {
    try {
      await apiFetch(`/api/portal/teacher/courses/${courseId}/progress`, {
        method: 'PATCH',
        body: JSON.stringify({ progressPercent: progress }),
      });
      setBanner({ type: 'ok', text: 'Course progress updated.' });
      await loadAll();
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Update failed.',
      });
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    try {
      await apiFetch('/api/portal/teacher/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          phone: phoneInput,
          bio: bioInput,
          avatarUrl: avatarInput,
        }),
      });
      await refreshMe();
      setBanner({ type: 'ok', text: 'Faculty profile updated.' });
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to save profile.',
      });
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
        text: err instanceof Error ? err.message : 'Password change failed.',
      });
    }
  }

  return (
    <PortalLayout
      portalTitle="Teacher / Faculty Portal"
      portalSubtitle={user?.facultyCode || 'IDH Faculty'}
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

      {/* 1. OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-[#080808] text-white p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div>
              <span className="inline-block rounded-md bg-[#414340]/40 border border-[#B8B8B5]/40 px-2.5 py-0.5 text-[11px] font-bold text-[#B8B8B5] uppercase tracking-wider">
                {user?.facultyCode || 'Faculty'} ·{' '}
                {user?.specialization || 'Instructor'}
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-bold mt-2">
                Welcome, {user?.fullName}
              </h2>
              <p className="text-xs sm:text-sm text-[#B8B8B5] mt-1">
                Manage your assigned courses, PKT class timetable, attendance,
                assignment reviews, and student marks.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 shrink-0">
              <div className="rounded-xl bg-[#080808] border border-white/10 px-4 py-3 text-center">
                <p className="text-[11px] text-[#B8B8B5]">Courses</p>
                <p className="font-display text-2xl font-bold tabular-nums">
                  {dashboard?.courses.length ?? 0}
                </p>
              </div>
              <div className="rounded-xl bg-[#080808] border border-white/10 px-4 py-3 text-center">
                <p className="text-[11px] text-[#B8B8B5]">Students</p>
                <p className="font-display text-2xl font-bold tabular-nums">
                  {dashboard?.totalAssignedStudents ?? 0}
                </p>
              </div>
              <div className="rounded-xl bg-[#080808] border border-white/10 px-4 py-3 text-center">
                <p className="text-[11px] text-[#B8B8B5]">To Review</p>
                <p className="font-display text-2xl font-bold text-white tabular-nums">
                  {dashboard?.pendingAssignmentsCount ?? 0}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#080808]">
                  Today&apos;s & Upcoming Classes
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('schedule')}
                  className="text-xs font-semibold text-[#414340] hover:underline"
                >
                  Open Schedule →
                </button>
              </div>
              {dashboard?.upcomingClasses.length ? (
                <div className="space-y-2.5">
                  {dashboard.upcomingClasses.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-lg bg-[#F5F5F3] border border-[#B8B8B5]/60 p-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#080808] truncate">
                          {c.course_title} — {c.title}
                        </p>
                        <p className="text-xs text-[#414340] tabular-nums">
                          {c.class_date} · {formatTime12h(c.start_time)} –{' '}
                          {formatTime12h(c.end_time)} PKT · {c.student_group}
                        </p>
                      </div>
                      {c.zoom_link && (
                        <a
                          href={c.zoom_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-[#414340] px-3 py-1.5 text-xs font-semibold text-white shrink-0"
                        >
                          <Video className="h-3.5 w-3.5" />
                          <span>Join</span>
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#414340] py-6 text-center">
                  No upcoming scheduled sessions yet.
                </p>
              )}
            </div>

            <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#080808]">
                  Assigned Courses
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('courses')}
                  className="text-xs font-semibold text-[#414340] hover:underline"
                >
                  Manage Courses →
                </button>
              </div>
              {dashboard?.courses.map((c) => (
                <div
                  key={c.id}
                  className="rounded-lg bg-[#F5F5F3] border border-[#B8B8B5]/60 p-3 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-[#080808]">{c.title}</p>
                    <p className="text-xs text-[#414340]">{c.category}</p>
                  </div>
                  <div className="text-right text-xs">
                    <p className="font-bold text-[#414340] tabular-nums">
                      {c.student_count} student(s)
                    </p>
                    <p className="text-[#414340] tabular-nums">
                      {c.progress_percent}% complete
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. TEACHING SCHEDULE */}
      {activeTab === 'schedule' && (
        <TimetableView
          schedules={schedules}
          pkt={schedulePkt}
          role="teacher"
          emptyMessage="No teaching sessions scheduled for you yet."
        />
      )}

      {/* 3. MY COURSES */}
      {activeTab === 'courses' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {courses.map((course) => (
            <div
              key={course.id}
              className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="rounded bg-[#F5F5F3] px-2 py-0.5 text-[11px] font-bold text-[#414340]">
                    {course.category}
                  </span>
                  <h3 className="font-display text-lg font-bold text-[#080808] mt-1">
                    {course.title}
                  </h3>
                </div>
                <span className="rounded-md bg-[#080808] px-2.5 py-1 text-xs font-bold text-white tabular-nums">
                  {course.student_count} Enrolled
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#414340]">
                {course.short_description}
              </p>

              <div className="rounded-lg bg-[#F5F5F3] border border-[#B8B8B5]/60 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Course Completion Progress</span>
                  <span className="text-[#414340] tabular-nums">
                    {course.progress_percent}%
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    defaultValue={course.progress_percent}
                    onMouseUp={(e) =>
                      void handleUpdateCourseProgress(
                        course.id,
                        Number((e.target as HTMLInputElement).value)
                      )
                    }
                    onTouchEnd={(e) =>
                      void handleUpdateCourseProgress(
                        course.id,
                        Number((e.target as HTMLInputElement).value)
                      )
                    }
                    className="flex-1 accent-[#414340]"
                  />
                </div>
              </div>

              <div className="text-xs text-[#414340]">
                <p className="font-bold text-[#080808] mb-1">
                  Enrolled Roster ({course.students.length})
                </p>
                {course.students.length === 0 ? (
                  <p className="text-[#414340]">No students enrolled yet.</p>
                ) : (
                  <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 border border-[#B8B8B5]/60 rounded-lg bg-white">
                    {course.students.map((s) => (
                      <div
                        key={s.student_id}
                        className="px-3 py-1.5 flex items-center justify-between"
                      >
                        <span className="font-medium text-[#080808]">
                          {s.full_name}
                        </span>
                        <span className="text-[#414340] tabular-nums">
                          {s.student_code} · {s.student_group}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. MY STUDENTS */}
      {activeTab === 'students' && (
        <div className="space-y-4">
          <div className="rounded-xl bg-white border border-[#B8B8B5]/60 p-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-[#414340] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Search student name, ID, or email..."
                className="w-full rounded-lg border border-[#B8B8B5]/60 bg-[#F5F5F3] pl-9 pr-3 py-2 text-xs sm:text-sm"
              />
            </div>
            <select
              value={studentCourseFilter}
              onChange={(e) => setStudentCourseFilter(e.target.value)}
              className="rounded-lg border border-[#B8B8B5]/60 bg-[#F5F5F3] px-3 py-2 text-xs sm:text-sm font-medium"
            >
              <option value="all">All Assigned Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl bg-white border border-[#B8B8B5]/60 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#080808] text-white">
                  <th className="px-4 py-3 font-semibold">Student ID</th>
                  <th className="px-4 py-3 font-semibold">Name & Email</th>
                  <th className="px-4 py-3 font-semibold">Course & Batch</th>
                  <th className="px-4 py-3 font-semibold">Attendance</th>
                  <th className="px-4 py-3 font-semibold">Submissions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[#414340]">
                      No students assigned yet.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((s) => {
                    const attPct =
                      s.total_classes > 0
                        ? Math.round((s.attended_classes / s.total_classes) * 100)
                        : 0;
                    return (
                      <tr key={s.enrollment_id} className="hover:bg-[#F5F5F3]">
                        <td className="px-4 py-3 font-bold text-[#080808] tabular-nums">
                          {s.student_code}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#080808]">
                            {s.full_name}
                          </p>
                          <p className="text-xs text-[#414340]">{s.email}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-[#080808]">
                            {s.course_title}
                          </p>
                          <p className="text-xs text-[#414340]">{s.student_group}</p>
                        </td>
                        <td className="px-4 py-3 tabular-nums font-semibold text-[#414340]">
                          {attPct}% ({s.attended_classes}/{s.total_classes})
                        </td>
                        <td className="px-4 py-3 tabular-nums text-[#080808]">
                          {s.submitted_assignments} / {s.total_assignments}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. ATTENDANCE */}
      {activeTab === 'attendance' && (
        <div className="space-y-6">
          <form
            onSubmit={handleSaveAttendance}
            className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-[#080808]">
                  Mark Class Attendance
                </h3>
                <p className="text-xs text-[#414340]">
                  Select a scheduled class session to load enrolled students.
                </p>
              </div>
              <select
                value={selectedScheduleId}
                onChange={(e) => {
                  setSelectedScheduleId(e.target.value);
                  void loadRoster(e.target.value);
                }}
                className="rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-xs sm:text-sm font-medium min-w-[260px]"
              >
                <option value="">-- Choose Scheduled Session --</option>
                {attSchedules.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.class_date} · {s.course_title} — {s.title} ({s.student_group})
                  </option>
                ))}
              </select>
            </div>

            {selectedScheduleId && rosterEntries.length > 0 ? (
              <>
                <div className="overflow-x-auto border border-[#B8B8B5]/60 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-[#080808] text-white">
                        <th className="px-4 py-2.5">Student</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {rosterEntries.map((entry, idx) => (
                        <tr key={entry.studentId}>
                          <td className="px-4 py-2.5">
                            <p className="font-semibold text-[#080808]">
                              {entry.fullName}
                            </p>
                            <p className="text-xs text-[#414340] tabular-nums">
                              {entry.studentCode}
                            </p>
                          </td>
                          <td className="px-4 py-2.5">
                            <div className="flex gap-1.5">
                              {(['Present', 'Absent', 'Late'] as const).map((st) => (
                                <button
                                  key={st}
                                  type="button"
                                  onClick={() => {
                                    setRosterEntries((prev) =>
                                      prev.map((item, i) =>
                                        i === idx ? { ...item, status: st } : item
                                      )
                                    );
                                  }}
                                  className={`rounded-md px-2.5 py-1 text-xs font-semibold border transition-colors ${
                                    entry.status === st
                                      ? st === 'Present'
                                        ? 'bg-emerald-600 border-emerald-600 text-white'
                                        : st === 'Late'
                                          ? 'bg-amber-500 border-amber-500 text-white'
                                          : 'bg-red-600 border-red-600 text-white'
                                      : 'bg-white border-[#B8B8B5] text-[#080808]'
                                  }`}
                                >
                                  {st}
                                </button>
                              ))}
                            </div>
                          </td>
                          <td className="px-4 py-2.5">
                            <input
                              type="text"
                              value={entry.remarks}
                              onChange={(e) => {
                                const val = e.target.value;
                                setRosterEntries((prev) =>
                                  prev.map((item, i) =>
                                    i === idx ? { ...item, remarks: val } : item
                                  )
                                );
                              }}
                              placeholder="Optional note..."
                              className="w-full rounded border border-[#B8B8B5]/60 bg-[#F5F5F3] px-2.5 py-1 text-xs"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#080808] px-4 py-2 text-xs font-semibold text-white hover:bg-[#414340]"
                  >
                    <Save className="h-4 w-4" />
                    <span>Save Class Attendance</span>
                  </button>
                </div>
              </>
            ) : selectedScheduleId ? (
              <p className="text-xs text-[#414340] py-4 text-center">
                No enrolled students found for this scheduled group.
              </p>
            ) : null}
          </form>

          <div className="rounded-xl bg-white border border-[#B8B8B5]/60 overflow-x-auto">
            <div className="px-4 py-3 border-b border-[#B8B8B5]/60 font-display text-sm font-bold text-[#080808]">
              Recent Attendance History
            </div>
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#F5F5F3] text-[#080808] border-b border-[#B8B8B5]/60">
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Course</th>
                  <th className="px-4 py-2.5">Student</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {attHistory.map((h) => (
                  <tr key={h.id}>
                    <td className="px-4 py-2.5 tabular-nums">{h.attendance_date}</td>
                    <td className="px-4 py-2.5 font-medium">{h.course_title}</td>
                    <td className="px-4 py-2.5">
                      {h.student_name} ({h.student_code})
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-semibold ${
                          h.status === 'Present'
                            ? 'bg-emerald-100 text-emerald-800'
                            : h.status === 'Late'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {h.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-[#414340]">
                      {h.remarks || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. ASSIGNMENTS */}
      {activeTab === 'assignments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateAssignment}
            className="lg:col-span-4 rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-3 h-fit"
          >
            <h3 className="font-display text-base font-bold text-[#080808] flex items-center gap-2">
              <Plus className="h-4 w-4 text-[#414340]" />
              <span>Create Assignment</span>
            </h3>
            <div>
              <label className="block text-xs font-semibold mb-1">Course</label>
              <select
                required
                value={newAsnCourseId}
                onChange={(e) => setNewAsnCourseId(e.target.value)}
                className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-xs sm:text-sm"
              >
                {asnCourses.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Title</label>
              <input
                type="text"
                required
                value={newAsnTitle}
                onChange={(e) => setNewAsnTitle(e.target.value)}
                className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Deadline</label>
              <input
                type="date"
                required
                value={newAsnDeadline}
                onChange={(e) => setNewAsnDeadline(e.target.value)}
                className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Instructions / Description
              </label>
              <textarea
                rows={3}
                value={newAsnDesc}
                onChange={(e) => setNewAsnDesc(e.target.value)}
                className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Attachment (optional)
              </label>
              <input
                type="file"
                onChange={(e) => setNewAsnFile(e.target.files?.[0] ?? null)}
                className="w-full text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#080808] py-2.5 text-xs font-semibold text-white hover:bg-[#414340]"
            >
              Publish Assignment
            </button>
          </form>

          <div className="lg:col-span-8 space-y-4">
            {assignments.map((a) => (
              <div
                key={a.id}
                className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <span className="rounded bg-[#F5F5F3] px-2 py-0.5 text-[11px] font-bold text-[#414340]">
                    {a.course_title}
                  </span>
                  <h4 className="font-display text-base font-bold text-[#080808]">
                    {a.title}
                  </h4>
                  <p className="text-xs text-[#414340] tabular-nums">
                    Due: {a.deadline} · Submissions: {a.submission_count} ·
                    Reviewed: {a.reviewed_count}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void openSubmissionsDrawer(a)}
                  className="rounded-lg bg-[#080808] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#414340] shrink-0"
                >
                  Inspect Submissions ({a.submission_count})
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. RESULTS & MARKS */}
      {activeTab === 'results' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={handleCreateAssessment}
              className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-3"
            >
              <h3 className="font-display text-base font-bold text-[#080808]">
                1. Create Assessment / Exam
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Course</label>
                  <select
                    required
                    value={newAssessCourseId}
                    onChange={(e) => setNewAssessCourseId(e.target.value)}
                    className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-xs sm:text-sm"
                  >
                    {resData.courses.map((c) => (
                      <option key={c.id} value={String(c.id)}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Type</label>
                  <select
                    value={newAssessType}
                    onChange={(e) => setNewAssessType(e.target.value)}
                    className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-xs sm:text-sm"
                  >
                    <option value="Quiz">Quiz</option>
                    <option value="Assignment">Assignment</option>
                    <option value="Project">Project</option>
                    <option value="Midterm Exam">Midterm Exam</option>
                    <option value="Final Assessment">Final Assessment</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Assessment Title
                </label>
                <input
                  type="text"
                  required
                  value={newAssessTitle}
                  onChange={(e) => setNewAssessTitle(e.target.value)}
                  placeholder="e.g. Module 2 Practical Evaluation"
                  className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Total Marks
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={newAssessMax}
                    onChange={(e) => setNewAssessMax(e.target.value)}
                    className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Date</label>
                  <input
                    type="date"
                    value={newAssessDate}
                    onChange={(e) => setNewAssessDate(e.target.value)}
                    className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#080808] px-4 py-2 text-xs font-semibold text-white hover:bg-[#414340]"
              >
                Create Assessment
              </button>
            </form>

            <form
              onSubmit={handleSaveResult}
              className="rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-3"
            >
              <h3 className="font-display text-base font-bold text-[#080808]">
                2. Enter / Update Student Marks
              </h3>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Select Assessment
                </label>
                <select
                  required
                  value={markAssessId}
                  onChange={(e) => {
                    setMarkAssessId(e.target.value);
                    setMarkStudentId('');
                  }}
                  className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-xs sm:text-sm"
                >
                  <option value="">-- Choose Assessment --</option>
                  {resData.assessments.map((a) => (
                    <option key={a.id} value={String(a.id)}>
                      {a.course_title}: {a.title} (/{a.total_marks})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Select Enrolled Student
                </label>
                <select
                  required
                  value={markStudentId}
                  onChange={(e) => setMarkStudentId(e.target.value)}
                  className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-xs sm:text-sm"
                >
                  <option value="">-- Choose Student --</option>
                  {eligibleStudentsForAssessment.map((s) => (
                    <option key={s.student_id} value={String(s.student_id)}>
                      {s.full_name} ({s.student_code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Obtained Marks
                    {selectedAssessObj ? ` (max ${selectedAssessObj.total_marks})` : ''}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={selectedAssessObj?.total_marks ?? 1000}
                    required
                    value={markObtained}
                    onChange={(e) => setMarkObtained(e.target.value)}
                    className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    Grade (auto if blank)
                  </label>
                  <input
                    type="text"
                    value={markGrade}
                    onChange={(e) => setMarkGrade(e.target.value)}
                    placeholder="e.g. A"
                    className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Teacher Feedback
                </label>
                <input
                  type="text"
                  value={markFeedback}
                  onChange={(e) => setMarkFeedback(e.target.value)}
                  placeholder="Optional remarks..."
                  className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
                />
              </div>
              {permissions.teacher_can_publish_results === 'true' && (
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#080808]">
                  <input
                    type="checkbox"
                    checked={markPublish}
                    onChange={(e) => setMarkPublish(e.target.checked)}
                    className="h-4 w-4"
                  />
                  <span>Publish directly to student portal</span>
                </label>
              )}
              <div>
                <button
                  type="submit"
                  className="rounded-lg bg-[#080808] px-4 py-2 text-xs font-semibold text-white hover:bg-[#414340]"
                >
                  Save Student Marks
                </button>
              </div>
            </form>
          </div>

          <div className="rounded-xl bg-white border border-[#B8B8B5]/60 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#080808] text-white">
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Assessment</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Marks</th>
                  <th className="px-4 py-3">Grade</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {resData.results.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 font-medium">{r.course_title}</td>
                    <td className="px-4 py-3">{r.assessment_title}</td>
                    <td className="px-4 py-3">
                      {r.student_name} ({r.student_code})
                    </td>
                    <td className="px-4 py-3 font-bold tabular-nums text-[#414340]">
                      {r.obtained_marks} / {r.total_marks}
                    </td>
                    <td className="px-4 py-3 font-bold">{r.grade}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-semibold ${
                          r.is_published
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-[#B8B8B5]/40 text-[#080808]'
                        }`}
                      >
                        {r.is_published ? 'Published' : 'Draft (Admin Publishes)'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 8. LEARNING MATERIALS */}
      {activeTab === 'materials' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleUploadMaterial}
            className="lg:col-span-4 rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-3 h-fit"
          >
            <h3 className="font-display text-base font-bold text-[#080808]">
              Upload Course Material
            </h3>
            <div>
              <label className="block text-xs font-semibold mb-1">Course</label>
              <select
                required
                value={matCourseId}
                onChange={(e) => setMatCourseId(e.target.value)}
                className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-xs sm:text-sm"
              >
                {courses.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Title</label>
              <input
                type="text"
                required
                value={matTitle}
                onChange={(e) => setMatTitle(e.target.value)}
                className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Type</label>
              <select
                value={matType}
                onChange={(e) =>
                  setMatType(e.target.value as StudyMaterialItem['material_type'])
                }
                className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-xs sm:text-sm"
              >
                <option value="PDF">PDF</option>
                <option value="Document">Document</option>
                <option value="Presentation">Presentation</option>
                <option value="Recording">Recording</option>
                <option value="Link">Link</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Description</label>
              <textarea
                rows={2}
                value={matDesc}
                onChange={(e) => setMatDesc(e.target.value)}
                className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Upload File (max 10MB)
              </label>
              <input
                type="file"
                onChange={(e) => setMatFile(e.target.files?.[0] ?? null)}
                className="w-full text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Or External Resource URL
              </label>
              <input
                type="url"
                value={matUrl}
                onChange={(e) => setMatUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#080808] py-2.5 text-xs font-semibold text-white hover:bg-[#414340]"
            >
              Publish Material
            </button>
          </form>

          <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4 h-fit">
            {materials.map((m) => (
              <div
                key={m.id}
                className="rounded-xl bg-white border border-[#B8B8B5]/60 p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-[#F5F5F3] px-2 py-0.5 text-[11px] font-bold text-[#414340]">
                      {m.material_type}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleDeleteMaterial(m.id)}
                      className="text-red-600 hover:text-red-800 p-1"
                      title="Delete material"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <h4 className="font-display text-sm font-bold text-[#080808] mt-2">
                    {m.title}
                  </h4>
                  <p className="text-xs text-[#414340] mt-0.5">{m.course_title}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  {m.file_url ? (
                    <button
                      type="button"
                      onClick={() =>
                        void downloadProtectedFile(
                          m.file_url,
                          m.file_name || m.title
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#414340] hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download File</span>
                    </button>
                  ) : m.external_url ? (
                    <a
                      href={m.external_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#414340] hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Open Link</span>
                    </a>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 9. ANNOUNCEMENTS */}
      {activeTab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handlePublishAnnouncement}
            className="lg:col-span-4 rounded-xl bg-white border border-[#B8B8B5]/60 p-5 space-y-3 h-fit"
          >
            <h3 className="font-display text-base font-bold text-[#080808]">
              Publish Course Announcement
            </h3>
            <div>
              <label className="block text-xs font-semibold mb-1">Course</label>
              <select
                required
                value={annCourseId}
                onChange={(e) => setAnnCourseId(e.target.value)}
                className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-xs sm:text-sm"
              >
                {courses.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Title</label>
              <input
                type="text"
                required
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Message</label>
              <textarea
                rows={4}
                required
                value={annContent}
                onChange={(e) => setAnnContent(e.target.value)}
                className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#080808]">
              <input
                type="checkbox"
                checked={annImportant}
                onChange={(e) => setAnnImportant(e.target.checked)}
                className="h-4 w-4"
              />
              <span>Mark as Important Announcement</span>
            </label>
            <button
              type="submit"
              className="w-full rounded-lg bg-[#080808] py-2.5 text-xs font-semibold text-white hover:bg-[#414340]"
            >
              Send to Enrolled Students
            </button>
          </form>

          <div className="lg:col-span-8 space-y-3">
            {announcements.map((a) => (
              <div
                key={a.id}
                className="rounded-xl bg-white border border-[#B8B8B5]/60 p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#414340] uppercase">
                    {a.course_title || a.target_scope}
                  </span>
                  {!a.is_read && (
                    <button
                      type="button"
                      onClick={async () => {
                        await apiFetch(
                          `/api/portal/teacher/announcements/${a.id}/read`,
                          { method: 'POST' }
                        );
                        await loadAll();
                      }}
                      className="text-xs font-semibold text-[#414340] hover:underline"
                    >
                      Mark read
                    </button>
                  )}
                </div>
                <h4 className="font-display text-base font-bold text-[#080808]">
                  {a.title}
                </h4>
                <p className="text-xs sm:text-sm text-[#080808] whitespace-pre-line">
                  {a.content}
                </p>
                <p className="text-[11px] text-[#414340]">
                  {a.author_name} · {a.publish_at}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 10. PROFILE */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-xl bg-white border border-[#B8B8B5]/60 p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-[#080808]">
              Faculty Profile
            </h3>
            <div className="flex items-center gap-4">
              {avatarInput ? (
                <img
                  src={avatarInput}
                  alt={user?.fullName || 'Teacher'}
                  referrerPolicy="no-referrer"
                  className="h-16 w-16 rounded-full object-cover border border-[#B8B8B5]/60"
                />
              ) : (
                <div className="h-16 w-16 rounded-full bg-[#080808] text-white flex items-center justify-center font-display text-xl font-bold">
                  {user?.fullName?.charAt(0).toUpperCase()}
                </div>
              )}
              <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-1.5 text-xs font-semibold text-[#080808]">
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Photo</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      const up = await uploadPortalFile(f, 'avatar');
                      setAvatarInput(up.url);
                      await apiFetch('/api/portal/teacher/profile', {
                        method: 'PATCH',
                        body: JSON.stringify({ avatarUrl: up.url }),
                      });
                      await refreshMe();
                      setBanner({ type: 'ok', text: 'Avatar updated.' });
                    }
                  }}
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-[#F5F5F3] border border-[#B8B8B5]/60 p-3">
                <p className="text-[#414340]">Faculty Code</p>
                <p className="font-bold text-[#080808]">
                  {profileInfo.faculty_code}
                </p>
              </div>
              <div className="rounded-lg bg-[#F5F5F3] border border-[#B8B8B5]/60 p-3">
                <p className="text-[#414340]">Specialization</p>
                <p className="font-bold text-[#080808]">
                  {profileInfo.specialization}
                </p>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Phone</label>
              <input
                type="text"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Faculty Bio</label>
              <textarea
                rows={3}
                value={bioInput}
                onChange={(e) => setBioInput(e.target.value)}
                className="w-full rounded-lg border border-[#B8B8B5] bg-[#F5F5F3] px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-[#080808] px-4 py-2 text-xs font-semibold text-white hover:bg-[#414340]"
            >
              Save Profile
            </button>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="rounded-xl bg-white border border-[#B8B8B5]/60 p-6 space-y-4 h-fit"
          >
            <h3 className="font-display text-lg font-bold text-[#080808]">
              Change Password
            </h3>
            <div>
              <label className="block text-xs font-semibold mb-1">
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
              <label className="block text-xs font-semibold mb-1">
                New Password (min 8 chars)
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
              <label className="block text-xs font-semibold mb-1">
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
        </div>
      )}

      {/* Assignment Submissions Review Modal */}
      {activeSubmissionsAsn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080808]/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-xl bg-white border border-[#B8B8B5]/60 shadow-2xl overflow-hidden">
            <div className="bg-[#080808] px-5 py-4 text-white flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold">
                  Submissions: {activeSubmissionsAsn.title}
                </h3>
                <p className="text-xs text-[#B8B8B5]">
                  {activeSubmissionsAsn.course_title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveSubmissionsAsn(null)}
                className="text-xs font-semibold text-[#B8B8B5] hover:text-white"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {submissionsList.length === 0 ? (
                <p className="text-sm text-[#414340] text-center py-8">
                  No students have submitted this assignment yet.
                </p>
              ) : (
                submissionsList.map((sub) => (
                  <div
                    key={sub.id}
                    className="rounded-xl border border-[#B8B8B5]/60 bg-[#F5F5F3] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-sm text-[#080808]">
                          {sub.student_name}{' '}
                          <span className="text-xs text-[#414340] font-normal">
                            ({sub.student_code})
                          </span>
                        </p>
                        <p className="text-xs text-[#414340]">
                          Submitted: {sub.submitted_at}
                        </p>
                      </div>
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-semibold ${
                          sub.status === 'Reviewed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-[#F5F5F3] border border-[#B8B8B5] text-[#080808]'
                        }`}
                      >
                        {sub.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {sub.file_url && (
                        <button
                          type="button"
                          onClick={() =>
                            void downloadProtectedFile(
                              sub.file_url,
                              sub.file_name || 'student-submission'
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-[#B8B8B5] px-3 py-1.5 text-xs font-semibold text-[#080808]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>{sub.file_name || 'Download Submission'}</span>
                        </button>
                      )}
                      {sub.submission_link && (
                        <a
                          href={sub.submission_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-[#B8B8B5] px-3 py-1.5 text-xs font-semibold text-[#414340]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          <span>Open Submitted Link</span>
                        </a>
                      )}
                    </div>

                    {sub.notes && (
                      <p className="text-xs text-[#414340] bg-white rounded p-2 border border-[#B8B8B5]/60">
                        Student Note: {sub.notes}
                      </p>
                    )}

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={feedbackDrafts[sub.id] ?? ''}
                        onChange={(e) =>
                          setFeedbackDrafts((prev) => ({
                            ...prev,
                            [sub.id]: e.target.value,
                          }))
                        }
                        placeholder="Add review feedback for student..."
                        className="flex-1 rounded-lg border border-[#B8B8B5] bg-white px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => void handleReviewSubmission(sub.id)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#080808] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#414340]"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Save & Mark Reviewed</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </PortalLayout>
  );
}
