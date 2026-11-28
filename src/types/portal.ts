export type PortalRole = 'student' | 'teacher' | 'admin';

export interface PortalUser {
  userId: number;
  username: string;
  email: string;
  fullName: string;
  phone: string;
  avatarUrl: string;
  role: PortalRole;
  studentId?: number | null;
  studentCode?: string | null;
  studentGroup?: string | null;
  teacherId?: number | null;
  facultyCode?: string | null;
  specialization?: string | null;
  canEditAttendance?: boolean;
  canEditResults?: boolean;
  canManageMaterials?: boolean;
  canPublishAnnouncements?: boolean;
}

export interface PktClock {
  date: string;
  time: string;
}

export interface ScheduleItem {
  id: number;
  course_id: number;
  course_title: string;
  course_category?: string;
  teacher_id: number;
  teacher_name?: string;
  faculty_code?: string;
  student_group: string;
  title: string;
  description: string;
  class_date: string;
  day_of_week: string;
  start_time: string;
  end_time: string;
  zoom_link: string;
  status: 'Upcoming' | 'Completed' | 'Cancelled';
  isNextUpcoming?: boolean;
  canJoin?: boolean;
}

export interface AnnouncementItem {
  id: number;
  title: string;
  content: string;
  author_name: string;
  author_role: string;
  target_scope: string;
  target_course_id: number | null;
  course_title: string | null;
  target_group: string;
  category: string;
  is_important: number;
  publish_at: string;
  created_at: string;
  is_read?: number;
  reads_count?: number;
}

export interface StudyMaterialItem {
  id: number;
  course_id: number;
  course_title: string;
  title: string;
  description: string;
  material_type: 'PDF' | 'Document' | 'Presentation' | 'Recording' | 'Link';
  file_url: string;
  file_name: string;
  external_url: string;
  visibility: 'all_enrolled' | 'teachers_only' | 'course_specific';
  uploaded_by_name?: string;
  created_at: string;
}
