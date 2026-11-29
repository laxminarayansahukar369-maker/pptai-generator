import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  User,
} from 'firebase/auth';
import {
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { AuthProviderType, ProfileEditInput, UserProfileRecord } from '../types/auth.ts';

// Resolve Firebase config from provisioned firebase-applet-config.json with optional VITE_ overrides
const resolvedConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || firebaseConfig.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || firebaseConfig.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || firebaseConfig.projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || firebaseConfig.storageBucket,
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || firebaseConfig.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || firebaseConfig.appId,
};

const resolvedDatabaseId =
  import.meta.env.VITE_FIREBASE_DATABASE_ID || firebaseConfig.firestoreDatabaseId;

export const FIREBASE_PROJECT_ID = resolvedConfig.projectId;
export const FIREBASE_AUTH_DOMAIN = resolvedConfig.authDomain;
export const FIREBASE_DATABASE_ID = resolvedDatabaseId;

export const app = initializeApp(resolvedConfig);
export const db = getFirestore(app, resolvedDatabaseId);
export const auth = getAuth(app);

// Maintain authenticated sessions securely across page reloads
void setPersistence(auth, browserLocalPersistence).catch(() => {
  // Fallback safely in restricted storage contexts
});

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const PROFILE_LIMITS = {
  uidMax: 128,
  fullNameMax: 120,
  emailMax: 254,
  phoneNumberMax: 25,
  photoURLMax: 1024,
  httpsPattern: /^(|https:\/\/.*)$/,
  idPattern: /^[a-zA-Z0-9_-]+$/,
} as const;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Startup connectivity verification against Cloud Firestore
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export function sanitizeString(value: string | null | undefined, maxLength: number): string {
  return (value ?? '').trim().slice(0, maxLength);
}

export function sanitizePhotoURL(value: string | null | undefined): string {
  const trimmed = sanitizeString(value, PROFILE_LIMITS.photoURLMax);
  if (!trimmed) return '';
  return PROFILE_LIMITS.httpsPattern.test(trimmed) ? trimmed : '';
}

export function detectAuthProvider(user: User): AuthProviderType {
  const providerIds = user.providerData.map((p) => p.providerId);
  if (providerIds.includes('phone') || (!user.email && Boolean(user.phoneNumber))) {
    return 'phone';
  }
  return 'google';
}

export function mapFirestoreUserDoc(
  uid: string,
  data: Record<string, unknown>
): UserProfileRecord {
  const toDate = (val: unknown): Date | null => {
    if (val instanceof Timestamp) return val.toDate();
    if (
      val &&
      typeof val === 'object' &&
      'toDate' in val &&
      typeof (val as { toDate: () => Date }).toDate === 'function'
    ) {
      return (val as { toDate: () => Date }).toDate();
    }
    return null;
  };

  return {
    uid: typeof data.uid === 'string' ? data.uid : uid,
    fullName: typeof data.fullName === 'string' ? data.fullName : '',
    email: typeof data.email === 'string' ? data.email : '',
    phoneNumber: typeof data.phoneNumber === 'string' ? data.phoneNumber : '',
    photoURL: typeof data.photoURL === 'string' ? data.photoURL : '',
    authProvider: data.authProvider === 'phone' ? 'phone' : 'google',
    createdAt: toDate(data.createdAt),
    lastLogin: toDate(data.lastLogin),
  };
}

/**
 * Prevents duplicate user documents by keying strictly on Firebase UID (`users/{uid}`).
 * Creates the profile on first authentication; updates `lastLogin` and missing fields on return.
 */
export async function syncUserProfileOnAuth(
  user: User,
  options?: { fullNameOverride?: string; providerOverride?: AuthProviderType }
): Promise<UserProfileRecord> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const provider: AuthProviderType = options?.providerOverride || detectAuthProvider(user);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const fallbackName =
    sanitizeString(options?.fullNameOverride, PROFILE_LIMITS.fullNameMax) ||
    sanitizeString(user.displayName, PROFILE_LIMITS.fullNameMax) ||
    (user.email ? sanitizeString(user.email.split('@')[0], PROFILE_LIMITS.fullNameMax) : '') ||
    (user.phoneNumber ? `Member ${user.phoneNumber.slice(-4)}` : 'Kova Member');

  const safeEmail = sanitizeString(user.email, PROFILE_LIMITS.emailMax);
  const safePhone = sanitizeString(user.phoneNumber, PROFILE_LIMITS.phoneNumberMax);
  const safePhoto = sanitizePhotoURL(user.photoURL);

  if (!existingSnap.exists()) {
    const newDocPayload = {
      uid: user.uid,
      fullName: fallbackName,
      email: safeEmail,
      phoneNumber: safePhone,
      photoURL: safePhoto,
      authProvider: provider,
      createdAt: serverTimestamp(),
      lastLogin: serverTimestamp(),
    };

    try {
      await setDoc(ref, newDocPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }

    return {
      uid: user.uid,
      fullName: fallbackName,
      email: safeEmail,
      phoneNumber: safePhone,
      photoURL: safePhoto,
      authProvider: provider,
      createdAt: new Date(),
      lastLogin: new Date(),
    };
  }

  const current = mapFirestoreUserDoc(user.uid, existingSnap.data());
  const nextFullName = current.fullName || fallbackName;
  const nextEmail = current.email || safeEmail;
  const nextPhone = current.phoneNumber || safePhone;
  const nextPhoto = current.photoURL || safePhoto;

  try {
    await updateDoc(ref, {
      fullName: sanitizeString(nextFullName, PROFILE_LIMITS.fullNameMax),
      email: sanitizeString(nextEmail, PROFILE_LIMITS.emailMax),
      phoneNumber: sanitizeString(nextPhone, PROFILE_LIMITS.phoneNumberMax),
      photoURL: sanitizePhotoURL(nextPhoto),
      authProvider: provider,
      lastLogin: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return {
    ...current,
    fullName: nextFullName,
    email: nextEmail,
    phoneNumber: nextPhone,
    photoURL: nextPhoto,
    authProvider: provider,
    lastLogin: new Date(),
  };
}

export async function updateUserProfileRecord(
  uid: string,
  input: ProfileEditInput
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);

  const sanitizedName = sanitizeString(input.fullName, PROFILE_LIMITS.fullNameMax);
  if (!sanitizedName) {
    throw new Error('Full name cannot be empty.');
  }

  const sanitizedPhoto = input.photoURL.trim();
  if (sanitizedPhoto && !PROFILE_LIMITS.httpsPattern.test(sanitizedPhoto)) {
    throw new Error('Profile photo URL must start with https://');
  }

  const sanitizedEmail = sanitizeString(input.email, PROFILE_LIMITS.emailMax);
  if (sanitizedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sanitizedEmail)) {
    throw new Error('Please enter a valid email address.');
  }

  const sanitizedPhone = sanitizeString(input.phoneNumber, PROFILE_LIMITS.phoneNumberMax);
  if (sanitizedPhone && !/^\+?[0-9\s-]{7,25}$/.test(sanitizedPhone)) {
    throw new Error('Please enter a valid phone number (e.g. +919876543210).');
  }

  const payload = {
    fullName: sanitizedName,
    email: sanitizedEmail,
    phoneNumber: sanitizedPhone,
    photoURL: sanitizePhotoURL(sanitizedPhoto),
  };

  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserProfileRecord(uid: string): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  try {
    await deleteDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: string }).code)
      : '';

  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled before finishing. Please try again.';
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in window. Allow popups for this site and retry.';
    case 'auth/cancelled-popup-request':
      return 'A sign-in window is already open. Complete it or try again.';
    case 'auth/invalid-phone-number':
      return 'Please enter a valid mobile number (10 digits for India +91).';
    case 'auth/missing-phone-number':
      return 'Enter your mobile number before requesting an OTP.';
    case 'auth/invalid-verification-code':
      return 'Incorrect 6-digit OTP. Double-check the SMS code and try again.';
    case 'auth/code-expired':
      return 'This OTP has expired. Use Resend OTP to receive a new code.';
    case 'auth/too-many-requests':
      return 'Too many verification attempts from this device. Wait a few minutes and try again.';
    case 'auth/quota-exceeded':
      return 'SMS quota exceeded for this Firebase project. Add test phone numbers in Firebase Console or check billing.';
    case 'auth/operation-not-allowed':
      return `Phone Sign-In is not yet enabled in Firebase Console. Enable Authentication -> Sign-in method -> Phone in project "${FIREBASE_PROJECT_ID}".`;
    case 'auth/billing-not-enabled':
      return `Firebase Phone SMS requires either the Blaze plan or test phone numbers configured under Authentication -> Sign-in method -> Phone in project "${FIREBASE_PROJECT_ID}".`;
    case 'auth/captcha-check-failed':
      return 'reCAPTCHA verification did not complete. Please retry sending the OTP.';
    case 'auth/unauthorized-domain':
      return `Add this website's hostname to Firebase Console -> Authentication -> Settings -> Authorized domains.`;
    default:
      if (error instanceof Error) {
        return error.message;
      }
      return 'Authentication could not be completed. Please try again.';
  }
}
