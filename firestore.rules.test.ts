export interface SecurityRuleTestCase {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payloadSummary: Record<string, unknown>;
  enforcedByRule: string;
}

export const DIRTY_DOZEN_PAYLOAD_TESTS: SecurityRuleTestCase[] = [
  {
    id: 1,
    name: 'Unverified Email Faculty Spoof',
    collectionPath: '/users/targetUid/private/info',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { email: 'deepa.kirthu0713@gmail.com', email_verified: false },
    enforcedByRule: 'isBootstrapFaculty() requires request.auth.token.email_verified == true'
  },
  {
    id: 2,
    name: 'Self-Assigned Faculty Role Escalation on Create',
    collectionPath: '/users/attackerUid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { uid: 'attackerUid', role: 'faculty' },
    enforcedByRule: "Non-authorized create enforces incoming().role == 'student'"
  },
  {
    id: 3,
    name: 'Role Mutation on Self Update',
    collectionPath: '/users/attackerUid',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { role: 'faculty' },
    enforcedByRule: 'affectedKeys().hasOnly(...) excludes role and incoming().role == existing().role'
  },
  {
    id: 4,
    name: 'PII Cross-User Read',
    collectionPath: '/users/victimUid/private/info',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { authUid: 'attackerUid' },
    enforcedByRule: 'isOwner(userId) || isBootstrapFaculty()'
  },
  {
    id: 5,
    name: 'Student Tampering Own Marks',
    collectionPath: '/gradeRecords/grade_std99_CS601',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { authUid: 'std_99', externalMarks: 60 },
    enforcedByRule: 'allow update on /gradeRecords requires isFaculty()'
  },
  {
    id: 6,
    name: 'Student Tampering Own Attendance',
    collectionPath: '/attendanceRecords/att_std99_CS601',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { authUid: 'std_99', attendedClasses: 50 },
    enforcedByRule: 'allow update on /attendanceRecords requires isFaculty()'
  },
  {
    id: 7,
    name: 'Cross-Student Grade List Scraping',
    collectionPath: '/gradeRecords',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { authUid: 'std_99', query: 'unfiltered gradeRecords' },
    enforcedByRule: 'allow list requires resource.data.studentUid == request.auth.uid || isBootstrapFaculty()'
  },
  {
    id: 8,
    name: 'Shadow Field Injection on Fee Update',
    collectionPath: '/fees/fee_03',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { status: 'paid', paidAmount: 3200, ghostField: true },
    enforcedByRule: 'isValidFeeItem(incoming()) && affectedKeys().hasOnly(...)'
  },
  {
    id: 9,
    name: 'Terminal State Fee Tampering',
    collectionPath: '/fees/fee_01',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { existingStatus: 'paid', incomingStatus: 'pending' },
    enforcedByRule: "existing().status != 'paid'"
  },
  {
    id: 10,
    name: 'Document ID Poisoning',
    collectionPath: '/announcements/bad id with spaces!',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { id: 'bad id with spaces!' },
    enforcedByRule: "isValidId(announcementId) enforces ^[a-zA-Z0-9_\\-]+$ and <= 128 chars"
  },
  {
    id: 11,
    name: 'Orphaned Chat Message Write',
    collectionPath: '/channels/non_existent/messages/msg_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { channelId: 'non_existent' },
    enforcedByRule: 'exists(/databases/$(database)/documents/channels/$(channelId))'
  },
  {
    id: 12,
    name: 'Chat Sender Identity Spoofing',
    collectionPath: '/channels/ch_fac_rajesh/messages/msg_spoof',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { authUid: 'uid_a', senderId: 'uid_b' },
    enforcedByRule: 'incoming().senderId == request.auth.uid'
  }
];

export function verifyDirtyDozenCoverage(): boolean {
  return (
    DIRTY_DOZEN_PAYLOAD_TESTS.length === 12 &&
    DIRTY_DOZEN_PAYLOAD_TESTS.every((t) => t.expected === 'PERMISSION_DENIED' && t.enforcedByRule.length > 0)
  );
}
