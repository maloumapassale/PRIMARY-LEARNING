# Security Specification — Passale (Enseignants, Parents & Élèves)

## 1. Data Invariants
1. **Owner-Only Profiles (`/users/{userId}`)**: A user profile belongs strictly to `request.auth.uid`. No user can read or modify another user's profile.
2. **Classroom Ownership (`/classrooms/{classId}`)**: Every classroom has an immutable `teacherUid` matching the verified creator's `request.auth.uid`. Only that teacher (or verified admin) can modify or delete the classroom.
3. **Student Roster Integrity (`/classrooms/{classId}/students/{studentId}`)**: Students exist only under an existing `classrooms/{classId}` document owned by `teacherUid`. Only the classroom's teacher can add or remove students. A signed-in parent can only claim an unclaimed student (`parentUid == ''`) atomically alongside creating their `parentLinks/{uid}` document, and can subsequently update only homework score fields on their own linked child.
4. **Parent Link Verification (`/classrooms/{classId}/parentLinks/{parentUid}`)**: A parent link document ID must match `request.auth.uid`, and can only be created if the referenced student exists and is atomically linked to `request.auth.uid`.
5. **Homework Deployment & Terminal Archival (`/classrooms/{classId}/homeworks/{homeworkId}`)**: Only the classroom's teacher can deploy or archive homework. Archived homework is terminally locked against further non-admin edits.
6. **Immutable Score Submissions (`/classrooms/{classId}/submissions/{submissionId}`)**: Only a verified parent linked to both the classroom and the specific `studentId` can submit a quiz score (`0..5`), stamped with server `request.time`.
7. **Scoped Real-Time Alerts (`/classrooms/{classId}/notifications/{notificationId}`)**: Only the classroom teacher can emit `homework_deployed` alerts, and only a linked parent in that classroom can emit `score_submitted` alerts.

## 2. The "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. **Identity Spoofing on Classroom Create**: `{ id: "c1", teacherUid: "otherUserUid", ... }` by `userA` -> Denied (`incoming().teacherUid == request.auth.uid`).
2. **Unverified Email Write**: Signed-in user with `email_verified: false` attempting to create a classroom -> Denied (`isVerified()`).
3. **Shadow Field Injection ("Ghost Field")**: Creating a student with an extra `isVerifiedAdmin: true` field -> Denied (`keys().hasOnly(...)`).
4. **ID Poisoning (Resource Exhaustion)**: Creating a document with a 1.5KB junk ID or `bad$id` -> Denied (`isValidId()`).
5. **Value Poisoning on Score**: Submitting `score: 999` or `score: "cinq"` -> Denied (`score is int && score >= 0 && score <= 5`).
6. **Cross-Student Hijack by Parent**: Parent A attempting to submit homework scores on Student B (`parentUid: "parentB"`) -> Denied (`existing().parentUid == request.auth.uid`).
7. **Orphaned Student Write**: Creating `/classrooms/nonexistent/students/s1` -> Denied (`isClassTeacher(classId)`).
8. **Client-Spoofed Timestamp**: Sending `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()` -> Denied (`createdAt == request.time`).
9. **Terminal State Bypass**: Teacher updating an `archived` homework back to `active` -> Denied (`existing().status != 'archived'`).
10. **PII / Profile Scraping**: Authenticated user B attempting `get` or `list` on `/users/userA` -> Denied (`uid == request.auth.uid`).
11. **Parent Escalation on Student Roster**: Linked parent trying to overwrite `firstName`, `teacherUid`, or `parentUid` during score submission -> Denied (`affectedKeys().hasOnly(...)`).
12. **Fake Teacher Alert**: Linked parent trying to broadcast `type: "homework_deployed"` notification -> Denied (`type == 'homework_deployed' && isClassTeacher(classId)`).
