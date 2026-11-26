import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { UserRole } from '../types';

export const BOOTSTRAP_FACULTY_EMAIL = 'deepa.kirthu0713@gmail.com';

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned.length > 0 ? cleaned : 'doc_' + Date.now();
}

export function truncateStr(val: string | undefined, max: number, fallback = ''): string {
  const str = (val ?? fallback).trim();
  if (!str) return fallback.slice(0, max);
  return str.slice(0, max);
}

export function isBootstrappedFaculty(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email?.toLowerCase() === BOOTSTRAP_FACULTY_EMAIL.toLowerCase()
  );
}

export async function isAuthorizedFacultyUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified || !user.email) return false;
  if (isBootstrappedFaculty(user)) return true;

  try {
    const whitelistSnap = await getDoc(doc(db, 'facultyWhitelist', user.email.toLowerCase()));
    if (whitelistSnap.exists()) return true;
  } catch {
    try {
      const whitelistExact = await getDoc(doc(db, 'facultyWhitelist', user.email));
      if (whitelistExact.exists()) return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function computeAttendanceStatus(pct: number): 'safe' | 'warning' | 'critical' {
  if (pct >= 80) return 'safe';
  if (pct >= 75) return 'warning';
  return 'critical';
}

export function computeGradeInfo(total: number): {
  grade: 'O' | 'A+' | 'A' | 'B+' | 'B' | 'C' | 'F';
  gradePoint: number;
  status: 'Passed' | 'Pending';
} {
  if (total >= 90) return { grade: 'O', gradePoint: 10, status: 'Passed' };
  if (total >= 85) return { grade: 'A+', gradePoint: 9, status: 'Passed' };
  if (total >= 75) return { grade: 'A', gradePoint: 8, status: 'Passed' };
  if (total >= 65) return { grade: 'B+', gradePoint: 7, status: 'Passed' };
  if (total >= 55) return { grade: 'B', gradePoint: 6, status: 'Passed' };
  if (total >= 40) return { grade: 'C', gradePoint: 5, status: 'Passed' };
  return { grade: 'F', gradePoint: 0, status: 'Pending' };
}

export async function ensureUserProfileInFirestore(
  user: User,
  preferredRole: UserRole = 'student'
): Promise<{
  role: UserRole;
  displayName: string;
  avatar: string;
  roleTitle: string;
  department: string;
  regNumber?: string;
  semester?: number;
  section?: string;
  email: string;
  phone: string;
  authorized: boolean;
  rejectionReason?: string;
}> {
  const uid = sanitizeId(user.uid);
  const facultyAllowed = await isAuthorizedFacultyUser(user);

  const userDocRef = doc(db, 'users', uid);
  const privateDocRef = doc(db, 'users', uid, 'private', 'info');

  let existingPublic: Record<string, unknown> | null = null;
  try {
    const snap = await getDoc(userDocRef);
    if (snap.exists()) {
      existingPublic = snap.data();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  const emailLocalName = user.email ? user.email.split('@')[0] : '';
  const fallbackName =
    user.displayName ||
    (existingPublic?.displayName as string) ||
    emailLocalName ||
    'Portal User';

  // Strictly enforce two-role isolation:
  // Any non-authorized account requesting Faculty login is rejected clearly.
  if (preferredRole === 'faculty' && !facultyAllowed && existingPublic?.role !== 'faculty') {
    return {
      role: 'student',
      displayName: truncateStr(fallbackName, 100, 'Student'),
      avatar: truncateStr(user.photoURL || '', 500),
      roleTitle: 'Student',
      department: 'General',
      email: user.email || '',
      phone: user.phoneNumber || 'Not provided',
      authorized: false,
      rejectionReason:
        'This Google account is not authorized for Faculty Login. Please sign in using Student Login, or ask the primary faculty administrator to authorize your email.'
    };
  }

  const resolvedRole: UserRole =
    preferredRole === 'faculty'
      ? facultyAllowed || existingPublic?.role === 'faculty'
        ? 'faculty'
        : 'student'
      : 'student';

  const derivedRollNo =
    'STU-' + uid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase();

  const existingRoleTitle = existingPublic?.roleTitle as string | undefined;
  const isLegacyMockRoleTitle =
    existingRoleTitle === 'B.Tech CSE - 6th Semester' ||
    existingRoleTitle === 'Associate Professor & Academic Head';

  const displayName = truncateStr(
    user.displayName || (existingPublic?.displayName as string) || emailLocalName,
    100,
    resolvedRole === 'faculty' ? 'Faculty Member' : 'Student'
  );
  const avatar = truncateStr(
    user.photoURL || (existingPublic?.avatar as string) || '',
    500
  );
  const email = truncateStr(user.email || '', 160, 'unknown@portal');
  const phone = truncateStr(user.phoneNumber || 'Not provided', 32, 'Not provided');
  const roleTitle = truncateStr(
    !isLegacyMockRoleTitle && existingRoleTitle
      ? existingRoleTitle
      : resolvedRole === 'faculty'
      ? 'Faculty Member'
      : 'Student',
    120
  );
  const department = truncateStr(
    (existingPublic?.department as string) || 'Computer Science & Engineering',
    120
  );

  const existingReg = existingPublic?.regNumber as string | undefined;
  const safeExistingReg =
    existingReg && existingReg !== '21BCS104' ? existingReg : undefined;

  if (!existingPublic) {
    const publicPayload: Record<string, unknown> = {
      uid,
      displayName,
      avatar,
      role: resolvedRole,
      roleTitle,
      department,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    if (resolvedRole === 'student') {
      publicPayload.regNumber = truncateStr(derivedRollNo, 32);
      publicPayload.semester = 1;
      publicPayload.section = 'A';
    }

    try {
      await setDoc(userDocRef, publicPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
    }
  } else {
    const needsRoleSwitch =
      existingPublic.role !== resolvedRole &&
      (isBootstrappedFaculty(user) || (resolvedRole === 'faculty' && facultyAllowed));
    const needsMockCleanup =
      isLegacyMockRoleTitle || (resolvedRole === 'student' && existingReg === '21BCS104');

    if (needsRoleSwitch || needsMockCleanup) {
      try {
        const updatePayload: Record<string, unknown> = {
          role: resolvedRole,
          roleTitle,
          updatedAt: serverTimestamp()
        };
        if (resolvedRole === 'student' && !safeExistingReg) {
          updatePayload.regNumber = truncateStr(derivedRollNo, 32);
          updatePayload.semester = (existingPublic.semester as number | undefined) || 1;
          updatePayload.section = (existingPublic.section as string | undefined) || 'A';
        }
        await updateDoc(userDocRef, updatePayload);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
      }
    }
  }

  try {
    await setDoc(privateDocRef, {
      uid,
      email,
      phone,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/private/info`);
  }

  const finalRegNumber =
    resolvedRole === 'student' ? safeExistingReg || derivedRollNo : undefined;
  const finalSemester =
    resolvedRole === 'student'
      ? (existingPublic?.semester as number | undefined) || 1
      : undefined;
  const finalSection =
    resolvedRole === 'student'
      ? (existingPublic?.section as string | undefined) || 'A'
      : undefined;

  return {
    role: resolvedRole,
    displayName,
    avatar,
    roleTitle,
    department,
    regNumber: finalRegNumber,
    semester: finalSemester,
    section: finalSection,
    email,
    phone,
    authorized: true
  };
}

/**
 * Registers the signed-in student in `studentRoster` so faculty can mark their
 * real attendance and upload their marks without creating any fake academic records.
 */
export async function ensureStudentRosterRegistration(
  user: User,
  profile: {
    displayName: string;
    avatar: string;
    department: string;
    regNumber?: string;
    semester?: number;
    section?: string;
  }
): Promise<void> {
  const uid = sanitizeId(user.uid);
  const rollNo = truncateStr(
    profile.regNumber || 'STU-' + uid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase(),
    32
  );
  const studentName = truncateStr(profile.displayName, 100, 'Student');
  const department = truncateStr(profile.department, 100, 'Computer Science & Engineering');
  const semester = profile.semester || 1;
  const section = truncateStr(profile.section || 'A', 16);

  try {
    const rosterId = sanitizeId(`stu_${uid}`);
    const rosterRef = doc(db, 'studentRoster', rosterId);
    const rosterSnap = await getDoc(rosterRef);
    if (!rosterSnap.exists()) {
      await setDoc(rosterRef, {
        id: rosterId,
        authorId: uid,
        studentUid: uid,
        rollNo,
        name: studentName,
        avatar: truncateStr(profile.avatar, 500),
        department,
        semester,
        section,
        attendanceRate: 0,
        currentStatus: 'present',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else if (rosterSnap.data().rollNo === '21BCS104') {
      await updateDoc(rosterRef, {
        rollNo,
        name: studentName,
        avatar: truncateStr(profile.avatar, 500),
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `studentRoster/stu_${uid}`);
  }
}

/**
 * One-time cleanup helper for Bootstrap Faculty to remove any legacy seeded mock
 * documents that may have been written to Firestore during earlier app versions.
 */
export async function purgeLegacyMockSeedData(user: User): Promise<void> {
  if (!isBootstrappedFaculty(user)) return;

  const mockIdsByCollection: Record<string, string[]> = {
    studentRoster: ['std_01', 'std_02', 'std_03', 'std_04', 'std_05'],
    announcements: ['ann_01', 'ann_02', 'ann_03', 'ann_04'],
    cloudResources: ['res_01', 'res_02', 'res_03', 'res_04', 'res_05'],
    examSchedules: ['ex_1', 'ex_2', 'ex_3', 'ex_4', 'ex_5'],
    assignments: ['asg_01', 'asg_02', 'asg_03'],
    channels: ['ch_fac_rajesh', 'ch_group_cse6', 'ch_peer_sneha']
  };

  try {
    const batch = writeBatch(db);
    let hasDeletes = false;

    for (const [colName, ids] of Object.entries(mockIdsByCollection)) {
      for (const docId of ids) {
        const ref = doc(db, colName, docId);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          batch.delete(ref);
          hasDeletes = true;
        }
      }
    }

    // Legacy mock assignment subcollection submissions
    const mockSubPaths: [string, string][] = [
      ['asg_01', 'sub_02'],
      ['asg_01', 'sub_03'],
      ['asg_02', 'sub_02_2']
    ];
    for (const [asgId, subId] of mockSubPaths) {
      const ref = doc(db, 'assignments', asgId, 'submissions', subId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        batch.delete(ref);
        hasDeletes = true;
      }
    }

    // Legacy mock channel messages
    const mockMsgPaths: [string, string][] = [
      ['ch_fac_rajesh', 'm_1'],
      ['ch_fac_rajesh', 'm_2'],
      ['ch_group_cse6', 'm_3'],
      ['ch_group_cse6', 'm_4'],
      ['ch_peer_sneha', 'm_7']
    ];
    for (const [chId, msgId] of mockMsgPaths) {
      const ref = doc(db, 'channels', chId, 'messages', msgId);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        batch.delete(ref);
        hasDeletes = true;
      }
    }

    // Legacy mock attendanceRecords created by the old mock seeder
    const mockFacultyNames = new Set([
      'Dr. Rajesh Sharma',
      'Prof. Ananya Sen',
      'Dr. Vikramaditya Reddy',
      'Prof. Meera Kulkarni',
      'Prof. Suresh Nair'
    ]);
    const attSnap = await getDocs(collection(db, 'attendanceRecords'));
    attSnap.forEach((d) => {
      const data = d.data();
      if (mockFacultyNames.has(String(data.facultyName || ''))) {
        batch.delete(d.ref);
        hasDeletes = true;
      }
    });

    // Legacy mock fee items created by INITIAL_FEES seeder
    const feeSnap = await getDocs(collection(db, 'fees'));
    feeSnap.forEach((d) => {
      if (/_fee_0[1-5]$/.test(d.id)) {
        batch.delete(d.ref);
        hasDeletes = true;
      }
    });

    if (hasDeletes) {
      await batch.commit();
    }
  } catch (error) {
    // Non-fatal cleanup warning; do not block sign-in
    console.warn('Legacy mock seed cleanup skipped:', error);
  }
}
