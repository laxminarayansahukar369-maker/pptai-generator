/**
 * Payload-First Security Rules Verification Suite (Dirty Dozen)
 *
 * Run against the Firebase Emulator Suite (`@firebase/rules-unit-testing`)
 * to assert every adversarial payload returns PERMISSION_DENIED.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified?: boolean; phone_number?: string } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Read',
    operation: 'get',
    path: '/users/uid_alice',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-User PII Read',
    operation: 'get',
    path: '/users/uid_alice',
    auth: { uid: 'uid_bob', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Users Collection Enumeration',
    operation: 'list',
    path: '/users',
    auth: { uid: 'uid_alice', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified Email Create',
    operation: 'create',
    path: '/users/uid_alice',
    auth: { uid: 'uid_alice', email_verified: false },
    payload: {
      uid: 'uid_alice',
      fullName: 'Alice',
      email: 'alice@gmail.com',
      phoneNumber: '',
      photoURL: '',
      authProvider: 'google',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Identity Spoofing in Payload UID',
    operation: 'create',
    path: '/users/uid_alice',
    auth: { uid: 'uid_alice', email_verified: true },
    payload: {
      uid: 'uid_bob',
      fullName: 'Alice',
      email: 'alice@gmail.com',
      phoneNumber: '',
      photoURL: '',
      authProvider: 'google',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow Field Injection on Create',
    operation: 'create',
    path: '/users/uid_alice',
    auth: { uid: 'uid_alice', email_verified: true },
    payload: {
      uid: 'uid_alice',
      fullName: 'Alice',
      email: 'alice@gmail.com',
      phoneNumber: '',
      photoURL: '',
      authProvider: 'google',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Client-Forged Timestamp on Create',
    operation: 'create',
    path: '/users/uid_alice',
    auth: { uid: 'uid_alice', email_verified: true },
    payload: {
      uid: 'uid_alice',
      fullName: 'Alice',
      email: 'alice@gmail.com',
      phoneNumber: '',
      photoURL: '',
      authProvider: 'google',
      createdAt: '2020-01-01T00:00:00Z',
      lastLogin: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Path Variable ID Poisoning',
    operation: 'create',
    path: '/users/bad..id$!',
    auth: { uid: 'bad..id$!', email_verified: true },
    payload: {
      uid: 'bad..id$!',
      fullName: 'Attacker',
      email: 'a@gmail.com',
      phoneNumber: '',
      photoURL: '',
      authProvider: 'google',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Value Poisoning Oversized fullName',
    operation: 'update',
    path: '/users/uid_alice',
    auth: { uid: 'uid_alice', email_verified: true },
    payload: {
      fullName: 'A'.repeat(200),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Unsafe javascript: photoURL Scheme',
    operation: 'update',
    path: '/users/uid_alice',
    auth: { uid: 'uid_alice', email_verified: true },
    payload: {
      photoURL: 'javascript:alert(1)',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Immutable createdAt Tampering',
    operation: 'update',
    path: '/users/uid_alice',
    auth: { uid: 'uid_alice', email_verified: true },
    payload: {
      createdAt: '2026-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Ghost Field Shadow Update (otpCode)',
    operation: 'update',
    path: '/users/uid_alice',
    auth: { uid: 'uid_alice', phone_number: '+919876543210' },
    payload: {
      fullName: 'Alice',
      otpCode: '123456',
    },
    expected: 'PERMISSION_DENIED',
  },
];
