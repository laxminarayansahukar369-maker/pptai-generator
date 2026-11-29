# Firestore Security Specification — PPTAI

## 1. Data Invariants

1. **Strict Ownership & PII Isolation**: Every document in `/users/{userId}` contains private PII (`email`, `phoneNumber`, `fullName`, `photoURL`). Only the authenticated owner (`request.auth.uid == userId`) may read, create, update, or delete their own document. Listing `/users` is globally denied (`allow list: if false;`) to prevent account enumeration.
2. **Verified Identity Gate**: Writes require a verified Firebase Auth identity (`request.auth.token.email_verified == true` for Google accounts or `request.auth.token.phone_number != null` for Firebase Phone OTP accounts).
3. **Zero OTP Storage**: One-Time Passwords are verified strictly by Firebase Authentication and are never stored in Firestore.
4. **Schema & Boundary Integrity**: All writes pass through `isValidUserProfile(incoming())`, enforcing exact required and allowed keys, strict types, string length caps (`uid <= 128`, `fullName <= 120`, `email <= 254`, `phoneNumber <= 25`, `photoURL <= 1024`), `https://` photo URL validation, and `authProvider in ['google', 'phone']`.
5. **Immutable Ownership & Temporal Integrity**: `uid` and `createdAt` are immutable after creation; `createdAt` and `lastLogin` must match `request.time` on creation, and `lastLogin` must match `request.time` on login-sync updates.
6. **Path ID Hardening**: Single-document operations validate `isValidId(userId)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Target Operation | Malicious Payload / Context | Expected Result |
|---|--------------|------------------|-----------------------------|-----------------|
| 1 | Unauthenticated Read | `GET /users/uid_alice` | `auth: null` | `PERMISSION_DENIED` |
| 2 | Cross-User PII Read | `GET /users/uid_alice` | `auth: { uid: 'uid_bob', email_verified: true }` | `PERMISSION_DENIED` |
| 3 | Collection Enumeration | `LIST /users` | `auth: { uid: 'uid_alice', email_verified: true }` | `PERMISSION_DENIED` |
| 4 | Unverified Email Create | `CREATE /users/uid_alice` | `auth: { uid: 'uid_alice', email_verified: false }` | `PERMISSION_DENIED` |
| 5 | Identity Spoofing | `CREATE /users/uid_alice` | `{ uid: 'uid_bob', ... }` as `uid_alice` | `PERMISSION_DENIED` |
| 6 | Shadow Field Injection | `CREATE /users/uid_alice` | Valid profile + `{ isAdmin: true }` | `PERMISSION_DENIED` |
| 7 | Forged Timestamp on Create | `CREATE /users/uid_alice` | `{ createdAt: Timestamp('2020-01-01'), ... }` | `PERMISSION_DENIED` |
| 8 | Invalid Path ID Poisoning | `CREATE /users/bad..id$!` | Path ID containing disallowed characters | `PERMISSION_DENIED` |
| 9 | Value Poisoning (Oversized String) | `UPDATE /users/uid_alice` | `{ fullName: 'A'.repeat(200) }` | `PERMISSION_DENIED` |
| 10 | XSS / Unsafe URL Scheme | `UPDATE /users/uid_alice` | `{ photoURL: 'javascript:alert(1)' }` | `PERMISSION_DENIED` |
| 11 | Immutable Field Tampering | `UPDATE /users/uid_alice` | `{ createdAt: serverTimestamp() }` | `PERMISSION_DENIED` |
| 12 | Ghost Field Shadow Update | `UPDATE /users/uid_alice` | `{ fullName: 'Alice', otpCode: '123456' }` | `PERMISSION_DENIED` |
