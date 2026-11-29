import {
  ConfirmationResult,
  onAuthStateChanged,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  auth,
  db,
  deleteUserProfileRecord,
  formatFirebaseAuthError,
  googleProvider,
  handleFirestoreError,
  mapFirestoreUserDoc,
  OperationType,
  syncUserProfileOnAuth,
  updateUserProfileRecord,
} from '../lib/firebase.ts';
import { ProfileEditInput, UserProfileRecord } from '../types/auth.ts';

interface AuthContextValue {
  user: User | null;
  profile: UserProfileRecord | null;
  authReady: boolean;
  profileLoading: boolean;
  profileError: string | null;
  hasPendingOtp: boolean;
  signInWithGoogle: (fullNameOverride?: string) => Promise<UserProfileRecord>;
  sendPhoneOtp: (e164Phone: string, recaptchaContainerId: string) => Promise<void>;
  verifyPhoneOtp: (otpCode: string, fullNameOverride?: string) => Promise<UserProfileRecord>;
  clearPendingOtp: () => void;
  updateProfile: (input: ProfileEditInput) => Promise<void>;
  refreshProfile: () => Promise<void>;
  deleteProfileData: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [hasPendingOtp, setHasPendingOtp] = useState(false);

  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);
  const recaptchaContainerIdRef = useRef<string | null>(null);
  const confirmationRef = useRef<ConfirmationResult | null>(null);
  const syncedUidRef = useRef<string | null>(null);

  const resetRecaptcha = useCallback(() => {
    if (recaptchaRef.current) {
      try {
        recaptchaRef.current.clear();
      } catch {
        // Ignore clear errors if DOM container unmounted
      }
      recaptchaRef.current = null;
    }
    if (recaptchaContainerIdRef.current) {
      const container = document.getElementById(recaptchaContainerIdRef.current);
      if (container) {
        container.innerHTML = '';
      }
    }
  }, []);

  // Track Firebase Auth session persistence across reloads
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfile(null);
        setProfileError(null);
        setProfileLoading(false);
        syncedUidRef.current = null;
      }
    });

    return () => {
      unsubscribe();
      resetRecaptcha();
    };
  }, [resetRecaptcha]);

  // Attach Firestore live profile listener strictly after auth readiness
  useEffect(() => {
    if (!authReady || !user) return;

    let isMounted = true;
    const path = `users/${user.uid}`;
    const userRef = doc(db, 'users', user.uid);
    setProfileLoading(true);
    setProfileError(null);

    const unsubscribe = onSnapshot(
      userRef,
      (snapshot) => {
        if (!isMounted) return;
        if (snapshot.exists()) {
          setProfile(mapFirestoreUserDoc(user.uid, snapshot.data()));
          setProfileLoading(false);
        } else if (syncedUidRef.current !== user.uid) {
          syncedUidRef.current = user.uid;
          void syncUserProfileOnAuth(user)
            .then((created) => {
              if (isMounted) {
                setProfile(created);
                setProfileLoading(false);
              }
            })
            .catch((err: unknown) => {
              if (isMounted) {
                setProfileError(
                  err instanceof Error ? err.message : 'Unable to initialize your profile.'
                );
                setProfileLoading(false);
              }
            });
        } else {
          setProfileLoading(false);
        }
      },
      (error) => {
        if (!isMounted) return;
        setProfileLoading(false);
        try {
          handleFirestoreError(error, OperationType.GET, path);
        } catch (wrapped) {
          setProfileError(
            wrapped instanceof Error
              ? 'Unable to load your profile from Cloud Firestore. Check security rules and connectivity.'
              : 'Unable to load profile.'
          );
        }
      }
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [authReady, user]);

  const signInWithGoogle = useCallback(
    async (fullNameOverride?: string): Promise<UserProfileRecord> => {
      try {
        const credential = await signInWithPopup(auth, googleProvider);
        syncedUidRef.current = credential.user.uid;
        const synced = await syncUserProfileOnAuth(credential.user, {
          fullNameOverride,
          providerOverride: 'google',
        });
        setProfile(synced);
        return synced;
      } catch (error) {
        throw new Error(formatFirebaseAuthError(error));
      }
    },
    []
  );

  const sendPhoneOtp = useCallback(
    async (e164Phone: string, recaptchaContainerId: string): Promise<void> => {
      try {
        recaptchaContainerIdRef.current = recaptchaContainerId;
        resetRecaptcha();

        const container = document.getElementById(recaptchaContainerId);
        if (!container) {
          throw new Error('reCAPTCHA container could not be initialized. Please reload and try again.');
        }

        const verifier = new RecaptchaVerifier(auth, recaptchaContainerId, {
          size: 'invisible',
        });
        recaptchaRef.current = verifier;
        await verifier.render();

        const confirmation = await signInWithPhoneNumber(auth, e164Phone, verifier);
        confirmationRef.current = confirmation;
        setHasPendingOtp(true);
      } catch (error) {
        resetRecaptcha();
        throw new Error(formatFirebaseAuthError(error));
      }
    },
    [resetRecaptcha]
  );

  const verifyPhoneOtp = useCallback(
    async (otpCode: string, fullNameOverride?: string): Promise<UserProfileRecord> => {
      if (!confirmationRef.current) {
        throw new Error('No active OTP verification session. Please request a new code.');
      }
      try {
        const credential = await confirmationRef.current.confirm(otpCode);
        confirmationRef.current = null;
        setHasPendingOtp(false);
        resetRecaptcha();
        syncedUidRef.current = credential.user.uid;
        const synced = await syncUserProfileOnAuth(credential.user, {
          fullNameOverride,
          providerOverride: 'phone',
        });
        setProfile(synced);
        return synced;
      } catch (error) {
        throw new Error(formatFirebaseAuthError(error));
      }
    },
    [resetRecaptcha]
  );

  const clearPendingOtp = useCallback(() => {
    confirmationRef.current = null;
    setHasPendingOtp(false);
    resetRecaptcha();
  }, [resetRecaptcha]);

  const updateProfile = useCallback(
    async (input: ProfileEditInput): Promise<void> => {
      if (!user) {
        throw new Error('You must be signed in to update your profile.');
      }
      await updateUserProfileRecord(user.uid, input);
    },
    [user]
  );

  const refreshProfile = useCallback(async (): Promise<void> => {
    if (!user) return;
    setProfileLoading(true);
    setProfileError(null);
    try {
      const synced = await syncUserProfileOnAuth(user);
      setProfile(synced);
    } catch (error) {
      setProfileError(
        error instanceof Error ? error.message : 'Unable to synchronize profile.'
      );
    } finally {
      setProfileLoading(false);
    }
  }, [user]);

  const deleteProfileData = useCallback(async (): Promise<void> => {
    if (!user) {
      throw new Error('You must be signed in to delete your profile record.');
    }
    const uid = user.uid;
    syncedUidRef.current = uid;
    await deleteUserProfileRecord(uid);
    clearPendingOtp();
    await signOut(auth);
    setProfile(null);
    setUser(null);
    syncedUidRef.current = null;
  }, [clearPendingOtp, user]);

  const logout = useCallback(async (): Promise<void> => {
    clearPendingOtp();
    await signOut(auth);
    setProfile(null);
    setUser(null);
    syncedUidRef.current = null;
  }, [clearPendingOtp]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        profileLoading,
        profileError,
        hasPendingOtp,
        signInWithGoogle,
        sendPhoneOtp,
        verifyPhoneOtp,
        clearPendingOtp,
        updateProfile,
        refreshProfile,
        deleteProfileData,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
