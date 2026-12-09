# Hotel Palace — Security Rules Specification (Phase 0 TDD)

## 1. Data & Access Invariants

1. **Default Deny**: Any collection or subcollection outside the 11 explicit collections is denied read and write.
2. **RBAC Enforcement**:
   - `admin`: full management of all content, reviews, messages, bookingClicks, settings, users, and activityLog.
   - `editor`: manages `pages`, `rooms`, `services`, `gallery`, `faq`, `nearby`, and `reviews`. Cannot read/write `messages`, `bookingClicks`, `settings`, `users`, or `activityLog` (except creating own activityLog entries).
   - `reception`: reads `messages` (and updates `status` + `updatedAt` only) and reads `bookingClicks`. Cannot modify content, delete messages, or access `settings`, `users`, or `activityLog`.
   - **Inactive staff (`active == false`)**: Treated as unauthenticated for all staff permissions.
3. **Immutable Fields**:
   - `rooms.slug` is immutable after creation.
   - `createdAt` is immutable on all updated documents and must equal `request.time` on creation.
   - `updatedAt` must equal `request.time` on creation and update.
4. **No Self-Privilege Escalation**:
   - No user (including an admin) may alter their own `role` or `active` flag on `/users/{uid}`.
   - Guests cannot create `/users/{uid}` documents or spoof admin email without `email_verified == true`.
5. **Public Query Boundaries**:
   - Public reads on `rooms`, `services`, `gallery`, `faq`, `nearby` are allowed ONLY when `resource.data.visible == true`.
   - Public reads on `reviews` are allowed ONLY when `resource.data.status == 'approved'`.
   - `messages`, `bookingClicks`, `users`, and `activityLog` are strictly private (no public reads).
6. **Guest Write Constraints**:
   - Guest `reviews`: `status == 'pending'`, `source == 'guest'`, `rating` integer 1–5, bounded string lengths, exact allowed keys only.
   - Guest `messages`: `status == 'new'`, bounded lengths, exact allowed keys only.
   - Guest `bookingClicks`: exact allowed keys only (`roomId`, `roomName`, `lang`, `createdAt`), never updatable or deletable.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **Editor reading guest PII (`messages`)**: `GET /messages/{id}` as `editor` -> DENY.
2. **Reception modifying a room**: `UPDATE /rooms/{id}` as `reception` -> DENY.
3. **Guest auto-approving a review**: `CREATE /reviews/{id}` with `{ status: "approved", source: "guest", rating: 5, ... }` -> DENY.
4. **Guest spoofing admin review source**: `CREATE /reviews/{id}` with `{ status: "pending", source: "admin", ... }` -> DENY.
5. **Guest shadow field injection on message**: `CREATE /messages/{id}` with extra field `isVip: true` -> DENY.
6. **Reception editing message text instead of status**: `UPDATE /messages/{id}` changing `message` field as `reception` -> DENY.
7. **Reception deleting a message**: `DELETE /messages/{id}` as `reception` -> DENY.
8. **Admin mutating own role / deactivating self**: `UPDATE /users/{adminUid}` changing `role` or `active` -> DENY.
9. **Editor mutating room `slug` after creation**: `UPDATE /rooms/{id}` changing `slug` -> DENY.
10. **Forged activity log identity**: `CREATE /activityLog/{id}` with `uid != request.auth.uid` or `userName != users[uid].name` -> DENY.
11. **Unverified email spoofing bootstrapped admin**: `WRITE /settings/hotel` with `email == 'maheralmohamed15@gmail.com'` and `email_verified == false` -> DENY.
12. **Public listing hidden rooms / pending reviews**: `LIST /rooms` without `visible == true` filter, or `GET /rooms/{hiddenId}` unauthenticated -> DENY.
