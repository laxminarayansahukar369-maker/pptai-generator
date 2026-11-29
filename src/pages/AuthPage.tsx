import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ClipboardEvent, FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { PROFILE_LIMITS } from '../lib/firebase.ts';
import { AppRoute } from '../types/auth.ts';

interface AuthPageProps {
  mode: 'login' | 'signup';
  onNavigate: (route: AppRoute) => void;
}

const AUTH_IMAGE_SRC = '/src/assets/images/auth_architectural_panel_1795875500039.jpg';

const COUNTRY_CODES = [
  { code: '+91', label: 'IN (+91)', maxDigits: 10 },
  { code: '+1', label: 'US (+1)', maxDigits: 10 },
  { code: '+44', label: 'UK (+44)', maxDigits: 10 },
  { code: '+61', label: 'AU (+61)', maxDigits: 9 },
  { code: '+65', label: 'SG (+65)', maxDigits: 8 },
  { code: '+971', label: 'AE (+971)', maxDigits: 9 },
];

const RESEND_COOLDOWN_SECONDS = 60;
const RECAPTCHA_CONTAINER_ID = 'kova-firebase-recaptcha';

function GoogleLogoIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3a7.17 7.17 0 0 1-10.67-3.76H1.39v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.39 14.34a7.21 7.21 0 0 1 0-4.68v-3.1H1.39a12 12 0 0 0 0 10.88l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.39 6.56l4 3.1A7.15 7.15 0 0 1 12 4.75Z"
      />
    </svg>
  );
}

export function AuthPage({ mode, onNavigate }: AuthPageProps) {
  const { signInWithGoogle, sendPhoneOtp, verifyPhoneOtp, clearPendingOtp } = useAuth();

  const [fullName, setFullName] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [mobileDigits, setMobileDigits] = useState('');
  const [step, setStep] = useState<'entry' | 'otp'>('entry');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [cooldown, setCooldown] = useState(0);

  const [googleBusy, setGoogleBusy] = useState(false);
  const [otpSendBusy, setOtpSendBusy] = useState(false);
  const [otpVerifyBusy, setOtpVerifyBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [sideImgFailed, setSideImgFailed] = useState(false);

  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Clear OTP state cleanly when toggling between login and signup routes
  useEffect(() => {
    setStep('entry');
    setOtpDigits(['', '', '', '', '', '']);
    setCooldown(0);
    setErrorMessage(null);
    setInfoMessage(null);
    clearPendingOtp();
  }, [mode, clearPendingOtp]);

  // Countdown timer for Resend OTP
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const selectedCountry =
    COUNTRY_CODES.find((c) => c.code === countryCode) || COUNTRY_CODES[0];

  const formattedE164 = `${countryCode}${mobileDigits}`;

  const validatePhoneInput = (): string | null => {
    if (!mobileDigits) {
      return 'Please enter your mobile number.';
    }
    if (countryCode === '+91') {
      if (mobileDigits.length !== 10) {
        return 'Enter a valid 10-digit Indian mobile number.';
      }
      if (!/^[6-9]\d{9}$/.test(mobileDigits)) {
        return 'Indian mobile numbers should start with 6, 7, 8, or 9.';
      }
    } else if (mobileDigits.length < 7 || mobileDigits.length > 15) {
      return 'Enter a valid mobile number without spaces or symbols.';
    }
    return null;
  };

  const handleGoogleAuth = async () => {
    setErrorMessage(null);
    setInfoMessage(null);
    setGoogleBusy(true);
    try {
      const trimmedName = mode === 'signup' ? fullName.trim() : undefined;
      await signInWithGoogle(trimmedName || undefined);
      onNavigate('/dashboard');
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Google authentication failed.'
      );
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleRequestOtp = async (event?: FormEvent) => {
    if (event) event.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    const validationError = validatePhoneInput();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setOtpSendBusy(true);
    try {
      await sendPhoneOtp(formattedE164, RECAPTCHA_CONTAINER_ID);
      setStep('otp');
      setOtpDigits(['', '', '', '', '', '']);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setInfoMessage(`A 6-digit verification code was sent to ${countryCode} ${mobileDigits}.`);
      window.setTimeout(() => {
        otpInputRefs.current[0]?.focus();
      }, 120);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to send OTP at this time.'
      );
    } finally {
      setOtpSendBusy(false);
    }
  };

  const handleVerifyOtp = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    const code = otpDigits.join('');
    if (code.length !== 6) {
      setErrorMessage('Enter all 6 digits of the SMS verification code.');
      return;
    }

    setOtpVerifyBusy(true);
    try {
      const trimmedName = mode === 'signup' ? fullName.trim() : undefined;
      await verifyPhoneOtp(code, trimmedName || undefined);
      onNavigate('/dashboard');
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'OTP verification failed.'
      );
    } finally {
      setOtpVerifyBusy(false);
    }
  };

  const handleOtpChange = (index: number, rawValue: string) => {
    const clean = rawValue.replace(/\D/g, '');
    if (!clean) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }

    if (clean.length > 1) {
      const sliced = clean.slice(0, 6).split('');
      setOtpDigits((prev) => {
        const next = [...prev];
        sliced.forEach((digit, offset) => {
          if (index + offset < 6) {
            next[index + offset] = digit;
          }
        });
        return next;
      });
      const focusIdx = Math.min(5, index + sliced.length);
      otpInputRefs.current[focusIdx]?.focus();
      return;
    }

    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = clean;
      return next;
    });

    if (index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    } else if (event.key === 'ArrowLeft' && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    } else if (event.key === 'ArrowRight' && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    event.preventDefault();
    const next = ['', '', '', '', '', ''];
    pasted.split('').forEach((digit, idx) => {
      next[idx] = digit;
    });
    setOtpDigits(next);
    const focusIdx = Math.min(5, pasted.length);
    otpInputRefs.current[focusIdx]?.focus();
  };

  const handleBackToPhoneEntry = () => {
    clearPendingOtp();
    setStep('entry');
    setOtpDigits(['', '', '', '', '', '']);
    setErrorMessage(null);
    setInfoMessage(null);
  };

  const formattedTimer = `00:${String(cooldown).padStart(2, '0')}`;
  const isAnyBusy = googleBusy || otpSendBusy || otpVerifyBusy;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F8F9FB] px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <div className="mx-auto max-w-5xl">
        <div className="grid grid-cols-1 items-stretch overflow-hidden rounded-2xl border border-[#E2E6EE] bg-white lg:grid-cols-12">
          {/* Architectural Left Visual Panel (Desktop) */}
          <div className="relative hidden lg:col-span-5 lg:block">
            {!sideImgFailed ? (
              <img
                src={AUTH_IMAGE_SRC}
                alt="Minimalist architectural concrete courtyard against a clear cobalt sky"
                referrerPolicy="no-referrer"
                onError={() => setSideImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#1D4ED8]" />
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-[#0F141E]/85 via-[#0F141E]/35 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 p-8 text-white">
              <p className="font-mono text-xs tracking-wide text-white/80">
                Firebase Authentication
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold leading-snug text-white">
                {mode === 'signup'
                  ? 'One verified identity across every session.'
                  : 'Welcome back to your private workspace.'}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-white/85">
                Sign in with Google or verify via +91 SMS OTP. Your profile is stored securely in
                Cloud Firestore under your unique Firebase UID.
              </p>
            </div>
          </div>

          {/* Right Auth Form Column */}
          <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-7">
            <div>
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs font-medium text-[#1D4ED8]">
                  {mode === 'signup' ? 'Create Account' : 'Member Sign In'}
                </p>
                <div className="flex items-center gap-1.5 text-xs text-[#525C6E]">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Protected by Firebase</span>
                </div>
              </div>

              <h1
                className="mt-3 font-display text-2xl font-bold tracking-tight text-[#0F141E] sm:text-3xl"
                style={{ textWrap: 'balance' }}
              >
                {step === 'otp'
                  ? 'Verify your mobile number'
                  : mode === 'signup'
                    ? 'Create your Kova account'
                    : 'Sign in to Kova'}
              </h1>

              <p className="mt-2 text-sm leading-relaxed text-[#525C6E]">
                {step === 'otp'
                  ? `Enter the 6-digit SMS code sent to ${countryCode} ${mobileDigits}.`
                  : mode === 'signup'
                    ? 'Register instantly with Google or your mobile number. Returning accounts link automatically without duplicates.'
                    : 'Choose Google OAuth or your verified mobile number to access your dashboard.'}
              </p>

              {/* Inline Error & Status Alerts (Explicit icon + text, never hue-only) */}
              {errorMessage && (
                <div
                  role="alert"
                  className="mt-6 flex items-start gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#B91C1C]" aria-hidden="true" />
                  <p className="leading-relaxed">{errorMessage}</p>
                </div>
              )}

              {infoMessage && !errorMessage && (
                <div
                  role="status"
                  className="mt-6 flex items-start gap-3 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-3 text-sm text-[#166534]"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
                  <p className="leading-relaxed">{infoMessage}</p>
                </div>
              )}

              <AnimatePresence mode="wait">
                {step === 'entry' ? (
                  <motion.div
                    key="phone-entry"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-7"
                  >
                    {/* Optional Full Name input on Sign Up */}
                    {mode === 'signup' && (
                      <div className="mb-5">
                        <label
                          htmlFor="signup-fullname"
                          className="block text-xs font-medium text-[#0F141E]"
                        >
                          Full Name <span className="font-normal text-[#525C6E]">(optional for Google, recommended for Mobile OTP)</span>
                        </label>
                        <input
                          id="signup-fullname"
                          type="text"
                          value={fullName}
                          maxLength={PROFILE_LIMITS.fullNameMax}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g. Aarav Sharma"
                          autoComplete="name"
                          disabled={isAnyBusy}
                          className="mt-1.5 h-11 w-full rounded-lg border border-[#D5DCE6] bg-white px-3.5 text-sm text-[#0F141E] placeholder-[#8A94A6] transition-colors focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 focus:outline-none disabled:bg-[#F8F9FB]"
                        />
                      </div>
                    )}

                    {/* Option A: Continue with Google */}
                    <button
                      type="button"
                      onClick={handleGoogleAuth}
                      disabled={isAnyBusy}
                      className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-3 rounded-lg border border-[#D5DCE6] bg-white px-4 py-2.5 text-sm font-medium text-[#0F141E] transition-colors duration-150 hover:border-[#94A3B8] hover:bg-[#F8F9FB] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {googleBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
                      ) : (
                        <GoogleLogoIcon />
                      )}
                      <span>
                        {googleBusy ? 'Connecting to Google...' : 'Continue with Google'}
                      </span>
                    </button>

                    {/* Divider */}
                    <div className="my-6 flex items-center gap-3">
                      <div className="h-px flex-1 bg-[#E2E6EE]" />
                      <span className="text-xs text-[#525C6E]">or continue with mobile number</span>
                      <div className="h-px flex-1 bg-[#E2E6EE]" />
                    </div>

                    {/* Option B: Continue with Mobile Number (+91 default) */}
                    <form onSubmit={handleRequestOtp} className="space-y-4">
                      <div>
                        <label
                          htmlFor="mobile-number-input"
                          className="block text-xs font-medium text-[#0F141E]"
                        >
                          Mobile Number
                        </label>
                        <div className="mt-1.5 flex gap-2">
                          <select
                            aria-label="Country code"
                            value={countryCode}
                            onChange={(e) => {
                              setCountryCode(e.target.value);
                              setErrorMessage(null);
                            }}
                            disabled={isAnyBusy}
                            className="h-11 w-28 shrink-0 cursor-pointer rounded-lg border border-[#D5DCE6] bg-[#F8F9FB] px-2.5 font-mono text-xs font-medium text-[#0F141E] transition-colors focus:border-[#1D4ED8] focus:bg-white focus:ring-2 focus:ring-[#1D4ED8]/15 focus:outline-none disabled:opacity-60"
                          >
                            {COUNTRY_CODES.map((item) => (
                              <option key={item.code} value={item.code}>
                                {item.label}
                              </option>
                            ))}
                          </select>

                          <div className="relative flex-1">
                            <Smartphone
                              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A94A6]"
                              aria-hidden="true"
                            />
                            <input
                              id="mobile-number-input"
                              type="tel"
                              inputMode="numeric"
                              autoComplete="tel-national"
                              value={mobileDigits}
                              maxLength={selectedCountry.maxDigits + 4}
                              onChange={(e) => {
                                const onlyDigits = e.target.value.replace(/\D/g, '');
                                setMobileDigits(onlyDigits.slice(0, countryCode === '+91' ? 10 : 15));
                                if (errorMessage) setErrorMessage(null);
                              }}
                              placeholder={countryCode === '+91' ? '9876543210' : 'Phone number'}
                              disabled={isAnyBusy}
                              className="h-11 w-full rounded-lg border border-[#D5DCE6] bg-white pl-9 pr-3.5 font-mono text-sm tracking-wide text-[#0F141E] placeholder-[#8A94A6] tabular-nums transition-colors focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 focus:outline-none disabled:bg-[#F8F9FB]"
                            />
                          </div>
                        </div>
                        <p className="mt-1.5 text-xs text-[#525C6E]">
                          {countryCode === '+91'
                            ? 'Enter a 10-digit Indian mobile number. Protected by Firebase reCAPTCHA.'
                            : 'Enter digits only without leading zeros. Protected by Firebase reCAPTCHA.'}
                        </p>
                      </div>

                      <button
                        type="submit"
                        disabled={isAnyBusy}
                        className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {otpSendBusy ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            <span>Verifying reCAPTCHA & Sending OTP...</span>
                          </>
                        ) : (
                          <span>Send 6-Digit OTP</span>
                        )}
                      </button>
                    </form>
                  </motion.div>
                ) : (
                  <motion.div
                    key="otp-verify"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="mt-7"
                  >
                    <form onSubmit={handleVerifyOtp} className="space-y-5">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-xs font-medium text-[#0F141E]">
                            6-Digit Verification Code
                          </label>
                          <button
                            type="button"
                            onClick={handleBackToPhoneEntry}
                            disabled={otpVerifyBusy}
                            className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#1D4ED8] transition-colors hover:text-[#1E40AF] disabled:opacity-60"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Change number</span>
                          </button>
                        </div>

                        <div
                          className="mt-3 grid grid-cols-6 gap-2 sm:gap-3"
                          role="group"
                          aria-label="6-digit OTP verification code"
                        >
                          {otpDigits.map((digit, index) => (
                            <input
                              key={index}
                              ref={(el) => {
                                otpInputRefs.current[index] = el;
                              }}
                              type="text"
                              inputMode="numeric"
                              autoComplete={index === 0 ? 'one-time-code' : 'off'}
                              maxLength={6}
                              value={digit}
                              aria-label={`OTP digit ${index + 1}`}
                              onChange={(e) => handleOtpChange(index, e.target.value)}
                              onKeyDown={(e) => handleOtpKeyDown(index, e)}
                              onPaste={handleOtpPaste}
                              disabled={otpVerifyBusy}
                              className="h-12 w-full rounded-lg border border-[#D5DCE6] bg-white text-center font-mono text-lg font-semibold text-[#0F141E] tabular-nums transition-colors focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 focus:outline-none disabled:bg-[#F8F9FB] sm:h-14"
                            />
                          ))}
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={otpVerifyBusy || otpDigits.join('').length !== 6}
                        className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {otpVerifyBusy ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            <span>Verifying OTP...</span>
                          </>
                        ) : (
                          <span>Verify & Continue</span>
                        )}
                      </button>

                      {/* Resend OTP with Countdown Timer */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E6EE] pt-4 text-xs">
                        <span className="text-[#525C6E]">Didn&apos;t receive the SMS?</span>
                        {cooldown > 0 ? (
                          <span className="font-mono font-medium text-[#525C6E] tabular-nums">
                            Resend OTP in {formattedTimer}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleRequestOtp()}
                            disabled={otpSendBusy || otpVerifyBusy}
                            className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#1D4ED8] transition-colors hover:text-[#1E40AF] disabled:opacity-60"
                          >
                            <RefreshCw
                              className={`h-3.5 w-3.5 ${otpSendBusy ? 'animate-spin' : ''}`}
                              aria-hidden="true"
                            />
                            <span>{otpSendBusy ? 'Resending...' : 'Resend OTP'}</span>
                          </button>
                        )}
                      </div>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Invisible Firebase reCAPTCHA mount container */}
              <div id={RECAPTCHA_CONTAINER_ID} className="mt-2" />
            </div>

            {/* Footer switch link & privacy note */}
            <div className="mt-8 border-t border-[#E2E6EE] pt-5">
              <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <p className="text-xs text-[#525C6E]">
                  {mode === 'signup' ? 'Already have an account?' : 'New to Kova?'}{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate(mode === 'signup' ? '/login' : '/signup')}
                    className="cursor-pointer font-semibold text-[#1D4ED8] hover:text-[#1E40AF] hover:underline"
                  >
                    {mode === 'signup' ? 'Sign in' : 'Create an account'}
                  </button>
                </p>
                <div className="flex items-center gap-1.5 text-xs text-[#525C6E]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                  <span>OTPs are never stored</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
