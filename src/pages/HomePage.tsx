import { ArrowRight, CheckCircle2, Lock, ShieldCheck, Smartphone } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { AppRoute } from '../types/auth.ts';

interface HomePageProps {
  onNavigate: (route: AppRoute, hash?: string) => void;
}

const HERO_IMAGE_SRC = '/src/assets/images/hero_modern_workspace_1795875499215.jpg';

const SCHEMA_FIELDS = [
  { field: 'uid', type: 'string', description: 'Unique Firebase Auth UID matching the Firestore document ID' },
  { field: 'fullName', type: 'string', description: 'Display name captured from Google OAuth or user registration' },
  { field: 'email', type: 'string', description: 'Verified email address associated with the member account' },
  { field: 'phoneNumber', type: 'string', description: 'E.164 mobile number verified via Firebase Phone OTP' },
  { field: 'photoURL', type: 'string', description: 'HTTPS profile image URL from Google or user profile edit' },
  { field: 'authProvider', type: 'enum', description: 'Authentication channel used ("google" or "phone")' },
  { field: 'createdAt', type: 'timestamp', description: 'Immutable server timestamp set on initial registration' },
  { field: 'lastLogin', type: 'timestamp', description: 'Server timestamp updated automatically on each sign-in' },
];

export function HomePage({ onNavigate }: HomePageProps) {
  const { user, authReady } = useAuth();
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const isSignedIn = authReady && Boolean(user);

  return (
    <div className="bg-[#F8F9FB] text-[#0F141E]">
      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 lg:px-8 lg:pb-24 lg:pt-20">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-between lg:col-span-6">
            <div>
              <p className="text-sm font-medium text-[#1D4ED8]">
                Firebase Authentication · Cloud Firestore
              </p>
              <h1
                className="mt-4 font-display font-bold tracking-tight text-[#0F141E]"
                style={{
                  fontSize: 'clamp(2.25rem, 4vw, 3.5rem)',
                  lineHeight: 1.08,
                  textWrap: 'balance',
                }}
              >
                Passwordless member accounts, built for trust.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-[#525C6E]">
                Kova pairs Google OAuth and +91 mobile OTP verification with private Cloud
                Firestore user profiles. Every session persists reliably across devices while
                strict owner-only rules isolate personal data.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate(isSignedIn ? '/dashboard' : '/signup')}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#1E40AF] whitespace-nowrap"
                >
                  <span>{isSignedIn ? 'Go to Your Dashboard' : 'Create Free Account'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                {!isSignedIn && (
                  <button
                    type="button"
                    onClick={() => onNavigate('/login')}
                    className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-[#D5DCE6] bg-white px-5 py-2.5 text-sm font-medium text-[#0F141E] transition-colors duration-150 hover:bg-[#F1F3F7] whitespace-nowrap"
                  >
                    Sign In
                  </button>
                )}
              </div>
            </div>

            <div className="mt-10 border-t border-[#E2E6EE] pt-6">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-[#525C6E]">
                <span>Google OAuth 2.0</span>
                <span aria-hidden="true">·</span>
                <span>India +91 SMS OTP</span>
                <span aria-hidden="true">·</span>
                <span>reCAPTCHA Protected</span>
                <span aria-hidden="true">·</span>
                <span>Owner-Only Firestore Rules</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] overflow-hidden rounded-2xl border border-[#E2E6EE] bg-[#E9EDF4] sm:min-h-[360px]">
              {!heroImgFailed ? (
                <img
                  src={HERO_IMAGE_SRC}
                  alt="Minimalist architectural workspace bathed in natural morning light"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full min-h-[320px] flex-col items-center justify-center bg-gradient-to-br from-[#EEF2F9] to-[#DCE4F2] p-8 text-center">
                  <ShieldCheck className="h-10 w-10 text-[#1D4ED8]" aria-hidden="true" />
                  <p className="mt-3 font-display text-base font-semibold text-[#0F141E]">
                    Kova Identity Workspace
                  </p>
                  <p className="mt-1 text-xs text-[#525C6E]">
                    Protected Firebase Authentication & Cloud Firestore
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities — Asymmetric Bento Grid */}
      <section className="border-t border-[#E2E6EE] bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2
              className="font-display text-2xl font-bold tracking-tight text-[#0F141E] sm:text-3xl"
              style={{ textWrap: 'balance' }}
            >
              Two verified sign-in channels, one unified profile store.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#525C6E]">
              Built directly on the Firebase Web SDK with zero demo stubs or simulated tokens.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Capability 01 */}
            <article className="flex flex-col justify-between rounded-2xl border border-[#E2E6EE] bg-[#F8F9FB] p-7 lg:col-span-7">
              <div>
                <p className="font-mono text-xs font-medium text-[#1D4ED8] tabular-nums">01.</p>
                <h3 className="mt-3 font-display text-xl font-bold text-[#0F141E]">
                  Continue with Google OAuth
                </h3>
                <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-[#525C6E]">
                  Opens Google account selection via Firebase popup authentication, retrieves your
                  verified full name, email address, and profile photo, and provisions your
                  private Firestore record automatically without creating duplicates.
                </p>
              </div>
              <div className="mt-6 flex items-center gap-2 text-xs font-medium text-[#0F141E]">
                <CheckCircle2 className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                <span>Auto-registers new users and updates lastLogin for returning members</span>
              </div>
            </article>

            {/* Capability 02 */}
            <article className="flex flex-col justify-between rounded-2xl border border-[#E2E6EE] bg-white p-7 lg:col-span-5">
              <div>
                <p className="font-mono text-xs font-medium text-[#1D4ED8] tabular-nums">02.</p>
                <h3 className="mt-3 font-display text-xl font-bold text-[#0F141E]">
                  Mobile OTP Authentication (+91)
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#525C6E]">
                  Defaults to India (+91) with 10-digit input validation, invisible Firebase
                  reCAPTCHA protection, a dedicated 6-digit OTP grid, and a 60-second resend
                  countdown. OTP codes are never stored in Firestore.
                </p>
              </div>
              <div className="mt-6 flex items-center gap-2 text-xs font-medium text-[#0F141E]">
                <Smartphone className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                <span>Real Firebase Phone Auth + reCAPTCHA verification</span>
              </div>
            </article>

            {/* Capability 03 */}
            <article className="flex flex-col justify-between rounded-2xl border border-[#E2E6EE] bg-white p-7 lg:col-span-5">
              <div>
                <p className="font-mono text-xs font-medium text-[#1D4ED8] tabular-nums">03.</p>
                <h3 className="mt-3 font-display text-xl font-bold text-[#0F141E]">
                  Protected Member Dashboard
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#525C6E]">
                  Unauthenticated requests to the dashboard redirect automatically to sign-in.
                  Once authenticated, your session persists across browser refreshes with live
                  profile editing and instant logout.
                </p>
              </div>
              <div className="mt-6 flex items-center gap-2 text-xs font-medium text-[#0F141E]">
                <Lock className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                <span>Local browser persistence synced via onAuthStateChanged</span>
              </div>
            </article>

            {/* Capability 04 */}
            <article className="flex flex-col justify-between rounded-2xl border border-[#E2E6EE] bg-[#F8F9FB] p-7 lg:col-span-7">
              <div>
                <p className="font-mono text-xs font-medium text-[#1D4ED8] tabular-nums">04.</p>
                <h3 className="mt-3 font-display text-xl font-bold text-[#0F141E]">
                  UID-Keyed Cloud Firestore Profiles
                </h3>
                <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-[#525C6E]">
                  Every member document is stored at <code className="font-mono text-xs">users/&#123;uid&#125;</code>{' '}
                  using the Firebase Authentication UID as the canonical document ID. Real-time{' '}
                  <code className="font-mono text-xs">onSnapshot</code> listeners keep profile
                  edits synchronized immediately.
                </p>
              </div>
              <div className="mt-6 flex items-center gap-2 text-xs font-medium text-[#0F141E]">
                <ShieldCheck className="h-4 w-4 text-[#15803D]" aria-hidden="true" />
                <span>Zero duplicate accounts · Server-validated timestamps</span>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Security & Firestore Data Schema Section */}
      <section id="security" className="border-t border-[#E2E6EE] bg-[#F8F9FB] py-16 lg:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-sm font-medium text-[#1D4ED8]">Security Architecture</p>
              <h2
                className="mt-3 font-display text-2xl font-bold tracking-tight text-[#0F141E] sm:text-3xl"
                style={{ textWrap: 'balance' }}
              >
                Strict owner-only Firestore rules from day one.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#525C6E]">
                Personal profile data is isolated behind verified Firebase Authentication tokens
                and schema-validated Firestore Security Rules.
              </p>

              <ul className="mt-8 space-y-4 border-t border-[#E2E6EE] pt-6 text-sm text-[#0F141E]">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                  <span>
                    <strong>Default-Deny Baseline:</strong> All unmapped paths are rejected;
                    collection-wide <code className="font-mono text-xs">list</code> queries on{' '}
                    <code className="font-mono text-xs">users</code> are blocked to prevent PII scraping.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                  <span>
                    <strong>Verified Ownership:</strong> Reads, creates, updates, and deletes
                    require <code className="font-mono text-xs">request.auth.uid == userId</code>{' '}
                    plus verified email or phone auth.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                  <span>
                    <strong>Immutable Audit Fields:</strong> <code className="font-mono text-xs">uid</code>{' '}
                    and server-set <code className="font-mono text-xs">createdAt</code> cannot be
                    altered after account creation.
                  </span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-2xl border border-[#E2E6EE] bg-white">
                <div className="flex items-center justify-between border-b border-[#E2E6EE] px-6 py-4">
                  <h3 className="font-display text-sm font-semibold text-[#0F141E]">
                    Cloud Firestore Collection Schema
                  </h3>
                  <span className="font-mono text-xs text-[#525C6E]">users/&#123;uid&#125;</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E2E6EE] bg-[#F8F9FB] text-xs font-medium text-[#525C6E]">
                        <th className="px-6 py-3">Field</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-6 py-3">Purpose</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E6EE]">
                      {SCHEMA_FIELDS.map((row) => (
                        <tr key={row.field} className="transition-colors hover:bg-[#F8F9FB]">
                          <td className="px-6 py-3 font-mono text-xs font-medium text-[#0F141E] whitespace-nowrap">
                            {row.field}
                          </td>
                          <td className="px-4 py-3 font-mono text-xs text-[#1D4ED8] whitespace-nowrap">
                            {row.type}
                          </td>
                          <td className="px-6 py-3 text-xs leading-relaxed text-[#525C6E]">
                            {row.description}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Conversion Band */}
      <section className="border-t border-[#E2E6EE] bg-white py-16">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F141E]">
              Ready to test live Firebase authentication?
            </h2>
            <p className="mt-1.5 text-sm text-[#525C6E]">
              Sign in with Google or verify a +91 mobile number to open your member dashboard.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(isSignedIn ? '/dashboard' : '/signup')}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
          >
            <span>{isSignedIn ? 'Open Dashboard' : 'Create Account'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E2E6EE] bg-[#F8F9FB] py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 text-xs text-[#525C6E]">
            <span className="font-display text-sm font-bold text-[#0F141E]">Kova</span>
            <span aria-hidden="true">·</span>
            <span>Firebase Authentication & Cloud Firestore</span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#525C6E]">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="cursor-pointer transition-colors hover:text-[#0F141E]"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="cursor-pointer transition-colors hover:text-[#0F141E]"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/signup')}
              className="cursor-pointer transition-colors hover:text-[#0F141E]"
            >
              Sign Up
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              className="cursor-pointer transition-colors hover:text-[#0F141E]"
            >
              Dashboard
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
