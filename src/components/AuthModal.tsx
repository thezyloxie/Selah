import React, { useEffect, useRef, useState } from 'react';
import {
  ConfirmationResult,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { AlertCircle, CheckCircle2, Phone, ShieldCheck, X } from 'lucide-react';
import {
  appleProvider,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type { BibleVersionId } from '../data/bibleBooks';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  preferredVersion: BibleVersionId;
  onSuccess?: (user: User) => void;
}

const COUNTRY_CODES = [
  { label: 'Nigeria (+234)', code: '+234' },
  { label: 'United Kingdom (+44)', code: '+44' },
  { label: 'United States / Canada (+1)', code: '+1' },
  { label: 'Ghana (+233)', code: '+233' },
  { label: 'Kenya (+254)', code: '+254' },
  { label: 'South Africa (+27)', code: '+27' },
];

export async function syncUserProfilesOnSignIn(
  user: User,
  preferredVersion: BibleVersionId
): Promise<void> {
  const publicRef = doc(db, 'users', user.uid);
  const privateRef = doc(db, 'users', user.uid, 'private', 'profile');

  const safeDisplayName = (
    user.displayName ||
    (user.phoneNumber ? `Pilgrim ${user.phoneNumber.slice(-4)}` : null) ||
    (user.email ? user.email.split('@')[0] : null) ||
    'Anglican Pilgrim'
  ).slice(0, 80);

  const providerId = user.providerData[0]?.providerId || 'firebase';

  try {
    const publicSnap = await getDoc(publicRef);
    if (!publicSnap.exists()) {
      await setDoc(publicRef, {
        uid: user.uid,
        displayName: safeDisplayName,
        preferredBibleVersion: preferredVersion,
        churchDiocese: 'Church of Nigeria (Anglican Communion)',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
  }

  try {
    const privateSnap = await getDoc(privateRef);
    if (!privateSnap.exists()) {
      await setDoc(privateRef, {
        uid: user.uid,
        ...(user.email ? { email: user.email.slice(0, 160) } : {}),
        ...(user.phoneNumber ? { phoneNumber: user.phoneNumber.slice(0, 32) } : {}),
        providerId: providerId.slice(0, 40),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/private/profile`);
  }
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  preferredVersion,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'providers' | 'phone'>('providers');
  const [countryCode, setCountryCode] = useState('+234');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [providerHelp, setProviderHelp] = useState<string | null>(null);
  const recaptchaRef = useRef<HTMLDivElement | null>(null);
  const verifierRef = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setErrorMsg(null);
      setProviderHelp(null);
      setConfirmationResult(null);
      setOtpCode('');
      if (verifierRef.current) {
        try {
          verifierRef.current.clear();
        } catch {
          // ignore
        }
        verifierRef.current = null;
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const formatAuthError = (err: unknown, providerLabel: string) => {
    const code = (err as { code?: string })?.code || '';
    const message = err instanceof Error ? err.message : 'Sign-in could not be completed.';
    if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
      setProviderHelp(
        `${providerLabel} sign-in needs to be enabled in your Firebase Console: open Authentication -> Sign-in method -> enable ${providerLabel}. Google sign-in works immediately.`
      );
      setErrorMsg(`${providerLabel} provider is not yet enabled in Firebase Console.`);
      return;
    }
    if (code === 'auth/popup-closed-by-user') {
      setErrorMsg('Sign-in window was closed before completion.');
      return;
    }
    if (code === 'auth/unauthorized-domain') {
      setErrorMsg('Add this app domain to Firebase Console -> Authentication -> Settings -> Authorized domains.');
      return;
    }
    setErrorMsg(message);
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setErrorMsg(null);
    setProviderHelp(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await syncUserProfilesOnSignIn(cred.user, preferredVersion);
      onSuccess?.(cred.user);
      onClose();
    } catch (err) {
      formatAuthError(err, 'Google');
    } finally {
      setBusy(false);
    }
  };

  const handleAppleSignIn = async () => {
    setBusy(true);
    setErrorMsg(null);
    setProviderHelp(null);
    try {
      const cred = await signInWithPopup(auth, appleProvider);
      await syncUserProfilesOnSignIn(cred.user, preferredVersion);
      onSuccess?.(cred.user);
      onClose();
    } catch (err) {
      formatAuthError(err, 'Apple');
    } finally {
      setBusy(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = phoneDigits.replace(/\D/g, '').replace(/^0+/, '');
    if (cleaned.length < 7 || cleaned.length > 14) {
      setErrorMsg('Please enter a valid mobile phone number.');
      return;
    }
    const fullPhone = `${countryCode}${cleaned}`;
    setBusy(true);
    setErrorMsg(null);
    setProviderHelp(null);
    try {
      if (!verifierRef.current && recaptchaRef.current) {
        verifierRef.current = new RecaptchaVerifier(auth, recaptchaRef.current, {
          size: 'invisible',
        });
      }
      if (!verifierRef.current) {
        throw new Error('Verification container unavailable.');
      }
      const result = await signInWithPhoneNumber(auth, fullPhone, verifierRef.current);
      setConfirmationResult(result);
    } catch (err) {
      formatAuthError(err, 'Phone');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmationResult || otpCode.trim().length < 6) {
      setErrorMsg('Enter the 6-digit verification code sent by SMS.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const cred = await confirmationResult.confirm(otpCode.trim());
      await syncUserProfilesOnSignIn(cred.user, preferredVersion);
      onSuccess?.(cred.user);
      onClose();
    } catch (err) {
      formatAuthError(err, 'Phone');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md bg-[#F9F8F5] border border-stone-200 rounded-2xl p-6 sm:p-8 shadow-xl relative">
        <button
          onClick={onClose}
          aria-label="Close sign-in dialog"
          className="absolute top-4 right-4 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-200/60 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <p className="text-xs font-medium tracking-wider text-stone-500">
          Selah Sanctuary Account
        </p>
        <h2 id="auth-modal-title" className="mt-1 text-2xl font-serif font-semibold text-stone-900">
          Sign in to sync your walk
        </h2>
        <p className="mt-2 text-sm text-stone-600 leading-relaxed">
          Save devotional streaks, private prayer journals, Scripture highlights, and join the prayer wall across web, Android, and iOS.
        </p>

        {errorMsg && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50/80 p-3.5 text-xs text-red-900 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
            <div>
              <p className="font-medium">{errorMsg}</p>
              {providerHelp && <p className="mt-1 text-red-800/90 leading-relaxed">{providerHelp}</p>}
            </div>
          </div>
        )}

        {mode === 'providers' ? (
          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={busy}
              className="w-full min-h-[48px] flex items-center justify-center gap-3 rounded-xl bg-white border border-stone-300 px-4 py-3 text-sm font-medium text-stone-900 hover:bg-stone-50 transition-colors disabled:opacity-60"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Continue with Google
            </button>

            <button
              type="button"
              onClick={handleAppleSignIn}
              disabled={busy}
              className="w-full min-h-[48px] flex items-center justify-center gap-3 rounded-xl bg-stone-900 px-4 py-3 text-sm font-medium text-white hover:bg-stone-800 transition-colors disabled:opacity-60"
            >
              <svg className="w-5 h-5 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
              </svg>
              Continue with Apple
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('phone');
                setErrorMsg(null);
                setProviderHelp(null);
              }}
              disabled={busy}
              className="w-full min-h-[48px] flex items-center justify-center gap-3 rounded-xl bg-[#1B2A4A] px-4 py-3 text-sm font-medium text-white hover:bg-[#142038] transition-colors disabled:opacity-60"
            >
              <Phone className="w-4 h-4 shrink-0" />
              Continue with Phone Number
            </button>
          </div>
        ) : (
          <div className="mt-6">
            {!confirmationResult ? (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">
                    Country / Region
                  </label>
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-stone-300 bg-white px-3 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#1B2A4A]"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">
                    Mobile Phone Number
                  </label>
                  <div className="flex gap-2">
                    <span className="min-h-[44px] px-3 flex items-center rounded-xl border border-stone-200 bg-stone-100 text-sm font-medium text-stone-700 tabular-nums">
                      {countryCode}
                    </span>
                    <input
                      type="tel"
                      inputMode="tel"
                      placeholder="803 123 4567"
                      value={phoneDigits}
                      onChange={(e) => setPhoneDigits(e.target.value)}
                      required
                      className="flex-1 min-h-[44px] rounded-xl border border-stone-300 bg-white px-3.5 text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#1B2A4A]"
                    />
                  </div>
                </div>
                <div ref={recaptchaRef} />
                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setMode('providers')}
                    className="min-h-[44px] px-4 rounded-xl border border-stone-300 text-sm font-medium text-stone-700 hover:bg-stone-100 transition-colors"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="flex-1 min-h-[44px] rounded-xl bg-[#1B2A4A] px-4 text-sm font-medium text-white hover:bg-[#142038] transition-colors disabled:opacity-60"
                  >
                    {busy ? 'Sending SMS...' : 'Send Verification Code'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
                  <span>Verification code sent to {countryCode} {phoneDigits}.</span>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-700 mb-1.5">
                    6-Digit SMS Code
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    required
                    className="w-full min-h-[48px] rounded-xl border border-stone-300 bg-white px-4 text-center text-lg tracking-widest font-medium tabular-nums text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#1B2A4A]"
                  />
                </div>
                <div className="flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setConfirmationResult(null)}
                    className="min-h-[44px] px-4 rounded-xl border border-stone-300 text-sm font-medium text-stone-700 hover:bg-stone-100 transition-colors"
                  >
                    Change Number
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="flex-1 min-h-[44px] rounded-xl bg-[#1B2A4A] px-4 text-sm font-medium text-white hover:bg-[#142038] transition-colors disabled:opacity-60"
                  >
                    {busy ? 'Verifying...' : 'Verify & Sign In'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-stone-200 flex items-center gap-2 text-xs text-stone-500">
          <ShieldCheck className="w-4 h-4 shrink-0 text-[#1B2A4A]" />
          <span>Private journal &amp; contact details stay strictly isolated to your account.</span>
        </div>
      </div>
    </div>
  );
};
