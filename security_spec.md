# UniSphere Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Verified Identity**: All reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
2. **Two-Role RBAC (`student` | `faculty`)**: No `driver`, `parent`, or `admin_accounts` roles exist.
3. **PII Isolation**: User email and phone reside exclusively in `/users/{userId}/private/{docId}` and may only be read or written by the matching owner (`request.auth.uid == userId`) or bootstrapped faculty.
4. **No Self-Assigned Faculty Privileges**: Users creating `/users/{userId}` may only set `role == 'student'` unless their verified email is the bootstrapped faculty email or listed in `/facultyWhitelist/{email}`. Non-privileged users cannot change their `role` on update.
5. **Academic Record Integrity**:
   - Students can read ONLY their own `/attendanceRecords`, `/gradeRecords`, `/fees`, and `/assignments/*/submissions`.
   - Students can **NEVER** update `/attendanceRecords`, `/gradeRecords`, or `/studentRoster` attendance status or marks (`isFaculty()` required).
6. **Master Gate & Atomicity**:
   - `/users/{userId}/private/{docId}` requires parent `/users/{userId}` to exist.
   - `/assignments/{assignmentId}/submissions/{submissionId}` requires parent `/assignments/{assignmentId}` to exist and atomically increments `submittedCount`.
   - `/channels/{channelId}/messages/{messageId}` requires parent `/channels/{channelId}` to exist and atomically updates `/channels/{channelId}`.
7. **Terminal State Locking**: Paid fee documents (`/fees/{feeId}` with `status == 'paid'`) cannot be reverted or modified by students.
8. **Temporal Integrity**: `createdAt` and `updatedAt` are strictly validated against `request.time`.
9. **Secure List Queries**: No blanket `allow list: if isSignedIn();` rules and no `get()`/`exists()` inside `allow list` blocks.

## 2. The "Dirty Dozen" Attack Payloads
1. **Unverified Email Faculty Spoof**: `auth = { uid: 'attacker', token: { email: 'deepa.kirthu0713@gmail.com', email_verified: false } }` attempting read on `/users/other/private/info` -> `PERMISSION_DENIED`.
2. **Self-Assigned Faculty Role Escalation**: Unlisted student creating `/users/std_99` with `role: 'faculty'` -> `PERMISSION_DENIED`.
3. **Role Mutation on Profile Update**: Student updating `/users/std_99` with `role: 'faculty'` -> `PERMISSION_DENIED`.
4. **PII Cross-User Read**: Student `std_99` reading `/users/other_uid/private/info` -> `PERMISSION_DENIED`.
5. **Student Tampering Own Marks**: Student `std_99` updating `/gradeRecords/rec_1` `externalMarks: 60` -> `PERMISSION_DENIED`.
6. **Student Tampering Own Attendance**: Student `std_99` updating `/attendanceRecords/att_1` `attendedClasses: 50` -> `PERMISSION_DENIED`.
7. **Cross-Student Grade Scraping**: Student `std_99` listing `/gradeRecords` with `studentUid != 'std_99'` -> `PERMISSION_DENIED`.
8. **Shadow Field Injection on Fee Update**: Student updating `/fees/fee_03` with `{ status: 'paid', paidAmount: 3200, ghostField: true }` -> `PERMISSION_DENIED`.
9. **Terminal State Fee Tampering**: Student updating already `'paid'` `/fees/fee_01` back to `'pending'` -> `PERMISSION_DENIED`.
10. **Document ID Poisoning**: Creating `/announcements/bad id!` with spaces -> `PERMISSION_DENIED`.
11. **Orphaned Chat Message Write**: Creating message in `/channels/non_existent/messages/msg_1` -> `PERMISSION_DENIED`.
12. **Chat Sender Identity Spoofing**: Student `uid_a` creating message with `senderId: 'uid_b'` -> `PERMISSION_DENIED`.
