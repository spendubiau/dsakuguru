# Security Specification — Pak Guru Asari Firestore Rules

## 1. Data Invariants
1. Every document in `/teachingSessions/{sessionId}` MUST belong to a verified authenticated teacher (`teacherId == request.auth.uid && request.auth.token.email_verified == true`).
2. A teacher can ONLY read (`get`, `list`), create, or delete their own teaching sessions (`resource.data.teacherId == request.auth.uid`), with verified Admin (`www.asari.im@gmail.com` + `email_verified == true`) override for admin oversight.
3. Teaching session records are immutable archives after creation (`allow update: if false;`), preventing post-hoc tampering or update-gap shadow field injection.
4. Every document in `/adminSettings/{teacherId}` MUST have document ID equal to `request.auth.uid` (and equal to `data.teacherId`), enforce all 12 exact fields via `hasAll`/`hasOnly`, keep `teacherId` and `createdAt` immutable on updates, and enforce `updatedAt == request.time`.
5. `allow list` on `/adminSettings/{teacherId}` is explicitly `false` (single-doc owner get only).
6. Every document in `/classRosters/{rosterDocId}` MUST belong to a verified authenticated teacher (`teacherId == request.auth.uid`), enforce exact 7 fields via `hasAll`/`hasOnly`, bound `students` list to `<= 60` with first-element map shape check (`['id', 'number', 'name']`), enforce immutable `teacherId`, `classId`, and `createdAt` on updates, and require `updatedAt == request.time`.
7. Every document in `/attendanceRecords/{recordDocId}` MUST belong to a verified authenticated teacher (`teacherId == request.auth.uid`), enforce exact 6 fields via `hasAll`/`hasOnly`, validate `date` strictly as `^\d{4}-\d{2}-\d{2}$` (WITA Sulawesi Tengah calendar day), bound `statuses` map to `<= 60` entries, enforce immutable `teacherId`, `classId`, `date`, and `createdAt` on updates, and require `updatedAt == request.time`.
8. `allow list` on `/classRosters` and `/attendanceRecords` strictly evaluates `existing().teacherId == request.auth.uid || isAdmin()` (never delegated to client).
9. All string fields enforce strict `.size()` upper bounds matching `firebase-blueprint.json`.
10. Default-deny catch-all (`match /{document=**} { allow read, write: if false; }`) blocks any undefined collection or path.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: `get /attendanceRecords/rec1` or `get /classRosters/r1` or `get /teachingSessions/sess1` with `auth = null`.
2. **Unverified Email Admin Spoof**: `get /attendanceRecords/rec1` or `get /adminSettings/uid1` with `auth.token.email == 'www.asari.im@gmail.com'` and `email_verified == false`.
3. **Identity Spoofing**: `create /attendanceRecords/rec1` or `create /classRosters/r1` where `teacherId = "victim_uid"` while `auth.uid = "attacker_uid"`.
4. **Cross-Tenant Get**: `get /attendanceRecords/victim_rec` or `get /classRosters/victim_roster` as non-admin `attacker_uid`.
5. **Unscoped List Scraping**: `list /adminSettings` (explicitly denied) or `list /attendanceRecords` / `list /classRosters` without `where('teacherId', '==', uid)`.
6. **Shadow Field Injection**: `create /attendanceRecords/rec1` adding ghost key `approvedBy: "admin"` or `create /classRosters/r1` adding `role: "superadmin"`.
7. **Timestamp Forgery**: `create` or `update` on `/attendanceRecords/{id}` or `/classRosters/{id}` with client-supplied `updatedAt != request.time` or `createdAt != request.time`.
8. **Immutable Field Mutation**: `update /attendanceRecords/rec1` attempting to modify `date`, `classId`, `createdAt`, or `teacherId`.
9. **Denial-of-Wallet Oversized Payload**: `create /classRosters/r1` with 61+ students or `create /attendanceRecords/rec1` with 61+ entries in `statuses` or oversized `className` (> 30 chars).
10. **ID Poisoning**: `create /attendanceRecords/bad$$id!with spaces` failing `isValidId`.
11. **Malformed WITA Date Injection**: `create /attendanceRecords/rec1` with `date: "08/12/2026"` failing `^\d{4}-\d{2}-\d{2}$`.
12. **Archive Tampering (Update)**: `update /teachingSessions/sess1` attempting to mutate `criticalThinkingScore` or `teacherId`.
