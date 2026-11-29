export type AuthProviderType = 'google' | 'phone';

export type AppRoute = '/' | '/login' | '/signup' | '/dashboard';

export type DashboardTab = 'overview' | 'profile' | 'settings';

export interface UserProfileRecord {
  uid: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  photoURL: string;
  authProvider: AuthProviderType;
  createdAt: Date | null;
  lastLogin: Date | null;
}

export interface ProfileEditInput {
  fullName: string;
  email: string;
  phoneNumber: string;
  photoURL: string;
}
