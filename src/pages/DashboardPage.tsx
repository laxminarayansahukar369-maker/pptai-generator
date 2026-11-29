import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Phone,
  RefreshCw,
  Settings,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { FIREBASE_PROJECT_ID, PROFILE_LIMITS } from '../lib/firebase.ts';
import { AppRoute, DashboardTab } from '../types/auth.ts';

interface DashboardPageProps {
  onNavigate: (route: AppRoute) => void;
}

function formatDateTime(date: Date | null): string {
  if (!date) return 'Syncing...';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function getInitials(name: string, email: string, phone: string): string {
  const source = name.trim() || email.split('@')[0] || phone.slice(-4) || 'K';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const {
    user,
    profile,
    profileLoading,
    profileError,
    updateProfile,
    refreshProfile,
    deleteProfileData,
    logout,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [copiedUid, setCopiedUid] = useState(false);

  // Edit Profile form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Account Settings state
  const [loggingOut, setLoggingOut] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deletingProfile, setDeletingProfile] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  // Sync form inputs whenever Firestore profile updates
  useEffect(() => {
    if (!profile) return;
    setFullName(profile.fullName);
    setEmail(profile.email);
    setPhoneNumber(profile.phoneNumber);
    setPhotoURL(profile.photoURL);
    setAvatarFailed(false);
  }, [profile]);

  if (!user) return null;

  const displayName =
    profile?.fullName || user.displayName || user.email?.split('@')[0] || 'Kova Member';
  const displayEmail = profile?.email || user.email || '';
  const displayPhone = profile?.phoneNumber || user.phoneNumber || '';
  const displayPhoto = profile?.photoURL || user.photoURL || '';
  const providerLabel =
    profile?.authProvider === 'phone' ? 'Mobile OTP (+91)' : 'Google OAuth';
  const initials = getInitials(displayName, displayEmail, displayPhone);

  const handleCopyUid = async () => {
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopiedUid(true);
      window.setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const handleSaveProfile = async (event: FormEvent) => {
    event.preventDefault();
    setSaveError(null);
    setSaveSuccess(null);
    setSavingProfile(true);
    try {
      await updateProfile({
        fullName,
        email,
        phoneNumber,
        photoURL,
      });
      setSaveSuccess('Your profile changes were saved to Cloud Firestore.');
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : 'Unable to save profile updates.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleResetProfileForm = () => {
    if (!profile) return;
    setFullName(profile.fullName);
    setEmail(profile.email);
    setPhoneNumber(profile.phoneNumber);
    setPhotoURL(profile.photoURL);
    setSaveError(null);
    setSaveSuccess(null);
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      onNavigate('/login');
    } finally {
      setLoggingOut(false);
    }
  };

  const handleDeleteAccountRecord = async () => {
    setSettingsError(null);
    setDeletingProfile(true);
    try {
      await deleteProfileData();
      onNavigate('/login');
    } catch (error) {
      setSettingsError(
        error instanceof Error
          ? error.message
          : 'Could not delete your Firestore profile record.'
      );
      setDeletingProfile(false);
    }
  };

  const tabLabel =
    activeTab === 'overview'
      ? 'Overview'
      : activeTab === 'profile'
        ? 'Edit Profile'
        : 'Account Settings';

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F8F9FB]">
      <div className="mx-auto flex max-w-6xl flex-col lg:flex-row">
        {/* Desktop Sidebar (260px) */}
        <aside className="hidden w-[260px] shrink-0 border-r border-[#E2E6EE] bg-white lg:flex lg:min-h-[calc(100vh-4rem)] lg:flex-col lg:justify-between">
          <div className="p-6">
            {/* Member identity summary */}
            <div className="flex items-center gap-3 pb-6 border-b border-[#E2E6EE]">
              {displayPhoto && !avatarFailed ? (
                <img
                  src={displayPhoto}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="h-11 w-11 shrink-0 rounded-full border border-[#E2E6EE] object-cover"
                />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1D4ED8]/10 font-display text-sm font-bold text-[#1D4ED8]">
                  {initials}
                </div>
              )}
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-semibold text-[#0F141E]">
                  {displayName}
                </p>
                <p className="truncate text-xs text-[#525C6E]">{providerLabel}</p>
              </div>
            </div>

            {/* Sidebar navigation */}
            <nav aria-label="Dashboard sections" className="mt-5 space-y-1">
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                  activeTab === 'overview'
                    ? 'bg-[#1D4ED8]/10 text-[#1D4ED8]'
                    : 'text-[#525C6E] hover:bg-[#F8F9FB] hover:text-[#0F141E]'
                }`}
              >
                <UserIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Overview</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('profile');
                  setSaveSuccess(null);
                  setSaveError(null);
                }}
                className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                  activeTab === 'profile'
                    ? 'bg-[#1D4ED8]/10 text-[#1D4ED8]'
                    : 'text-[#525C6E] hover:bg-[#F8F9FB] hover:text-[#0F141E]'
                }`}
              >
                <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Edit Profile</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('settings');
                  setConfirmDelete(false);
                  setSettingsError(null);
                }}
                className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                  activeTab === 'settings'
                    ? 'bg-[#1D4ED8]/10 text-[#1D4ED8]'
                    : 'text-[#525C6E] hover:bg-[#F8F9FB] hover:text-[#0F141E]'
                }`}
              >
                <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Account Settings</span>
              </button>
            </nav>
          </div>

          <div className="border-t border-[#E2E6EE] p-6">
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#D5DCE6] bg-white px-4 text-sm font-medium text-[#0F141E] transition-colors hover:bg-[#F8F9FB] disabled:opacity-60"
            >
              {loggingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <LogOut className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{loggingOut ? 'Signing Out...' : 'Log Out'}</span>
            </button>
          </div>
        </aside>

        {/* Main Workspace Column */}
        <div className="min-w-0 flex-1">
          {/* Top Breadcrumb Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E6EE] bg-white px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-[#525C6E]">Dashboard</span>
              <span aria-hidden="true" className="text-[#94A3B8]">
                /
              </span>
              <span className="font-semibold text-[#0F141E]">{tabLabel}</span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => void refreshProfile()}
                disabled={profileLoading}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#D5DCE6] bg-white px-3 text-xs font-medium text-[#0F141E] transition-colors hover:bg-[#F8F9FB] disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${profileLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Sync</span>
              </button>

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#D5DCE6] bg-white px-3 text-xs font-medium text-[#0F141E] transition-colors hover:bg-[#F8F9FB] disabled:opacity-60 whitespace-nowrap lg:hidden"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Log Out</span>
              </button>
            </div>
          </div>

          {/* Mobile & Tablet Segmented Tab Bar */}
          <div className="border-b border-[#E2E6EE] bg-white px-4 py-2.5 sm:px-6 lg:hidden">
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#F1F3F7] p-1">
              {(
                [
                  { id: 'overview', label: 'Overview' },
                  { id: 'profile', label: 'Edit Profile' },
                  { id: 'settings', label: 'Settings' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-10 cursor-pointer rounded-md px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-white text-[#0F141E] shadow-xs'
                      : 'text-[#525C6E] hover:text-[#0F141E]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Main Dashboard Content */}
          <div className="p-4 sm:p-6 lg:p-8">
            {profileError && (
              <div
                role="alert"
                className="mb-6 flex items-start gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" aria-hidden="true" />
                <p>{profileError}</p>
              </div>
            )}

            {/* TAB 1: OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* Welcome Header */}
                <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
                  <div>
                    <p className="text-xs font-medium text-[#1D4ED8]">Member Workspace</p>
                    <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#0F141E] sm:text-3xl">
                      Welcome back, {displayName}
                    </h1>
                    <p className="mt-1.5 text-sm text-[#525C6E]">
                      Your profile and authentication session are synchronized in real time with
                      Cloud Firestore.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('profile')}
                    className="inline-flex min-h-10 cursor-pointer items-center rounded-lg bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
                  >
                    Edit Profile
                  </button>
                </div>

                {/* Primary Profile Identity Card */}
                <section className="rounded-2xl border border-[#E2E6EE] bg-white p-6">
                  {profileLoading && !profile ? (
                    <div className="flex animate-pulse items-center gap-5">
                      <div className="h-16 w-16 rounded-full bg-[#E2E6EE]" />
                      <div className="space-y-2.5 flex-1">
                        <div className="h-5 w-44 rounded bg-[#E2E6EE]" />
                        <div className="h-4 w-64 rounded bg-[#F1F3F7]" />
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-4">
                        {displayPhoto && !avatarFailed ? (
                          <img
                            src={displayPhoto}
                            alt={displayName}
                            referrerPolicy="no-referrer"
                            onError={() => setAvatarFailed(true)}
                            className="h-16 w-16 shrink-0 rounded-full border border-[#E2E6EE] object-cover"
                          />
                        ) : (
                          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#1D4ED8]/10 font-display text-xl font-bold text-[#1D4ED8]">
                            {initials}
                          </div>
                        )}

                        <div className="min-w-0">
                          <h2 className="truncate font-display text-xl font-bold text-[#0F141E]">
                            {displayName}
                          </h2>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#525C6E]">
                            <span className="inline-flex items-center gap-1.5">
                              <Mail className="h-3.5 w-3.5 text-[#8A94A6]" aria-hidden="true" />
                              <span>{displayEmail || 'No email added'}</span>
                            </span>
                            <span className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums">
                              <Phone className="h-3.5 w-3.5 text-[#8A94A6]" aria-hidden="true" />
                              <span>{displayPhone || 'No mobile number added'}</span>
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-xs font-medium text-[#15803D]">
                        <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Verified {providerLabel}</span>
                      </div>
                    </div>
                  )}
                </section>

                {/* Structured Account Details Table */}
                <section className="overflow-hidden rounded-2xl border border-[#E2E6EE] bg-white">
                  <div className="flex items-center justify-between border-b border-[#E2E6EE] px-6 py-4">
                    <h3 className="font-display text-sm font-semibold text-[#0F141E]">
                      Firestore Profile Record
                    </h3>
                    <span className="font-mono text-xs text-[#525C6E]">
                      users/{user.uid.slice(0, 10)}…
                    </span>
                  </div>

                  <dl className="divide-y divide-[#E2E6EE] text-sm">
                    <div className="grid grid-cols-1 gap-2 px-6 py-4 sm:grid-cols-3 sm:items-center">
                      <dt className="text-xs font-medium text-[#525C6E]">Firebase UID</dt>
                      <dd className="flex items-center justify-between gap-3 sm:col-span-2">
                        <span className="truncate font-mono text-xs text-[#0F141E] tabular-nums">
                          {user.uid}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleCopyUid()}
                          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-[#E2E6EE] px-2.5 text-xs font-medium text-[#525C6E] transition-colors hover:bg-[#F8F9FB] hover:text-[#0F141E] shrink-0"
                        >
                          {copiedUid ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                              <span className="text-[#15803D]">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </dd>
                    </div>

                    <div className="grid grid-cols-1 gap-2 px-6 py-4 sm:grid-cols-3 sm:items-center">
                      <dt className="text-xs font-medium text-[#525C6E]">Full Name</dt>
                      <dd className="text-sm font-medium text-[#0F141E] sm:col-span-2">
                        {displayName}
                      </dd>
                    </div>

                    <div className="grid grid-cols-1 gap-2 px-6 py-4 sm:grid-cols-3 sm:items-center">
                      <dt className="text-xs font-medium text-[#525C6E]">Email Address</dt>
                      <dd className="text-sm text-[#0F141E] sm:col-span-2">
                        {displayEmail || 'Not linked'}
                      </dd>
                    </div>

                    <div className="grid grid-cols-1 gap-2 px-6 py-4 sm:grid-cols-3 sm:items-center">
                      <dt className="text-xs font-medium text-[#525C6E]">Mobile Number</dt>
                      <dd className="font-mono text-xs text-[#0F141E] tabular-nums sm:col-span-2">
                        {displayPhone || 'Not linked'}
                      </dd>
                    </div>

                    <div className="grid grid-cols-1 gap-2 px-6 py-4 sm:grid-cols-3 sm:items-center">
                      <dt className="text-xs font-medium text-[#525C6E]">Auth Provider</dt>
                      <dd className="text-sm text-[#0F141E] sm:col-span-2">{providerLabel}</dd>
                    </div>

                    <div className="grid grid-cols-1 gap-2 px-6 py-4 sm:grid-cols-3 sm:items-center">
                      <dt className="text-xs font-medium text-[#525C6E]">Account Created</dt>
                      <dd className="font-mono text-xs text-[#0F141E] tabular-nums sm:col-span-2">
                        {formatDateTime(profile?.createdAt ?? null)}
                      </dd>
                    </div>

                    <div className="grid grid-cols-1 gap-2 px-6 py-4 sm:grid-cols-3 sm:items-center">
                      <dt className="text-xs font-medium text-[#525C6E]">Last Sign-In</dt>
                      <dd className="font-mono text-xs text-[#0F141E] tabular-nums sm:col-span-2">
                        {formatDateTime(profile?.lastLogin ?? null)}
                      </dd>
                    </div>
                  </dl>
                </section>
              </div>
            )}

            {/* TAB 2: EDIT PROFILE */}
            {activeTab === 'profile' && (
              <div className="max-w-2xl space-y-6">
                <div>
                  <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F141E]">
                    Edit Profile
                  </h1>
                  <p className="mt-1.5 text-sm text-[#525C6E]">
                    Updates write directly to <code className="font-mono text-xs">users/{user.uid}</code>{' '}
                    after schema validation.
                  </p>
                </div>

                {saveError && (
                  <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" aria-hidden="true" />
                    <p>{saveError}</p>
                  </div>
                )}

                {saveSuccess && (
                  <div
                    role="status"
                    className="flex items-start gap-3 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-sm text-[#166534]"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                    <p>{saveSuccess}</p>
                  </div>
                )}

                <form
                  onSubmit={handleSaveProfile}
                  className="space-y-5 rounded-2xl border border-[#E2E6EE] bg-white p-6"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <label htmlFor="edit-fullname" className="text-xs font-medium text-[#0F141E]">
                        Full Name
                      </label>
                      <span className="font-mono text-xs text-[#8A94A6] tabular-nums">
                        {fullName.length}/{PROFILE_LIMITS.fullNameMax}
                      </span>
                    </div>
                    <input
                      id="edit-fullname"
                      type="text"
                      required
                      maxLength={PROFILE_LIMITS.fullNameMax}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="mt-1.5 h-11 w-full rounded-lg border border-[#D5DCE6] bg-white px-3.5 text-sm text-[#0F141E] transition-colors focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label htmlFor="edit-email" className="text-xs font-medium text-[#0F141E]">
                        Email Address
                      </label>
                      <span className="font-mono text-xs text-[#8A94A6] tabular-nums">
                        {email.length}/{PROFILE_LIMITS.emailMax}
                      </span>
                    </div>
                    <input
                      id="edit-email"
                      type="email"
                      maxLength={PROFILE_LIMITS.emailMax}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="mt-1.5 h-11 w-full rounded-lg border border-[#D5DCE6] bg-white px-3.5 text-sm text-[#0F141E] transition-colors focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label htmlFor="edit-phone" className="text-xs font-medium text-[#0F141E]">
                        Mobile Number (E.164 format)
                      </label>
                      <span className="font-mono text-xs text-[#8A94A6] tabular-nums">
                        {phoneNumber.length}/{PROFILE_LIMITS.phoneNumberMax}
                      </span>
                    </div>
                    <input
                      id="edit-phone"
                      type="tel"
                      maxLength={PROFILE_LIMITS.phoneNumberMax}
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+919876543210"
                      className="mt-1.5 h-11 w-full rounded-lg border border-[#D5DCE6] bg-white px-3.5 font-mono text-sm text-[#0F141E] tabular-nums transition-colors focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 focus:outline-none"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label htmlFor="edit-photo" className="text-xs font-medium text-[#0F141E]">
                        Profile Photo URL (HTTPS)
                      </label>
                      <span className="font-mono text-xs text-[#8A94A6] tabular-nums">
                        {photoURL.length}/{PROFILE_LIMITS.photoURLMax}
                      </span>
                    </div>
                    <input
                      id="edit-photo"
                      type="url"
                      maxLength={PROFILE_LIMITS.photoURLMax}
                      value={photoURL}
                      onChange={(e) => setPhotoURL(e.target.value)}
                      placeholder="https://..."
                      className="mt-1.5 h-11 w-full rounded-lg border border-[#D5DCE6] bg-white px-3.5 text-sm text-[#0F141E] transition-colors focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 focus:outline-none"
                    />
                    <p className="mt-1.5 text-xs text-[#525C6E]">
                      Leave blank to use your initials avatar, or provide a valid{' '}
                      <code className="font-mono">https://</code> image link.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 border-t border-[#E2E6EE] pt-5">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {savingProfile && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                      <span>{savingProfile ? 'Saving...' : 'Save Changes'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetProfileForm}
                      disabled={savingProfile}
                      className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-[#D5DCE6] bg-white px-4 py-2.5 text-sm font-medium text-[#0F141E] transition-colors hover:bg-[#F8F9FB] disabled:opacity-60"
                    >
                      Reset
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB 3: ACCOUNT SETTINGS */}
            {activeTab === 'settings' && (
              <div className="max-w-2xl space-y-6">
                <div>
                  <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F141E]">
                    Account Settings
                  </h1>
                  <p className="mt-1.5 text-sm text-[#525C6E]">
                    Manage session persistence, connected Firebase project details, and profile
                    data lifecycle.
                  </p>
                </div>

                {settingsError && (
                  <div
                    role="alert"
                    className="flex items-start gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" aria-hidden="true" />
                    <p>{settingsError}</p>
                  </div>
                )}

                {/* Session Persistence & Security */}
                <section className="rounded-2xl border border-[#E2E6EE] bg-white p-6">
                  <h2 className="font-display text-base font-bold text-[#0F141E]">
                    Session & Security
                  </h2>
                  <p className="mt-1 text-sm text-[#525C6E]">
                    Your Firebase session uses local browser persistence so refreshing or reopening
                    this tab keeps you signed in until you log out.
                  </p>

                  <dl className="mt-5 divide-y divide-[#E2E6EE] border-t border-[#E2E6EE] text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                      <dt className="text-xs font-medium text-[#525C6E]">Active Provider</dt>
                      <dd className="text-xs font-medium text-[#0F141E]">{providerLabel}</dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                      <dt className="text-xs font-medium text-[#525C6E]">Session Storage</dt>
                      <dd className="font-mono text-xs text-[#0F141E]">
                        browserLocalPersistence
                      </dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                      <dt className="text-xs font-medium text-[#525C6E]">Firebase Project</dt>
                      <dd className="font-mono text-xs text-[#0F141E]">{FIREBASE_PROJECT_ID}</dd>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                      <dt className="text-xs font-medium text-[#525C6E]">Data Isolation</dt>
                      <dd className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Owner-only Firestore rules</span>
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 border-t border-[#E2E6EE] pt-5">
                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={loggingOut}
                      className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#D5DCE6] bg-white px-4 py-2 text-sm font-medium text-[#0F141E] transition-colors hover:bg-[#F8F9FB] disabled:opacity-60"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      <span>{loggingOut ? 'Signing Out...' : 'Sign Out of This Device'}</span>
                    </button>
                  </div>
                </section>

                {/* Danger Zone: Delete Firestore Profile Document */}
                <section className="rounded-2xl border border-[#FECACA] bg-white p-6">
                  <h2 className="font-display text-base font-bold text-[#991B1B]">
                    Delete Profile Record
                  </h2>
                  <p className="mt-1 text-sm text-[#525C6E]">
                    Removes your <code className="font-mono text-xs">users/{user.uid}</code>{' '}
                    document from Cloud Firestore and signs you out immediately. Signing in again
                    later will create a fresh profile.
                  </p>

                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="mt-5 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2 text-sm font-medium text-[#B91C1C] transition-colors hover:bg-[#FEE2E2]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span>Delete My Firestore Profile</span>
                    </button>
                  ) : (
                    <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#FECACA] pt-4">
                      <button
                        type="button"
                        onClick={() => void handleDeleteAccountRecord()}
                        disabled={deletingProfile}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-[#B91C1C] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#991B1B] disabled:opacity-60"
                      >
                        {deletingProfile ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        )}
                        <span>{deletingProfile ? 'Deleting...' : 'Confirm Deletion'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        disabled={deletingProfile}
                        className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-[#D5DCE6] bg-white px-4 py-2 text-sm font-medium text-[#0F141E] transition-colors hover:bg-[#F8F9FB]"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </section>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
