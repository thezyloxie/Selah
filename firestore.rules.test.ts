/**
 * Security Rule Verification Harness for Selah
 * Documents expected ALLOW / DENY behavior for the Dirty Dozen payloads
 * against firestore.rules using @firebase/rules-unit-testing when run with Firebase Emulator.
 */
export const DIRTY_DOZEN_CASES = [
  { name: 'Shadow admin field on user profile create', path: 'users/u1', expected: 'DENY' },
  { name: 'Read another user private PII profile', path: 'users/u2/private/profile', expected: 'DENY' },
  { name: 'Unverified account creating prayer request', path: 'prayers/p1', expected: 'DENY' },
  { name: 'Author spoofing on prayer creation', path: 'prayers/p2', expected: 'DENY' },
  { name: 'Non-zero initial amenCount on prayer creation', path: 'prayers/p3', expected: 'DENY' },
  { name: 'Direct amenCount increment without atomic amens doc', path: 'prayers/p1', expected: 'DENY' },
  { name: 'Creating amen doc under another user UID', path: 'prayers/p1/amens/u2', expected: 'DENY' },
  { name: 'Forged historical createdAt timestamp on journal entry', path: 'users/u1/journal/j1', expected: 'DENY' },
  { name: 'Oversized document ID (>128 chars)', path: 'prayers/' + 'a'.repeat(150), expected: 'DENY' },
  { name: 'Oversized prayer body (>1200 chars)', path: 'prayers/p4', expected: 'DENY' },
  { name: 'Mutating prayer body after status is answered', path: 'prayers/p5', expected: 'DENY' },
  { name: 'Listing another user private journal entries', path: 'users/u2/journal', expected: 'DENY' },
] as const;
