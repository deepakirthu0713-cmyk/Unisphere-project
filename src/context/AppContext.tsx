import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo
} from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch
} from 'firebase/firestore';
import {
  UserProfile,
  UserRole,
  FeeItem,
  Assignment,
  AssignmentSubmissionRecord,
  CloudResource,
  ChatMessage,
  ChatChannel,
  Announcement,
  PushAlert,
  StudentRosterItem,
  AttendanceRecord,
  AttendanceSubject,
  AttendanceSessionItem,
  SubjectItem,
  GradeRecord,
  SemesterResult,
  ExamScheduleItem
} from '../types';
import {
  auth,
  buildFirestoreErrorInfo,
  db,
  FirestoreConnectionState,
  googleProvider,
  OperationType,
  verifyFirestoreConnection
} from '../firebase';
import {
  computeAttendanceStatus,
  computeGradeInfo,
  ensureStudentRosterRegistration,
  ensureUserProfileInFirestore,
  isBootstrappedFaculty,
  purgeLegacyMockSeedData,
  sanitizeId,
  truncateStr
} from '../services/firestoreSeed';

export type NavigationTab =
  | 'dashboard'
  | 'grades'
  | 'attendance'
  | 'fees'
  | 'cloud'
  | 'messages'
  | 'announcements';

interface GradeUpsertInput {
  studentUid: string;
  studentName: string;
  rollNo: string;
  semester: number;
  subjectCode: string;
  subjectName: string;
  credits: number;
  internalMarks: number;
  externalMarks: number;
}

interface CreateSubjectInput {
  code: string;
  name: string;
  credits: number;
  semester: number;
  department?: string;
}

interface CreateExamScheduleInput {
  subjectCode: string;
  subjectName: string;
  date: string;
  time: string;
  duration: string;
  hall: string;
  seatNumber: string;
  type: ExamScheduleItem['type'];
}

interface CreateAssignmentInput {
  title: string;
  subjectCode: string;
  subjectName: string;
  dueDate: string;
  totalMarks: number;
  instructions: string;
}

interface CreateChannelInput {
  name: string;
  type: ChatChannel['type'];
  recipientRole?: string;
}

export interface ActionResult {
  ok: boolean;
  error?: string;
}

interface AppContextType {
  currentUser: UserProfile;
  isAuthenticated: boolean;
  authReady: boolean;
  authError: string | null;
  clearAuthError: () => void;
  connectionStatus: FirestoreConnectionState;
  retryConnection: () => Promise<void>;
  dataLoading: boolean;
  dataError: string | null;
  clearDataError: () => void;
  firebaseUser: User | null;
  isBootstrapFaculty: boolean;
  loginWithGoogle: (preferredRole?: UserRole) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  activeTab: NavigationTab;
  setActiveTab: (tab: NavigationTab) => void;
  // Subjects (Real-time Firestore)
  subjects: SubjectItem[];
  createSubject: (input: CreateSubjectInput) => Promise<ActionResult>;
  deleteSubject: (subjectId: string) => Promise<ActionResult>;
  // Attendance & Grades (Real-time Firestore)
  attendanceRecords: AttendanceRecord[];
  attendanceSubjects: AttendanceSubject[];
  attendanceSessions: AttendanceSessionItem[];
  gradeRecords: GradeRecord[];
  semesterResults: SemesterResult[];
  examSchedules: ExamScheduleItem[];
  createExamSchedule: (input: CreateExamScheduleInput) => Promise<ActionResult>;
  deleteExamSchedule: (examId: string) => Promise<ActionResult>;
  upsertGradeRecord: (input: GradeUpsertInput) => Promise<ActionResult>;
  // Fees (Firestore)
  feeItems: FeeItem[];
  payFee: (feeId: string, paymentMethod: string) => Promise<{ ok: boolean; receiptNo?: string; error?: string }>;
  // Cloud & Assignments
  assignments: Assignment[];
  createAssignment: (input: CreateAssignmentInput) => Promise<ActionResult>;
  deleteAssignment: (assignmentId: string) => Promise<ActionResult>;
  submitAssignment: (assignmentId: string, fileName: string, fileSize: string) => Promise<ActionResult>;
  gradeSubmission: (
    assignmentId: string,
    submissionId: string,
    marksObtained: number
  ) => Promise<ActionResult>;
  cloudResources: CloudResource[];
  uploadResource: (resource: Omit<CloudResource, 'id' | 'downloadsCount'>) => Promise<ActionResult>;
  deleteCloudResource: (resourceId: string) => Promise<ActionResult>;
  incrementResourceDownload: (resourceId: string) => Promise<void>;
  // Messages
  channels: ChatChannel[];
  messages: Record<string, ChatMessage[]>;
  activeChannelId: string;
  setActiveChannelId: (id: string) => void;
  createChannel: (input: CreateChannelInput) => Promise<{ ok: boolean; channelId?: string; error?: string }>;
  sendMessage: (
    channelId: string,
    content: string,
    attachment?: { name: string; size: string; type: string }
  ) => Promise<ActionResult>;
  // Announcements
  announcements: Announcement[];
  addAnnouncement: (ann: Omit<Announcement, 'id' | 'publishedDate'>) => Promise<ActionResult>;
  deleteAnnouncement: (id: string) => Promise<ActionResult>;
  markAnnouncementAsRead: (id: string) => void;
  // Student Attendance Roster for Faculty
  studentRoster: StudentRosterItem[];
  updateStudentStatus: (studentId: string, status: 'present' | 'absent' | 'late') => Promise<ActionResult>;
  markAllRoster: (status: 'present' | 'absent') => Promise<ActionResult>;
  submitAttendanceSession: (subjectCode: string, date: string, period: string) => Promise<ActionResult>;
  bulkUploadAttendance: (data: { rollNo: string; status: 'present' | 'absent' | 'late' }[]) => Promise<ActionResult>;
  // Co-faculty authorization (bootstrap faculty only)
  authorizeFacultyEmail: (email: string) => Promise<{ ok: boolean; message: string }>;
  // Notifications
  pushAlerts: PushAlert[];
  activeToast: PushAlert | null;
  dismissToast: () => void;
  requestNotificationPermission: () => Promise<boolean>;
  hasNotificationPermission: boolean;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

function getCreatedAtMillis(val: unknown): number {
  if (
    val &&
    typeof val === 'object' &&
    'toMillis' in val &&
    typeof (val as { toMillis: () => number }).toMillis === 'function'
  ) {
    return (val as { toMillis: () => number }).toMillis();
  }
  return 0;
}

const EMPTY_USER_PROFILE: UserProfile = {
  id: '',
  name: '',
  role: 'student',
  roleTitle: '',
  email: '',
  avatar: '',
  department: '',
  phone: ''
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<FirestoreConnectionState>('checking');
  const [dataLoading, setDataLoading] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [isAuthorizedSession, setIsAuthorizedSession] = useState<boolean>(false);
  const preferredRoleRef = useRef<UserRole>('student');

  const [currentUser, setCurrentUser] = useState<UserProfile>(EMPTY_USER_PROFILE);
  const [activeTab, setActiveTab] = useState<NavigationTab>('dashboard');

  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [attendanceSessions, setAttendanceSessions] = useState<AttendanceSessionItem[]>([]);
  const [feeItems, setFeeItems] = useState<FeeItem[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissionsByAssignment, setSubmissionsByAssignment] = useState<
    Record<string, AssignmentSubmissionRecord[]>
  >({});
  const [cloudResources, setCloudResources] = useState<CloudResource[]>([]);
  const [studentRoster, setStudentRoster] = useState<StudentRosterItem[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [gradeRecords, setGradeRecords] = useState<GradeRecord[]>([]);
  const [examSchedules, setExamSchedules] = useState<ExamScheduleItem[]>([]);
  const [channels, setChannels] = useState<ChatChannel[]>([]);
  const [messages, setMessages] = useState<Record<string, ChatMessage[]>>({});
  const [activeChannelId, setActiveChannelId] = useState<string>('');
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [readAnnouncementIds, setReadAnnouncementIds] = useState<Record<string, boolean>>({});

  const [pushAlerts, setPushAlerts] = useState<PushAlert[]>([]);
  const [activeToast, setActiveToast] = useState<PushAlert | null>(null);
  const [hasNotificationPermission, setHasNotificationPermission] = useState<boolean>(false);

  const knownAnnouncementIdsRef = useRef<Set<string> | null>(null);

  const isBootstrapFaculty = isBootstrappedFaculty(firebaseUser);
  const isAuthenticated = Boolean(firebaseUser && isAuthorizedSession);

  const reportFirestoreError = useCallback(
    (error: unknown, operationType: OperationType, path: string | null): string => {
      const info = buildFirestoreErrorInfo(error, operationType, path);
      console.error('Firestore Error: ', JSON.stringify(info));
      const msg = info.error.toLowerCase();
      if (msg.includes('the client is offline') || msg.includes('unavailable')) {
        setConnectionStatus('offline');
      }
      const friendly = `Firestore ${operationType} failed on "${path || 'database'}": ${info.error}`;
      setDataError(friendly);
      return friendly;
    },
    []
  );

  const clearDataError = useCallback(() => {
    setDataError(null);
  }, []);

  const retryConnection = useCallback(async () => {
    setConnectionStatus('checking');
    const state = await verifyFirestoreConnection();
    setConnectionStatus(state);
    if (state === 'connected') {
      setDataError(null);
    } else {
      setDataError('Unable to reach Cloud Firestore. Check your internet connection and retry.');
    }
  }, []);

  useEffect(() => {
    void verifyFirestoreConnection().then((state) => {
      setConnectionStatus(state);
    });
  }, []);

  const triggerPushAlert = useCallback((alert: Omit<PushAlert, 'id' | 'timestamp'>) => {
    const newAlert: PushAlert = {
      ...alert,
      id: 'alert_' + Date.now(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setPushAlerts((prev) => [newAlert, ...prev]);
    setActiveToast(newAlert);

    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      try {
        new Notification(newAlert.title, {
          body: newAlert.message,
          icon: '/favicon.ico'
        });
      } catch {
        // Safe fallback inside restricted iframes
      }
    }
  }, []);

  const dismissToast = useCallback(() => {
    setActiveToast(null);
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  // Firebase Auth State Observer
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setFirebaseUser(null);
        setCurrentUser(EMPTY_USER_PROFILE);
        setIsAuthorizedSession(false);
        setDataLoading(false);
        knownAnnouncementIdsRef.current = null;
        setSubjects([]);
        setAttendanceSessions([]);
        setFeeItems([]);
        setAssignments([]);
        setSubmissionsByAssignment({});
        setCloudResources([]);
        setStudentRoster([]);
        setAttendanceRecords([]);
        setGradeRecords([]);
        setExamSchedules([]);
        setChannels([]);
        setMessages({});
        setActiveChannelId('');
        setAnnouncements([]);
        setPushAlerts([]);
        setAuthReady(true);
        return;
      }

      setAuthReady(false);
      setDataError(null);
      try {
        const conn = await verifyFirestoreConnection();
        setConnectionStatus(conn);

        const synced = await ensureUserProfileInFirestore(user, preferredRoleRef.current);
        if (!synced.authorized) {
          setAuthError(
            synced.rejectionReason ||
              'This Google account is not authorized for Faculty Login.'
          );
          setIsAuthorizedSession(false);
          setFirebaseUser(null);
          await signOut(auth);
          setAuthReady(true);
          return;
        }

        setAuthError(null);
        setFirebaseUser(user);
        setCurrentUser({
          id: sanitizeId(user.uid),
          name: synced.displayName,
          role: synced.role,
          roleTitle: synced.roleTitle,
          email: synced.email,
          avatar: synced.avatar,
          department: synced.department,
          regNumber: synced.regNumber,
          semester: synced.semester,
          section: synced.section,
          phone: synced.phone
        });
        setActiveTab('dashboard');

        if (synced.role === 'faculty') {
          await purgeLegacyMockSeedData(user);
        } else {
          await ensureStudentRosterRegistration(user, synced);
        }
        setIsAuthorizedSession(true);
      } catch (err) {
        console.error('Error syncing Firebase user profile:', err);
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.toLowerCase().includes('offline') || msg.toLowerCase().includes('unavailable')) {
          setConnectionStatus('offline');
          setAuthError('Cloud Firestore is currently offline. Please check your network connection.');
        } else {
          setAuthError('Unable to verify account profile in Firestore. Please try signing in again.');
        }
        setIsAuthorizedSession(false);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  // Keep activeChannelId valid without triggering listener re-subscriptions
  useEffect(() => {
    if (channels.length > 0 && (!activeChannelId || !channels.some((c) => c.id === activeChannelId))) {
      setActiveChannelId(channels[0].id);
    }
  }, [channels, activeChannelId]);

  // Live Firestore Listeners (only attached when auth is ready, user exists, and role is authorized)
  useEffect(() => {
    if (!authReady || !firebaseUser || !isAuthorizedSession) return;
    const uid = sanitizeId(firebaseUser.uid);
    const bootstrapFac = isBootstrappedFaculty(firebaseUser);

    setDataLoading(true);
    const pendingInitial = new Set<string>([
      'subjects',
      'fees',
      'announcements',
      'cloudResources',
      'examSchedules',
      'assignments',
      'channels',
      'attendanceRecords',
      'gradeRecords'
    ]);
    const markSettled = (key: string) => {
      pendingInitial.delete(key);
      if (pendingInitial.size === 0) {
        setDataLoading(false);
      }
      setConnectionStatus('connected');
    };

    // 0. Subjects Listener (Campus-wide course catalog stored in Firestore)
    const subjQuery = query(collection(db, 'subjects'), where('visibility', '==', 'campus'));
    const unsubSubjects = onSnapshot(
      subjQuery,
      (snapshot) => {
        const nextSubjects: SubjectItem[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              authorId: String(data.authorId || ''),
              code: String(data.code || ''),
              name: String(data.name || ''),
              credits: Number(data.credits || 4),
              semester: Number(data.semester || 1),
              department: String(data.department || ''),
              facultyName: String(data.facultyName || '')
            };
          })
          .sort((a, b) => a.code.localeCompare(b.code));
        setSubjects(nextSubjects);
        markSettled('subjects');
      },
      (error) => {
        markSettled('subjects');
        reportFirestoreError(error, OperationType.LIST, 'subjects');
      }
    );

    // 1. User Fees Listener (Students)
    const feesQuery = query(collection(db, 'fees'), where('studentUid', '==', uid));
    const unsubFees = onSnapshot(
      feesQuery,
      (snapshot) => {
        const nextFees: FeeItem[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title || ''),
            semester: Number(data.semester || 1),
            amount: Number(data.amount || 0),
            dueDate: String(data.dueDate || ''),
            paidAmount: Number(data.paidAmount || 0),
            status: (data.status as FeeItem['status']) || 'pending',
            category: (data.category as FeeItem['category']) || 'Tuition',
            receiptNo: data.receiptNo ? String(data.receiptNo) : undefined,
            paidDate: data.paidDate ? String(data.paidDate) : undefined,
            paymentMethod: data.paymentMethod ? String(data.paymentMethod) : undefined
          };
        });
        setFeeItems(nextFees);
        markSettled('fees');
      },
      (error) => {
        markSettled('fees');
        reportFirestoreError(error, OperationType.LIST, 'fees');
      }
    );

    // 2. Announcements Listener (real-time push toast when Faculty publishes new notices)
    const annQuery = query(collection(db, 'announcements'), where('visibility', '==', 'campus'));
    const unsubAnnouncements = onSnapshot(
      annQuery,
      (snapshot) => {
        const list = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              item: {
                id: d.id,
                title: String(data.title || ''),
                content: String(data.content || ''),
                category: (data.category as Announcement['category']) || 'Academic',
                publishedDate: String(data.publishedDate || ''),
                sender: String(data.sender || ''),
                senderRole: String(data.senderRole || ''),
                isPinned: Boolean(data.isPinned),
                read: false
              } as Announcement,
              createdMs: getCreatedAtMillis(data.createdAt)
            };
          })
          .sort((a, b) => b.createdMs - a.createdMs)
          .map((entry) => entry.item);

        if (knownAnnouncementIdsRef.current === null) {
          knownAnnouncementIdsRef.current = new Set(list.map((a) => a.id));
        } else {
          for (const ann of list) {
            if (!knownAnnouncementIdsRef.current.has(ann.id)) {
              knownAnnouncementIdsRef.current.add(ann.id);
              triggerPushAlert({
                title: `New Notice: ${ann.title}`,
                message: ann.content.slice(0, 110) + (ann.content.length > 110 ? '...' : ''),
                type: ann.category === 'Urgent' ? 'urgent' : 'schedule_change'
              });
            }
          }
        }
        setAnnouncements(list);
        markSettled('announcements');
      },
      (error) => {
        markSettled('announcements');
        reportFirestoreError(error, OperationType.LIST, 'announcements');
      }
    );

    // 3. Cloud Resources Listener
    const resQuery = query(collection(db, 'cloudResources'), where('visibility', '==', 'campus'));
    const unsubResources = onSnapshot(
      resQuery,
      (snapshot) => {
        const list = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              item: {
                id: d.id,
                title: String(data.title || ''),
                subjectCode: String(data.subjectCode || ''),
                subjectName: String(data.subjectName || ''),
                uploadedBy: String(data.uploadedBy || ''),
                date: String(data.date || ''),
                fileSize: String(data.fileSize || ''),
                fileType: (data.fileType as CloudResource['fileType']) || 'pdf',
                category: (data.category as CloudResource['category']) || 'Lecture Notes',
                downloadsCount: Number(data.downloadsCount || 0)
              } as CloudResource,
              createdMs: getCreatedAtMillis(data.createdAt)
            };
          })
          .sort((a, b) => b.createdMs - a.createdMs)
          .map((entry) => entry.item);
        setCloudResources(list);
        markSettled('cloudResources');
      },
      (error) => {
        markSettled('cloudResources');
        reportFirestoreError(error, OperationType.LIST, 'cloudResources');
      }
    );

    // 4. Exam Schedules Listener
    const examQuery = query(collection(db, 'examSchedules'), where('visibility', '==', 'campus'));
    const unsubExams = onSnapshot(
      examQuery,
      (snapshot) => {
        const list = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              authorId: String(data.authorId || ''),
              subjectCode: String(data.subjectCode || ''),
              subjectName: String(data.subjectName || ''),
              date: String(data.date || ''),
              time: String(data.time || ''),
              duration: String(data.duration || ''),
              hall: String(data.hall || ''),
              seatNumber: String(data.seatNumber || ''),
              type: (data.type as ExamScheduleItem['type']) || 'End-Semester'
            } as ExamScheduleItem;
          })
          .sort((a, b) => a.date.localeCompare(b.date));
        setExamSchedules(list);
        markSettled('examSchedules');
      },
      (error) => {
        markSettled('examSchedules');
        reportFirestoreError(error, OperationType.LIST, 'examSchedules');
      }
    );

    // 5. Assignments Listener
    const asgQuery = query(collection(db, 'assignments'), where('visibility', '==', 'campus'));
    const unsubAssignments = onSnapshot(
      asgQuery,
      (snapshot) => {
        const nextAssignments: Assignment[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              authorId: String(data.authorId || ''),
              title: String(data.title || ''),
              subjectCode: String(data.subjectCode || ''),
              subjectName: String(data.subjectName || ''),
              assignedDate: String(data.assignedDate || ''),
              dueDate: String(data.dueDate || ''),
              totalMarks: Number(data.totalMarks || 25),
              status: 'pending' as const,
              submittedCount: Number(data.submittedCount || 0),
              totalStudents: Number(data.totalStudents ?? 0),
              instructions: String(data.instructions || ''),
              submittedStudents: []
            };
          })
          .sort((a, b) => b.assignedDate.localeCompare(a.assignedDate));
        setAssignments(nextAssignments);
        markSettled('assignments');
      },
      (error) => {
        markSettled('assignments');
        reportFirestoreError(error, OperationType.LIST, 'assignments');
      }
    );

    // 6. Channels Listener
    const channelsQuery = query(collection(db, 'channels'), where('visibility', '==', 'campus'));
    const unsubChannels = onSnapshot(
      channelsQuery,
      (snapshot) => {
        const nextChannels: ChatChannel[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name || ''),
            type: (data.type as ChatChannel['type']) || 'group',
            avatar: String(data.avatar || ''),
            lastMessage: String(data.lastMessage || ''),
            lastMessageTime: String(data.lastMessageTime || ''),
            unreadCount: Number(data.unreadCount || 0),
            membersCount: typeof data.membersCount === 'number' ? data.membersCount : undefined,
            recipientRole: data.recipientRole ? String(data.recipientRole) : undefined,
            status: data.status as ChatChannel['status'] | undefined
          };
        });
        setChannels(nextChannels);
        markSettled('channels');
      },
      (error) => {
        markSettled('channels');
        reportFirestoreError(error, OperationType.LIST, 'channels');
      }
    );

    // 7. Real-time Attendance Records Listener
    const attQuery =
      currentUser.role === 'faculty'
        ? bootstrapFac
          ? collection(db, 'attendanceRecords')
          : query(collection(db, 'attendanceRecords'), where('authorId', '==', uid))
        : query(collection(db, 'attendanceRecords'), where('studentUid', '==', uid));

    const unsubAttendance = onSnapshot(
      attQuery,
      (snapshot) => {
        const records: AttendanceRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            studentUid: String(data.studentUid || ''),
            authorId: String(data.authorId || ''),
            rollNo: String(data.rollNo || ''),
            studentName: String(data.studentName || ''),
            subjectCode: String(data.subjectCode || ''),
            subjectName: String(data.subjectName || ''),
            facultyName: String(data.facultyName || ''),
            totalClasses: Number(data.totalClasses || 0),
            attendedClasses: Number(data.attendedClasses || 0),
            percentage: Number(data.percentage || 0),
            status: (data.status as AttendanceRecord['status']) || 'safe',
            lastUpdated: String(data.lastUpdated || '')
          };
        });
        setAttendanceRecords(records);
        markSettled('attendanceRecords');
      },
      (error) => {
        markSettled('attendanceRecords');
        reportFirestoreError(error, OperationType.LIST, 'attendanceRecords');
      }
    );

    // 8. Real-time Grade Records Listener
    const gradeQuery =
      currentUser.role === 'faculty'
        ? bootstrapFac
          ? collection(db, 'gradeRecords')
          : query(collection(db, 'gradeRecords'), where('authorId', '==', uid))
        : query(collection(db, 'gradeRecords'), where('studentUid', '==', uid));

    const unsubGrades = onSnapshot(
      gradeQuery,
      (snapshot) => {
        const records: GradeRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            studentUid: String(data.studentUid || ''),
            authorId: String(data.authorId || ''),
            rollNo: String(data.rollNo || ''),
            studentName: String(data.studentName || ''),
            semester: Number(data.semester || 1),
            subjectCode: String(data.subjectCode || ''),
            subjectName: String(data.subjectName || ''),
            credits: Number(data.credits || 4),
            internalMarks: Number(data.internalMarks || 0),
            externalMarks: Number(data.externalMarks || 0),
            total: Number(data.total || 0),
            grade: (data.grade as GradeRecord['grade']) || 'O',
            gradePoint: Number(data.gradePoint || 0),
            status: (data.status as GradeRecord['status']) || 'Passed'
          };
        });
        setGradeRecords(records);
        markSettled('gradeRecords');
      },
      (error) => {
        markSettled('gradeRecords');
        reportFirestoreError(error, OperationType.LIST, 'gradeRecords');
      }
    );

    return () => {
      unsubSubjects();
      unsubFees();
      unsubAnnouncements();
      unsubResources();
      unsubExams();
      unsubAssignments();
      unsubChannels();
      unsubAttendance();
      unsubGrades();
    };
  }, [authReady, firebaseUser, isAuthorizedSession, currentUser.role, triggerPushAlert, reportFirestoreError]);

  // Submissions subcollection listeners per assignment
  useEffect(() => {
    if (!authReady || !firebaseUser || !isAuthorizedSession || assignments.length === 0) return;
    const uid = sanitizeId(firebaseUser.uid);
    const bootstrapFac = isBootstrappedFaculty(firebaseUser);

    const unsubscribers = assignments.map((asg) => {
      const subQuery =
        currentUser.role === 'faculty'
          ? bootstrapFac
            ? collection(db, 'assignments', asg.id, 'submissions')
            : query(
                collection(db, 'assignments', asg.id, 'submissions'),
                where('facultyId', '==', uid)
              )
          : query(
              collection(db, 'assignments', asg.id, 'submissions'),
              where('studentId', '==', uid)
            );

      return onSnapshot(
        subQuery,
        (snapshot) => {
          const subs: AssignmentSubmissionRecord[] = snapshot.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              assignmentId: String(data.assignmentId || asg.id),
              facultyId: data.facultyId ? String(data.facultyId) : undefined,
              studentId: String(data.studentId || ''),
              studentName: String(data.studentName || ''),
              rollNo: String(data.rollNo || ''),
              avatar: String(data.avatar || ''),
              department: String(data.department || 'CSE'),
              submittedAt: String(data.submittedAt || ''),
              fileName: String(data.fileName || ''),
              fileSize: String(data.fileSize || ''),
              status: (data.status as AssignmentSubmissionRecord['status']) || 'submitted',
              marksObtained:
                typeof data.marksObtained === 'number' ? data.marksObtained : undefined,
              maxMarks: Number(data.maxMarks || asg.totalMarks)
            };
          });
          setSubmissionsByAssignment((prev) => ({ ...prev, [asg.id]: subs }));
        },
        (error) =>
          reportFirestoreError(error, OperationType.LIST, `assignments/${asg.id}/submissions`)
      );
    });

    return () => {
      unsubscribers.forEach((unsub) => unsub());
    };
  }, [
    authReady,
    firebaseUser,
    isAuthorizedSession,
    currentUser.role,
    assignments.map((a) => a.id).join(','),
    reportFirestoreError
  ]);

  // Active channel messages listener
  useEffect(() => {
    if (!authReady || !firebaseUser || !isAuthorizedSession || !activeChannelId) return;

    const msgQuery = query(
      collection(db, 'channels', activeChannelId, 'messages'),
      where('visibility', '==', 'campus')
    );

    const unsubMessages = onSnapshot(
      msgQuery,
      (snapshot) => {
        const uid = sanitizeId(firebaseUser.uid);
        const list = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              msg: {
                id: d.id,
                senderId: String(data.senderId || ''),
                senderName: String(data.senderName || ''),
                senderRole: (data.senderRole as UserRole) === 'faculty' ? 'faculty' : 'student',
                senderAvatar: String(data.senderAvatar || ''),
                content: String(data.content || ''),
                timestamp: String(data.timestamp || ''),
                attachment: data.attachment as ChatMessage['attachment'] | undefined,
                isSelf: data.senderId === uid || data.senderId === currentUser.id
              } as ChatMessage,
              createdMs: getCreatedAtMillis(data.createdAt)
            };
          })
          .sort((a, b) => a.createdMs - b.createdMs)
          .map((entry) => entry.msg);

        setMessages((prev) => ({ ...prev, [activeChannelId]: list }));
      },
      (error) =>
        reportFirestoreError(error, OperationType.LIST, `channels/${activeChannelId}/messages`)
    );

    return () => unsubMessages();
  }, [authReady, firebaseUser, isAuthorizedSession, activeChannelId, currentUser.id, reportFirestoreError]);

  // Faculty Student Roster & Attendance Sessions listeners
  useEffect(() => {
    if (!authReady || !firebaseUser || !isAuthorizedSession) return;
    if (currentUser.role !== 'faculty') return;

    const uid = sanitizeId(firebaseUser.uid);
    const bootstrapFac = isBootstrappedFaculty(firebaseUser);
    const rosterQuery = bootstrapFac
      ? collection(db, 'studentRoster')
      : query(collection(db, 'studentRoster'), where('authorId', '==', uid));

    const unsubRoster = onSnapshot(
      rosterQuery,
      (snapshot) => {
        const nextRoster: StudentRosterItem[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              authorId: data.authorId ? String(data.authorId) : undefined,
              studentUid: String(data.studentUid || d.id),
              rollNo: String(data.rollNo || ''),
              name: String(data.name || ''),
              avatar: String(data.avatar || ''),
              department: String(data.department || ''),
              semester: Number(data.semester || 1),
              section: String(data.section || 'A'),
              attendanceRate: Number(data.attendanceRate || 0),
              currentStatus:
                (data.currentStatus as StudentRosterItem['currentStatus']) || 'present'
            };
          })
          .sort((a, b) => a.rollNo.localeCompare(b.rollNo));
        setStudentRoster(nextRoster);
      },
      (error) => reportFirestoreError(error, OperationType.LIST, 'studentRoster')
    );

    const sessQuery = bootstrapFac
      ? collection(db, 'attendanceSessions')
      : query(collection(db, 'attendanceSessions'), where('authorId', '==', uid));

    const unsubSessions = onSnapshot(
      sessQuery,
      (snapshot) => {
        const nextSessions: AttendanceSessionItem[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              authorId: String(data.authorId || ''),
              subjectCode: String(data.subjectCode || ''),
              date: String(data.date || ''),
              period: String(data.period || ''),
              presentCount: Number(data.presentCount || 0),
              totalCount: Number(data.totalCount || 0),
              createdMs: getCreatedAtMillis(data.createdAt)
            };
          })
          .sort((a, b) => b.createdMs - a.createdMs)
          .map(({ createdMs: _ignored, ...rest }) => rest);
        setAttendanceSessions(nextSessions);
      },
      (error) => reportFirestoreError(error, OperationType.LIST, 'attendanceSessions')
    );

    return () => {
      unsubRoster();
      unsubSessions();
    };
  }, [authReady, firebaseUser, isAuthorizedSession, currentUser.role, reportFirestoreError]);

  // Derived student attendance summary from Firestore attendanceRecords
  const attendanceSubjects: AttendanceSubject[] = useMemo(() => {
    const uid = firebaseUser ? sanitizeId(firebaseUser.uid) : '';
    const relevant =
      currentUser.role === 'student'
        ? attendanceRecords.filter((r) => r.studentUid === uid)
        : attendanceRecords;

    return relevant
      .map((r) => ({
        code: r.subjectCode,
        name: r.subjectName,
        faculty: r.facultyName,
        totalClasses: r.totalClasses,
        attendedClasses: r.attendedClasses,
        percentage: r.percentage,
        lastUpdated: r.lastUpdated,
        status: r.status
      }))
      .sort((a, b) => a.code.localeCompare(b.code));
  }, [attendanceRecords, firebaseUser, currentUser.role]);

  // Derived semester results & SGPA/CGPA from Firestore gradeRecords
  const semesterResults: SemesterResult[] = useMemo(() => {
    const uid = firebaseUser ? sanitizeId(firebaseUser.uid) : '';
    const relevant =
      currentUser.role === 'student'
        ? gradeRecords.filter((g) => g.studentUid === uid)
        : gradeRecords;

    const bySem = new Map<number, GradeRecord[]>();
    for (const rec of relevant) {
      const list = bySem.get(rec.semester) || [];
      list.push(rec);
      bySem.set(rec.semester, list);
    }

    const semestersSorted = Array.from(bySem.keys()).sort((a, b) => a - b);
    let cumulativeWeighted = 0;
    let cumulativeCredits = 0;

    const built: SemesterResult[] = semestersSorted.map((sem) => {
      const subjects = (bySem.get(sem) || []).sort((a, b) =>
        a.subjectCode.localeCompare(b.subjectCode)
      );
      const totalCredits = subjects.reduce((sum, s) => sum + s.credits, 0);
      const earnedCredits = subjects
        .filter((s) => s.status === 'Passed')
        .reduce((sum, s) => sum + s.credits, 0);
      const semWeighted = subjects.reduce((sum, s) => sum + s.credits * s.gradePoint, 0);
      const sgpa = totalCredits > 0 ? Number((semWeighted / totalCredits).toFixed(2)) : 0;

      cumulativeWeighted += semWeighted;
      cumulativeCredits += totalCredits;
      const cgpa =
        cumulativeCredits > 0
          ? Number((cumulativeWeighted / cumulativeCredits).toFixed(2))
          : sgpa;

      const hasPending = subjects.some((s) => s.status === 'Pending');
      return {
        semester: sem,
        sgpa,
        cgpa,
        totalCredits,
        earnedCredits,
        status: hasPending ? 'Pending' : sgpa >= 9 ? 'Dean List' : 'Pass',
        subjects: subjects.map((s) => ({
          code: s.subjectCode,
          name: s.subjectName,
          credits: s.credits,
          internalMarks: s.internalMarks,
          externalMarks: s.externalMarks,
          total: s.total,
          grade: s.grade,
          gradePoint: s.gradePoint,
          status: s.status
        }))
      };
    });

    return built.sort((a, b) => b.semester - a.semester);
  }, [gradeRecords, firebaseUser, currentUser.role]);

  // Hydrate assignments with live submissions
  const hydratedAssignments: Assignment[] = useMemo(() => {
    const uid = firebaseUser ? sanitizeId(firebaseUser.uid) : '';
    return assignments.map((asg) => {
      const subs = submissionsByAssignment[asg.id] || [];
      const mySub = subs.find((s) => s.studentId === uid);

      return {
        ...asg,
        status: mySub ? mySub.status : asg.status,
        obtainedMarks: mySub?.marksObtained ?? asg.obtainedMarks,
        submittedFile: mySub
          ? {
              name: mySub.fileName,
              size: mySub.fileSize,
              date: mySub.submittedAt
            }
          : asg.submittedFile,
        submittedStudents: subs
      };
    });
  }, [assignments, submissionsByAssignment, firebaseUser]);

  const hydratedAnnouncements: Announcement[] = useMemo(
    () =>
      announcements.map((a) => ({
        ...a,
        read: a.read || Boolean(readAnnouncementIds[a.id])
      })),
    [announcements, readAnnouncementIds]
  );

  const loginWithGoogle = useCallback(
    async (preferredRole: UserRole = 'student'): Promise<{ ok: boolean; error?: string }> => {
      preferredRoleRef.current = preferredRole;
      setAuthError(null);
      try {
        await signInWithPopup(auth, googleProvider);
        return { ok: true };
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Google sign-in could not be completed.';
        setAuthError(message);
        return { ok: false, error: message };
      }
    },
    []
  );

  const logout = useCallback(() => {
    setAuthError(null);
    setDataError(null);
    void signOut(auth);
  }, []);

  const requestNotificationPermission = async (): Promise<boolean> => {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    try {
      const permission = await Notification.requestPermission();
      const granted = permission === 'granted';
      setHasNotificationPermission(granted);
      if (granted) {
        triggerPushAlert({
          title: 'Push Notifications Enabled',
          message: 'You will receive real-time alerts for attendance, grades, exams, and deadlines.',
          type: 'urgent'
        });
      }
      return granted;
    } catch {
      return false;
    }
  };

  // Faculty: Mark single student status (persisted to Firestore; onSnapshot updates UI)
  const updateStudentStatus = useCallback(
    async (studentId: string, status: 'present' | 'absent' | 'late'): Promise<ActionResult> => {
      if (!firebaseUser || currentUser.role !== 'faculty') {
        return { ok: false, error: 'Only authorized faculty can mark attendance.' };
      }
      const cleanId = sanitizeId(studentId);
      try {
        await updateDoc(doc(db, 'studentRoster', cleanId), {
          currentStatus: status,
          updatedAt: serverTimestamp()
        });
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: reportFirestoreError(error, OperationType.UPDATE, `studentRoster/${cleanId}`)
        };
      }
    },
    [firebaseUser, currentUser.role, reportFirestoreError]
  );

  // Faculty: Mark entire roster
  const markAllRoster = useCallback(
    async (status: 'present' | 'absent'): Promise<ActionResult> => {
      if (!firebaseUser || currentUser.role !== 'faculty') {
        return { ok: false, error: 'Only authorized faculty can mark attendance.' };
      }
      if (studentRoster.length === 0) {
        return { ok: false, error: 'No students in roster.' };
      }
      try {
        const batch = writeBatch(db);
        for (const student of studentRoster) {
          batch.update(doc(db, 'studentRoster', sanitizeId(student.id)), {
            currentStatus: status,
            updatedAt: serverTimestamp()
          });
        }
        await batch.commit();
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: reportFirestoreError(error, OperationType.UPDATE, 'studentRoster')
        };
      }
    },
    [firebaseUser, currentUser.role, studentRoster, reportFirestoreError]
  );

  // Faculty: Bulk CSV upload
  const bulkUploadAttendance = useCallback(
    async (data: { rollNo: string; status: 'present' | 'absent' | 'late' }[]): Promise<ActionResult> => {
      if (!firebaseUser || currentUser.role !== 'faculty') {
        return { ok: false, error: 'Only authorized faculty can upload attendance.' };
      }
      const updates: { id: string; status: 'present' | 'absent' | 'late' }[] = [];
      for (const student of studentRoster) {
        const match = data.find(
          (d) => d.rollNo.trim().toLowerCase() === student.rollNo.trim().toLowerCase()
        );
        if (match) {
          updates.push({ id: student.id, status: match.status });
        }
      }
      if (updates.length === 0) {
        return { ok: false, error: 'No matching roll numbers found in student roster.' };
      }

      try {
        const batch = writeBatch(db);
        for (const item of updates) {
          batch.update(doc(db, 'studentRoster', sanitizeId(item.id)), {
            currentStatus: item.status,
            updatedAt: serverTimestamp()
          });
        }
        await batch.commit();
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: reportFirestoreError(error, OperationType.UPDATE, 'studentRoster')
        };
      }
    },
    [firebaseUser, currentUser.role, studentRoster, reportFirestoreError]
  );

  // Faculty: Create Subject
  const createSubject = async (input: CreateSubjectInput): Promise<ActionResult> => {
    if (!firebaseUser || currentUser.role !== 'faculty') {
      return { ok: false, error: 'Only authorized faculty can manage subjects.' };
    }
    const cleanCode = truncateStr(input.code.toUpperCase().replace(/\s+/g, ''), 20);
    const cleanName = truncateStr(input.name, 120);
    if (!cleanCode || !cleanName) {
      return { ok: false, error: 'Subject code and name are required.' };
    }
    const subjectId = sanitizeId(`subj_${cleanCode}`);
    try {
      await setDoc(doc(db, 'subjects', subjectId), {
        id: subjectId,
        authorId: sanitizeId(firebaseUser.uid),
        visibility: 'campus',
        code: cleanCode,
        name: cleanName,
        credits: Math.max(1, Math.min(10, Math.round(input.credits || 4))),
        semester: Math.max(1, Math.min(12, Math.round(input.semester || 1))),
        department: truncateStr(input.department || currentUser.department, 120, 'Academic'),
        facultyName: truncateStr(currentUser.name, 100, 'Faculty Member'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: reportFirestoreError(error, OperationType.CREATE, `subjects/${subjectId}`)
      };
    }
  };

  // Faculty: Delete Subject
  const deleteSubject = async (subjectId: string): Promise<ActionResult> => {
    if (!firebaseUser || currentUser.role !== 'faculty') {
      return { ok: false, error: 'Only authorized faculty can remove subjects.' };
    }
    const cleanId = sanitizeId(subjectId);
    try {
      await deleteDoc(doc(db, 'subjects', cleanId));
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: reportFirestoreError(error, OperationType.DELETE, `subjects/${cleanId}`)
      };
    }
  };

  // Faculty: Create Exam Schedule Entry
  const createExamSchedule = async (input: CreateExamScheduleInput): Promise<ActionResult> => {
    if (!firebaseUser || currentUser.role !== 'faculty') {
      return { ok: false, error: 'Only authorized faculty can publish exam schedules.' };
    }
    const examId = sanitizeId('ex_' + Date.now());
    try {
      await setDoc(doc(db, 'examSchedules', examId), {
        id: examId,
        authorId: sanitizeId(firebaseUser.uid),
        visibility: 'campus',
        subjectCode: truncateStr(input.subjectCode.toUpperCase(), 20),
        subjectName: truncateStr(input.subjectName, 120),
        date: truncateStr(input.date, 32),
        time: truncateStr(input.time, 48),
        duration: truncateStr(input.duration, 32, '3 Hours'),
        hall: truncateStr(input.hall, 120),
        seatNumber: truncateStr(input.seatNumber, 32, 'TBA'),
        type: input.type,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: reportFirestoreError(error, OperationType.CREATE, `examSchedules/${examId}`)
      };
    }
  };

  // Faculty: Delete Exam Schedule Entry
  const deleteExamSchedule = async (examId: string): Promise<ActionResult> => {
    if (!firebaseUser || currentUser.role !== 'faculty') {
      return { ok: false, error: 'Only authorized faculty can delete exam schedules.' };
    }
    const cleanId = sanitizeId(examId);
    try {
      await deleteDoc(doc(db, 'examSchedules', cleanId));
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: reportFirestoreError(error, OperationType.DELETE, `examSchedules/${cleanId}`)
      };
    }
  };

  // Faculty: Submit attendance session -> updates attendanceSessions, studentRoster, AND creates/updates per-student attendanceRecords
  const submitAttendanceSession = async (
    subjectCode: string,
    date: string,
    period: string
  ): Promise<ActionResult> => {
    if (!firebaseUser || currentUser.role !== 'faculty') {
      return { ok: false, error: 'Only authorized faculty can submit attendance.' };
    }
    const cleanSubjectCode = truncateStr(subjectCode.toUpperCase(), 20);
    if (!cleanSubjectCode) {
      return { ok: false, error: 'Please select or add a subject before submitting attendance.' };
    }
    if (studentRoster.length === 0) {
      return { ok: false, error: 'No enrolled students found in roster.' };
    }

    const total = studentRoster.length;
    const presentCount = studentRoster.filter(
      (s) => s.currentStatus === 'present' || s.currentStatus === 'late'
    ).length;
    const sessionId = sanitizeId('sess_' + Date.now());
    const authorUid = sanitizeId(firebaseUser.uid);
    const matchedSubject = subjects.find((s) => s.code.toUpperCase() === cleanSubjectCode);
    const subjectName = truncateStr(matchedSubject?.name || cleanSubjectCode, 120);
    const facultyName = truncateStr(currentUser.name, 100, 'Faculty Member');
    const updatedLabel = truncateStr(`${date} • ${period}`, 64, 'Updated today');

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'attendanceSessions', sessionId), {
        id: sessionId,
        authorId: authorUid,
        subjectCode: cleanSubjectCode,
        date: truncateStr(date, 32, 'Today'),
        period: truncateStr(period, 48, 'Period 1'),
        presentCount,
        totalCount: Math.max(1, total),
        createdAt: serverTimestamp()
      });

      for (const student of studentRoster) {
        const isPresent =
          student.currentStatus === 'present' || student.currentStatus === 'late';
        const attendedIncrement = isPresent ? 1 : 0;

        const existingRec = attendanceRecords.find(
          (rec) =>
            rec.studentUid === student.studentUid &&
            rec.subjectCode.toUpperCase() === cleanSubjectCode
        );

        let nextSubjectTotal = 1;
        let nextSubjectAttended = attendedIncrement;

        if (existingRec) {
          nextSubjectTotal = existingRec.totalClasses + 1;
          nextSubjectAttended = Math.min(
            nextSubjectTotal,
            existingRec.attendedClasses + attendedIncrement
          );
          const nextPct =
            nextSubjectTotal > 0
              ? Number(((nextSubjectAttended / nextSubjectTotal) * 100).toFixed(1))
              : 0;

          batch.update(doc(db, 'attendanceRecords', sanitizeId(existingRec.id)), {
            totalClasses: nextSubjectTotal,
            attendedClasses: nextSubjectAttended,
            percentage: nextPct,
            status: computeAttendanceStatus(nextPct),
            lastUpdated: updatedLabel,
            updatedAt: serverTimestamp()
          });
        } else {
          const recId = sanitizeId(`att_${student.studentUid}_${cleanSubjectCode}`);
          const pct = nextSubjectTotal > 0 ? Number(((nextSubjectAttended / nextSubjectTotal) * 100).toFixed(1)) : 0;
          batch.set(doc(db, 'attendanceRecords', recId), {
            id: recId,
            studentUid: sanitizeId(student.studentUid),
            authorId: authorUid,
            rollNo: truncateStr(student.rollNo, 32, 'UNASSIGNED'),
            studentName: truncateStr(student.name, 100, 'Student'),
            subjectCode: cleanSubjectCode,
            subjectName,
            facultyName,
            totalClasses: nextSubjectTotal,
            attendedClasses: nextSubjectAttended,
            percentage: pct,
            status: computeAttendanceStatus(pct),
            lastUpdated: updatedLabel,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
        }

        // Recompute overall attendance rate for this student across all subjects
        const otherRecords = attendanceRecords.filter(
          (rec) =>
            rec.studentUid === student.studentUid &&
            rec.subjectCode.toUpperCase() !== cleanSubjectCode
        );
        const aggregateTotal =
          nextSubjectTotal + otherRecords.reduce((sum, r) => sum + r.totalClasses, 0);
        const aggregateAttended =
          nextSubjectAttended + otherRecords.reduce((sum, r) => sum + r.attendedClasses, 0);
        const nextRate =
          aggregateTotal > 0
            ? Number(((aggregateAttended / aggregateTotal) * 100).toFixed(1))
            : 0;

        batch.update(doc(db, 'studentRoster', sanitizeId(student.id)), {
          currentStatus: student.currentStatus,
          attendanceRate: nextRate,
          updatedAt: serverTimestamp()
        });
      }

      await batch.commit();
      triggerPushAlert({
        title: 'Attendance Synced Successfully',
        message: `${cleanSubjectCode} (${date}, ${period}): Marked ${presentCount}/${total} students present.`,
        type: 'schedule_change'
      });
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: reportFirestoreError(error, OperationType.WRITE, `attendanceSessions/${sessionId}`)
      };
    }
  };

  // Faculty: Upload or update student marks/grades -> syncs to Student Dashboard & Grades view
  const upsertGradeRecord = async (input: GradeUpsertInput): Promise<ActionResult> => {
    if (!firebaseUser || currentUser.role !== 'faculty') {
      return { ok: false, error: 'Only authorized faculty can upload marks.' };
    }

    const uid = sanitizeId(firebaseUser.uid);
    const clampedInternal = Math.max(0, Math.min(40, Math.round(input.internalMarks)));
    const clampedExternal = Math.max(0, Math.min(60, Math.round(input.externalMarks)));
    const total = clampedInternal + clampedExternal;
    const { grade, gradePoint, status } = computeGradeInfo(total);

    const existing = gradeRecords.find(
      (g) =>
        g.studentUid === input.studentUid &&
        g.semester === input.semester &&
        g.subjectCode.toUpperCase() === input.subjectCode.trim().toUpperCase()
    );

    if (existing) {
      const cleanId = sanitizeId(existing.id);
      try {
        await updateDoc(doc(db, 'gradeRecords', cleanId), {
          internalMarks: clampedInternal,
          externalMarks: clampedExternal,
          total,
          grade,
          gradePoint,
          status,
          updatedAt: serverTimestamp()
        });
        triggerPushAlert({
          title: 'Student Marks Published',
          message: `Updated ${input.subjectCode.toUpperCase()} marks (${total}/100, Grade ${grade}) for ${input.studentName}.`,
          type: 'schedule_change'
        });
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: reportFirestoreError(error, OperationType.UPDATE, `gradeRecords/${cleanId}`)
        };
      }
    } else {
      const cleanId = sanitizeId(
        `grd_${input.studentUid}_s${input.semester}_${input.subjectCode.trim().toUpperCase()}`
      );
      try {
        await setDoc(doc(db, 'gradeRecords', cleanId), {
          id: cleanId,
          studentUid: sanitizeId(input.studentUid),
          authorId: uid,
          rollNo: truncateStr(input.rollNo, 32, 'UNASSIGNED'),
          studentName: truncateStr(input.studentName, 100, 'Student'),
          semester: Math.max(1, Math.min(12, input.semester)),
          subjectCode: truncateStr(input.subjectCode.trim().toUpperCase(), 20),
          subjectName: truncateStr(input.subjectName.trim(), 120),
          credits: Math.max(1, Math.min(10, input.credits)),
          internalMarks: clampedInternal,
          externalMarks: clampedExternal,
          total,
          grade,
          gradePoint,
          status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        triggerPushAlert({
          title: 'Student Marks Published',
          message: `Published ${input.subjectCode.toUpperCase()} marks (${total}/100, Grade ${grade}) for ${input.studentName}.`,
          type: 'schedule_change'
        });
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error: reportFirestoreError(error, OperationType.CREATE, `gradeRecords/${cleanId}`)
        };
      }
    }
  };

  // Demo Fee Payment (persists demo status/receipt in Firestore)
  const payFee = async (
    feeId: string,
    paymentMethod: string
  ): Promise<{ ok: boolean; receiptNo?: string; error?: string }> => {
    if (!firebaseUser) {
      return { ok: false, error: 'You must be signed in.' };
    }
    const targetFee = feeItems.find((f) => f.id === feeId);
    if (!targetFee) {
      return { ok: false, error: 'Fee item not found.' };
    }

    const receiptNo =
      'UNIPAY-DEMO-' + new Date().getFullYear() + '-' + Math.floor(10000 + Math.random() * 90000);
    const today = new Date().toISOString().split('T')[0];
    const cleanFeeId = sanitizeId(feeId);

    try {
      await updateDoc(doc(db, 'fees', cleanFeeId), {
        status: 'paid',
        paidAmount: targetFee.amount,
        receiptNo: truncateStr(receiptNo, 64),
        paidDate: truncateStr(today, 32),
        paymentMethod: truncateStr(paymentMethod, 64, 'UPI (Demo)'),
        updatedAt: serverTimestamp()
      });
      triggerPushAlert({
        title: 'Demo Fee Payment Recorded',
        message: `Simulated payment recorded with Demo Receipt #${receiptNo} via ${paymentMethod}.`,
        type: 'fee_alert'
      });
      return { ok: true, receiptNo };
    } catch (error) {
      return {
        ok: false,
        error: reportFirestoreError(error, OperationType.UPDATE, `fees/${cleanFeeId}`)
      };
    }
  };

  // Faculty: Create Assignment
  const createAssignment = async (input: CreateAssignmentInput): Promise<ActionResult> => {
    if (!firebaseUser || currentUser.role !== 'faculty') {
      return { ok: false, error: 'Only authorized faculty can create assignments.' };
    }
    const asgId = sanitizeId('asg_' + Date.now());
    const today = new Date().toISOString().split('T')[0];

    try {
      await setDoc(doc(db, 'assignments', asgId), {
        id: asgId,
        authorId: sanitizeId(firebaseUser.uid),
        visibility: 'campus',
        title: truncateStr(input.title, 200),
        subjectCode: truncateStr(input.subjectCode.toUpperCase(), 20),
        subjectName: truncateStr(input.subjectName, 120),
        assignedDate: today,
        dueDate: truncateStr(input.dueDate, 32, today),
        totalMarks: Math.max(1, Math.min(1000, input.totalMarks)),
        submittedCount: 0,
        totalStudents: studentRoster.length,
        instructions: truncateStr(input.instructions, 1000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      triggerPushAlert({
        title: 'Assignment Published',
        message: `Created "${input.title}" (${input.subjectCode.toUpperCase()}) due ${input.dueDate}.`,
        type: 'schedule_change'
      });
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: reportFirestoreError(error, OperationType.CREATE, `assignments/${asgId}`)
      };
    }
  };

  // Faculty: Delete Assignment
  const deleteAssignment = async (assignmentId: string): Promise<ActionResult> => {
    if (!firebaseUser || currentUser.role !== 'faculty') {
      return { ok: false, error: 'Only authorized faculty can delete assignments.' };
    }
    const cleanId = sanitizeId(assignmentId);
    try {
      await deleteDoc(doc(db, 'assignments', cleanId));
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: reportFirestoreError(error, OperationType.DELETE, `assignments/${cleanId}`)
      };
    }
  };

  // Student: Submit Assignment (atomic batch write + submittedCount increment)
  const submitAssignment = async (
    assignmentId: string,
    fileName: string,
    fileSize: string
  ): Promise<ActionResult> => {
    if (!firebaseUser) {
      return { ok: false, error: 'You must be signed in to submit an assignment.' };
    }
    const submittedAtStr = new Date().toLocaleString([], {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const cleanAsgId = sanitizeId(assignmentId);
    const subId = sanitizeId(`sub_${firebaseUser.uid}_${Date.now()}`);
    const targetAsg = assignments.find((a) => a.id === assignmentId);
    if (!targetAsg) {
      return { ok: false, error: 'Selected assignment not found.' };
    }
    const facultyId = sanitizeId(targetAsg.authorId || firebaseUser.uid);

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'assignments', cleanAsgId, 'submissions', subId), {
        id: subId,
        assignmentId: cleanAsgId,
        facultyId,
        studentId: sanitizeId(firebaseUser.uid),
        studentName: truncateStr(currentUser.name, 100, 'Student'),
        rollNo: truncateStr(currentUser.regNumber || 'UNASSIGNED', 32),
        avatar: truncateStr(currentUser.avatar, 500),
        department: truncateStr(currentUser.department, 80, 'Academic'),
        submittedAt: truncateStr(submittedAtStr, 40),
        fileName: truncateStr(fileName, 160),
        fileSize: truncateStr(fileSize, 24),
        status: 'submitted',
        maxMarks: targetAsg.totalMarks || 25,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      batch.update(doc(db, 'assignments', cleanAsgId), {
        submittedCount: increment(1),
        updatedAt: serverTimestamp()
      });
      await batch.commit();

      triggerPushAlert({
        title: 'Assignment Submitted',
        message: `File "${fileName}" submitted to ${targetAsg.subjectCode || 'Course'} repository.`,
        type: 'urgent'
      });
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: reportFirestoreError(
          error,
          OperationType.WRITE,
          `assignments/${cleanAsgId}/submissions/${subId}`
        )
      };
    }
  };

  // Faculty: Grade a student assignment submission
  const gradeSubmission = async (
    assignmentId: string,
    submissionId: string,
    marksObtained: number
  ): Promise<ActionResult> => {
    if (!firebaseUser || currentUser.role !== 'faculty') {
      return { ok: false, error: 'Only authorized faculty can grade submissions.' };
    }
    const cleanAsgId = sanitizeId(assignmentId);
    const cleanSubId = sanitizeId(submissionId);
    try {
      await updateDoc(doc(db, 'assignments', cleanAsgId, 'submissions', cleanSubId), {
        status: 'graded',
        marksObtained: Math.max(0, marksObtained),
        updatedAt: serverTimestamp()
      });
      triggerPushAlert({
        title: 'Submission Graded',
        message: `Awarded ${marksObtained} marks for submission.`,
        type: 'schedule_change'
      });
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: reportFirestoreError(
          error,
          OperationType.UPDATE,
          `assignments/${cleanAsgId}/submissions/${cleanSubId}`
        )
      };
    }
  };

  // Faculty: Upload Study Note / Resource
  const uploadResource = async (
    resource: Omit<CloudResource, 'id' | 'downloadsCount'>
  ): Promise<ActionResult> => {
    if (!firebaseUser || currentUser.role !== 'faculty') {
      return { ok: false, error: 'Only authorized faculty can upload study materials.' };
    }
    const newId = sanitizeId('res_' + Date.now());

    try {
      await setDoc(doc(db, 'cloudResources', newId), {
        id: newId,
        authorId: sanitizeId(firebaseUser.uid),
        visibility: 'campus',
        title: truncateStr(resource.title, 200),
        subjectCode: truncateStr(resource.subjectCode.toUpperCase(), 20),
        subjectName: truncateStr(resource.subjectName, 120),
        uploadedBy: truncateStr(resource.uploadedBy, 100),
        date: truncateStr(resource.date, 40, 'Today'),
        fileSize: truncateStr(resource.fileSize, 24, '2.0 MB'),
        fileType: resource.fileType,
        category: resource.category,
        downloadsCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      triggerPushAlert({
        title: 'New Study Material Published',
        message: `${resource.uploadedBy} uploaded "${resource.title}" (${resource.subjectCode}).`,
        type: 'schedule_change'
      });
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: reportFirestoreError(error, OperationType.CREATE, `cloudResources/${newId}`)
      };
    }
  };

  const deleteCloudResource = async (resourceId: string): Promise<ActionResult> => {
    if (!firebaseUser || currentUser.role !== 'faculty') {
      return { ok: false, error: 'Only authorized faculty can delete study materials.' };
    }
    const cleanId = sanitizeId(resourceId);
    try {
      await deleteDoc(doc(db, 'cloudResources', cleanId));
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: reportFirestoreError(error, OperationType.DELETE, `cloudResources/${cleanId}`)
      };
    }
  };

  const incrementResourceDownload = async (resourceId: string): Promise<void> => {
    if (!firebaseUser) return;
    const cleanId = sanitizeId(resourceId);
    try {
      await updateDoc(doc(db, 'cloudResources', cleanId), {
        downloadsCount: increment(1),
        updatedAt: serverTimestamp()
      });
    } catch (error) {
      reportFirestoreError(error, OperationType.UPDATE, `cloudResources/${cleanId}`);
    }
  };

  // Faculty: Create a new campus messaging channel
  const createChannel = async (
    input: CreateChannelInput
  ): Promise<{ ok: boolean; channelId?: string; error?: string }> => {
    if (!firebaseUser || currentUser.role !== 'faculty') {
      return { ok: false, error: 'Only faculty can create new campus messaging channels.' };
    }
    const chId = sanitizeId('ch_' + Date.now());
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    try {
      const payload: Record<string, unknown> = {
        id: chId,
        visibility: 'campus',
        name: truncateStr(input.name, 120),
        type: input.type,
        avatar: truncateStr(currentUser.avatar, 500),
        lastMessage: 'Channel created. Start the conversation below.',
        lastMessageTime: truncateStr(timeStr, 40),
        unreadCount: 0,
        status: 'online',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      if (input.recipientRole) {
        payload.recipientRole = truncateStr(input.recipientRole, 100);
      }

      await setDoc(doc(db, 'channels', chId), payload);
      setActiveChannelId(chId);
      return { ok: true, channelId: chId };
    } catch (error) {
      return {
        ok: false,
        error: reportFirestoreError(error, OperationType.CREATE, `channels/${chId}`)
      };
    }
  };

  // Messaging (atomic batch write to message + channel)
  const sendMessage = async (
    channelId: string,
    content: string,
    attachment?: { name: string; size: string; type: string }
  ): Promise<ActionResult> => {
    if (!firebaseUser) {
      return { ok: false, error: 'You must be signed in to send messages.' };
    }
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const msgId = sanitizeId('msg_' + Date.now());
    const senderUid = sanitizeId(firebaseUser.uid);
    const cleanChannelId = sanitizeId(channelId);
    const safeContent = truncateStr(
      content || (attachment ? `Sent attachment: ${attachment.name}` : ''),
      2000,
      'Attachment'
    );
    const snippet = truncateStr(`${currentUser.name.split(' ')[0]}: ${safeContent}`, 500);

    try {
      const batch = writeBatch(db);
      const msgPayload: Record<string, unknown> = {
        id: msgId,
        channelId: cleanChannelId,
        visibility: 'campus',
        senderId: senderUid,
        senderName: truncateStr(currentUser.name, 100),
        senderRole: currentUser.role,
        senderAvatar: truncateStr(currentUser.avatar, 500),
        content: safeContent,
        timestamp: truncateStr(timeStr, 40),
        createdAt: serverTimestamp()
      };
      if (attachment) {
        msgPayload.attachment = {
          name: truncateStr(attachment.name, 160),
          size: truncateStr(attachment.size, 32),
          type: truncateStr(attachment.type || 'application/octet-stream', 80, 'file')
        };
      }
      batch.set(doc(db, 'channels', cleanChannelId, 'messages', msgId), msgPayload);
      batch.update(doc(db, 'channels', cleanChannelId), {
        lastMessage: snippet,
        lastMessageTime: truncateStr(timeStr, 40),
        updatedAt: serverTimestamp()
      });
      await batch.commit();
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: reportFirestoreError(
          error,
          OperationType.WRITE,
          `channels/${cleanChannelId}/messages/${msgId}`
        )
      };
    }
  };

  // Faculty: Publish Announcement
  const addAnnouncement = async (
    ann: Omit<Announcement, 'id' | 'publishedDate'>
  ): Promise<ActionResult> => {
    if (!firebaseUser || currentUser.role !== 'faculty') {
      return { ok: false, error: 'Only authorized faculty can publish announcements.' };
    }
    const newId = sanitizeId('ann_' + Date.now());
    knownAnnouncementIdsRef.current?.add(newId);

    try {
      await setDoc(doc(db, 'announcements', newId), {
        id: newId,
        authorId: sanitizeId(firebaseUser.uid),
        visibility: 'campus',
        title: truncateStr(ann.title, 200),
        content: truncateStr(ann.content, 2000),
        category: ann.category,
        publishedDate: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sender: truncateStr(ann.sender, 100),
        senderRole: truncateStr(ann.senderRole, 100),
        isPinned: Boolean(ann.isPinned),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      triggerPushAlert({
        title: `Notice Published: ${ann.title}`,
        message: ann.content.slice(0, 100) + (ann.content.length > 100 ? '...' : ''),
        type: 'urgent'
      });
      return { ok: true };
    } catch (error) {
      knownAnnouncementIdsRef.current?.delete(newId);
      return {
        ok: false,
        error: reportFirestoreError(error, OperationType.CREATE, `announcements/${newId}`)
      };
    }
  };

  const deleteAnnouncement = async (id: string): Promise<ActionResult> => {
    if (!firebaseUser || currentUser.role !== 'faculty') {
      return { ok: false, error: 'Only authorized faculty can delete announcements.' };
    }
    const cleanId = sanitizeId(id);
    try {
      await deleteDoc(doc(db, 'announcements', cleanId));
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: reportFirestoreError(error, OperationType.DELETE, `announcements/${cleanId}`)
      };
    }
  };

  const markAnnouncementAsRead = (id: string) => {
    setReadAnnouncementIds((prev) => ({ ...prev, [id]: true }));
  };

  // Bootstrap Faculty: Authorize another Google email for Faculty Login
  const authorizeFacultyEmail = async (
    email: string
  ): Promise<{ ok: boolean; message: string }> => {
    if (!firebaseUser || !isBootstrapFaculty) {
      return { ok: false, message: 'Only the primary faculty account can authorize faculty emails.' };
    }
    const normalized = email.trim().toLowerCase();
    if (!/^[^/]+@[^/]+\.[^/]+$/.test(normalized)) {
      return { ok: false, message: 'Enter a valid email address.' };
    }
    try {
      await setDoc(doc(db, 'facultyWhitelist', normalized), {
        email: normalized,
        addedBy: sanitizeId(firebaseUser.uid),
        createdAt: serverTimestamp()
      });
      return {
        ok: true,
        message: `${normalized} is now authorized to sign in using Faculty Login.`
      };
    } catch (error) {
      reportFirestoreError(error, OperationType.WRITE, `facultyWhitelist/${normalized}`);
      return { ok: false, message: 'Could not authorize email in Firestore.' };
    }
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        isAuthenticated,
        authReady,
        authError,
        clearAuthError,
        connectionStatus,
        retryConnection,
        dataLoading,
        dataError,
        clearDataError,
        firebaseUser,
        isBootstrapFaculty,
        loginWithGoogle,
        logout,
        activeTab,
        setActiveTab,
        subjects,
        createSubject,
        deleteSubject,
        attendanceRecords,
        attendanceSubjects,
        attendanceSessions,
        gradeRecords,
        semesterResults,
        examSchedules,
        createExamSchedule,
        deleteExamSchedule,
        upsertGradeRecord,
        feeItems,
        payFee,
        assignments: hydratedAssignments,
        createAssignment,
        deleteAssignment,
        submitAssignment,
        gradeSubmission,
        cloudResources,
        uploadResource,
        deleteCloudResource,
        incrementResourceDownload,
        channels,
        messages,
        activeChannelId,
        setActiveChannelId,
        createChannel,
        sendMessage,
        announcements: hydratedAnnouncements,
        addAnnouncement,
        deleteAnnouncement,
        markAnnouncementAsRead,
        studentRoster,
        updateStudentStatus,
        markAllRoster,
        submitAttendanceSession,
        bulkUploadAttendance,
        authorizeFacultyEmail,
        pushAlerts,
        activeToast,
        dismissToast,
        requestNotificationPermission,
        hasNotificationPermission
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
