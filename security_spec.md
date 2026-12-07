# Selah Security Specification & Threat Model

## 1. Data Invariants
1. **Identity Isolation (PII Split)**: Email addresses, phone numbers, and PIN hashes live exclusively under `/users/{userId}/private/profile`, readable and writable only by `request.auth.uid == userId`.
2. **Owner-Only Private Studies**: `/users/{userId}/journal/{entryId}` and `/users/{userId}/bookmarks/{bookmarkId}` are strictly scoped to `request.auth.uid == userId` and enforce `data.userId == request.auth.uid`.
3. **Prayer Wall Integrity**: Every `/prayers/{prayerId}` document must have `authorId == request.auth.uid` on creation, `amenCount == 0` initially, `status == 'active'` initially, and server-validated timestamps (`request.time`).
4. **Atomic Amen Guarantee**: Incrementing `amenCount` by `+1` on `/prayers/{prayerId}` is only permitted alongside creating `/prayers/{prayerId}/amens/{request.auth.uid}` via `existsAfter` / `getAfter` batch atomicity.
5. **Terminal State Lock**: Once a prayer is marked `status == 'answered'`, content editing is locked unless performed by an administrator.
6. **Path & Size Hardening**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and every string/number field enforces explicit bounds matching `firebase-blueprint.json`.

## 2. Dirty Dozen Adversarial Payloads
1. **Shadow Admin Escalation**: Creating `/users/uid1` with `{ ..., isAdmin: true }` -> Rejected by `hasOnly(...)`.
2. **PII Leak Attempt**: Reading `/users/otherUid/private/profile` while signed in as `uid1` -> Rejected by owner check.
3. **Unverified Spoofed Write**: Creating a prayer with unverified email token -> Rejected by `isVerifiedUser()`.
4. **Author Impersonation**: Creating `/prayers/p1` with `authorId: "victim_uid"` -> Rejected by `data.authorId == request.auth.uid`.
5. **Inflated Amen Seed**: Creating `/prayers/p1` with `amenCount: 9999` -> Rejected by `data.amenCount == 0`.
6. **Direct Amen Tampering**: Updating `/prayers/p1` `amenCount` by `+10` without creating `/prayers/p1/amens/{uid}` -> Rejected by `amenCount == existing().amenCount + 1` and `existsAfter(...)`.
7. **Duplicate Amen Bypass**: Creating `/prayers/p1/amens/{otherUid}` -> Rejected by `amenUserId == request.auth.uid`.
8. **Backdated Timestamp Attack**: Creating a journal entry with `createdAt` set to a forged past date -> Rejected by `createdAt == request.time`.
9. **ID Poisoning**: Writing to `/prayers/<1500-char-id>` -> Rejected by `isValidId(prayerId)`.
10. **Denial-of-Wallet Payload**: Writing a 50KB `body` to `/prayers/p1` -> Rejected by `body.size() <= 1200`.
11. **Terminal State Mutation**: Modifying `title` or `body` of a prayer whose `status` is `'answered'` -> Rejected by terminal lock.
12. **Blanket List Scraping**: Querying `/users/{otherUid}/journal` without owner scope -> Rejected by `userId == request.auth.uid`.
