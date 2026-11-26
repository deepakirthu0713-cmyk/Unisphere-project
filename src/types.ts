export type UserRole = 'student' | 'faculty';

export interface UserProfile {
  id: string;
  name: string;
  role: UserRole;
  roleTitle: string;
  email: string;
  avatar: string;
  department: string;
  regNumber?: string;
  semester?: number;
  section?: string;
  phone: string;
}

export interface SubjectGrade {
  code: string;
  name: string;
  credits: number;
  internalMarks: number; // out of 40
  externalMarks: number; // out of 60
  total: number;
  grade: 'O' | 'A+' | 'A' | 'B+' | 'B' | 'C' | 'F';
  gradePoint: number;
  status: 'Passed' | 'Pending';
}

export interface SemesterResult {
  semester: number;
  sgpa: number;
  cgpa: number;
  totalCredits: number;
  earnedCredits: number;
  status: 'Pass' | 'Dean List' | 'Pending';
  subjects: SubjectGrade[];
}

export interface GradeRecord {
  id: string;
  studentUid: string;
  authorId: string;
  rollNo: string;
  studentName: string;
  semester: number;
  subjectCode: string;
  subjectName: string;
  credits: number;
  internalMarks: number;
  externalMarks: number;
  total: number;
  grade: 'O' | 'A+' | 'A' | 'B+' | 'B' | 'C' | 'F';
  gradePoint: number;
  status: 'Passed' | 'Pending';
}

export interface ExamScheduleItem {
  id: string;
  authorId?: string;
  subjectCode: string;
  subjectName: string;
  date: string;
  time: string;
  duration: string;
  hall: string;
  seatNumber: string;
  type: 'Mid-Term' | 'End-Semester' | 'Practical / Lab';
}

export interface AttendanceSubject {
  code: string;
  name: string;
  faculty: string;
  totalClasses: number;
  attendedClasses: number;
  percentage: number;
  lastUpdated: string;
  status: 'safe' | 'warning' | 'critical';
}

export interface AttendanceRecord {
  id: string;
  studentUid: string;
  authorId: string;
  rollNo: string;
  studentName: string;
  subjectCode: string;
  subjectName: string;
  facultyName: string;
  totalClasses: number;
  attendedClasses: number;
  percentage: number;
  status: 'safe' | 'warning' | 'critical';
  lastUpdated: string;
}

export interface SubjectItem {
  id: string;
  authorId: string;
  code: string;
  name: string;
  credits: number;
  semester: number;
  department: string;
  facultyName: string;
}

export interface AttendanceSessionItem {
  id: string;
  authorId: string;
  subjectCode: string;
  date: string;
  period: string;
  presentCount: number;
  totalCount: number;
}

export interface StudentRosterItem {
  id: string;
  authorId?: string;
  studentUid: string;
  rollNo: string;
  name: string;
  avatar: string;
  department: string;
  semester: number;
  section: string;
  attendanceRate: number;
  currentStatus: 'present' | 'absent' | 'late';
}

export interface FeeItem {
  id: string;
  title: string;
  semester: number;
  amount: number;
  dueDate: string;
  paidAmount: number;
  status: 'paid' | 'pending' | 'overdue';
  category: 'Tuition' | 'Hostel' | 'Lab & Library' | 'Examination';
  receiptNo?: string;
  paidDate?: string;
  paymentMethod?: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  category: 'Urgent' | 'Academic' | 'Exam' | 'Events' | 'Fee';
  publishedDate: string;
  sender: string;
  senderRole: string;
  isPinned?: boolean;
  read?: boolean;
}

export interface CloudResource {
  id: string;
  title: string;
  subjectCode: string;
  subjectName: string;
  uploadedBy: string;
  date: string;
  fileSize: string;
  fileType: 'pdf' | 'doc' | 'zip' | 'slides';
  category: 'Lecture Notes' | 'Reference Books' | 'Lab Manual' | 'Previous Papers';
  downloadUrl?: string;
  downloadsCount: number;
}

export interface AssignmentSubmissionRecord {
  id: string;
  assignmentId: string;
  facultyId?: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  avatar: string;
  department: string;
  submittedAt: string;
  fileName: string;
  fileSize: string;
  status: 'submitted' | 'graded' | 'late';
  marksObtained?: number;
  maxMarks: number;
}

export interface Assignment {
  id: string;
  authorId?: string;
  title: string;
  subjectCode: string;
  subjectName: string;
  assignedDate: string;
  dueDate: string;
  totalMarks: number;
  obtainedMarks?: number;
  status: 'pending' | 'submitted' | 'graded' | 'late';
  submittedCount?: number;
  totalStudents?: number;
  submittedStudents?: AssignmentSubmissionRecord[];
  submittedFile?: {
    name: string;
    size: string;
    date: string;
  };
  instructions: string;
  teacherRemarks?: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  senderAvatar: string;
  content: string;
  timestamp: string;
  attachment?: {
    name: string;
    size: string;
    type: string;
  };
  isSelf?: boolean;
}

export interface ChatChannel {
  id: string;
  name: string;
  type: 'direct' | 'group' | 'faculty';
  avatar: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  membersCount?: number;
  recipientRole?: string;
  status?: 'online' | 'offline';
}

export interface PushAlert {
  id: string;
  title: string;
  message: string;
  type: 'schedule_change' | 'fee_alert' | 'urgent';
  timestamp: string;
}
