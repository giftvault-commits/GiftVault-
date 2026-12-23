import { type FormEvent, useEffect, useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  ensureUserAccountAndBonus,
  getAuthErrorMessage,
  WELCOME_BONUS_AMOUNT,
} from '../lib/walletService';

export type AuthMode = 'signin' | 'signup';

interface AuthModalProps {
  open: boolean;
  initialMode: AuthMode;
  onClose: () => void;
  onSuccess: (message: string, description?: string) => void;
}

export function AuthModal({ open, initialMode, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError(null);
      setInfo(null);
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleGoogleSignIn() {
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const { bonusAwarded } = await ensureUserAccountAndBonus(result.user);
      if (bonusAwarded) {
        onSuccess(
          'Welcome to GiftVault!',
          `Account created and $${WELCOME_BONUS_AMOUNT.toFixed(2)} welcome bonus credited.`
        );
      } else {
        onSuccess('Signed in with Google', result.user.email || undefined);
      }
      onClose();
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleEmailSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    const trimmedEmail = email.trim();
    const trimmedName = displayName.trim();

    if (mode === 'signup' && !trimmedName) {
      setError('Please enter your full name.');
      return;
    }

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        await updateProfile(cred.user, { displayName: trimmedName });
        void sendEmailVerification(cred.user).catch(() => {
          // Non-blocking verification email
        });
        const { bonusAwarded } = await ensureUserAccountAndBonus(cred.user, trimmedName);
        onSuccess(
          'Account created!',
          bonusAwarded
            ? `$${WELCOME_BONUS_AMOUNT.toFixed(2)} welcome bonus has been added to your wallet.`
            : 'Welcome to GiftVault.'
        );
      } else {
        const cred = await signInWithEmailAndPassword(auth, trimmedEmail, password);
        const { bonusAwarded } = await ensureUserAccountAndBonus(cred.user);
        onSuccess(
          bonusAwarded ? 'Welcome back!' : 'Signed in',
          bonusAwarded
            ? `Your $${WELCOME_BONUS_AMOUNT.toFixed(2)} welcome bonus has been credited.`
            : cred.user.email || undefined
        );
      }
      setPassword('');
      onClose();
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleForgotPassword() {
    setError(null);
    setInfo(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Enter your email address above first to receive a reset link.');
      return;
    }
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      setInfo('Password reset link sent. Check your inbox.');
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-[#17233D]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="w-full max-w-md bg-white rounded-[18px] p-6 sm:p-7 border border-gv-border/80 shadow-[0_24px_60px_-16px_rgba(11,20,38,0.32)] max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 id="auth-modal-title" className="font-display text-[22px] font-extrabold tracking-[-0.03em] text-gv-text">
              {mode === 'signup' ? 'Create your account' : 'Sign in to GiftVault'}
            </h2>
            <p className="text-[13.5px] text-gv-muted mt-1 leading-relaxed">
              {mode === 'signup'
                ? 'Starts at $0.00, then credits a one-time $15.00 welcome bonus.'
                : 'Access your wallet balance, bonus, and transaction history.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close sign in dialog"
            className="w-9 h-9 -mr-1 -mt-1 rounded-full grid place-items-center text-gv-muted hover:text-gv-text hover:bg-[#F2F4F9] cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode toggle */}
        <div
          className="grid grid-cols-2 gap-1 p-1 bg-[#F2F4F9] rounded-[11px] mb-5"
          role="tablist"
          aria-label="Authentication mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signin'}
            onClick={() => {
              setMode('signin');
              setError(null);
              setInfo(null);
            }}
            className={`h-9 text-xs font-semibold rounded-[8px] cursor-pointer transition-colors ${
              mode === 'signin'
                ? 'bg-white text-gv-text shadow-[0_1px_4px_rgba(23,35,61,0.08)]'
                : 'text-gv-muted hover:text-gv-text'
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            onClick={() => {
              setMode('signup');
              setError(null);
              setInfo(null);
            }}
            className={`h-9 text-xs font-semibold rounded-[8px] cursor-pointer transition-colors ${
              mode === 'signup'
                ? 'bg-white text-gv-text shadow-[0_1px_4px_rgba(23,35,61,0.08)]'
                : 'text-gv-muted hover:text-gv-text'
            }`}
          >
            Create account
          </button>
        </div>

        {/* Google / Gmail sign in */}
        <button
          type="button"
          onClick={() => void handleGoogleSignIn()}
          disabled={busy}
          className="w-full h-11 px-4 bg-white border border-gv-border hover:bg-[#F8F9FD] disabled:opacity-60 rounded-[11px] text-sm font-semibold text-gv-text flex items-center justify-center gap-2.5 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gv-primary"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-gv-muted">
          <span className="h-px flex-1 bg-gv-border" aria-hidden="true" />
          <span>or continue with email</span>
          <span className="h-px flex-1 bg-gv-border" aria-hidden="true" />
        </div>

        <form onSubmit={handleEmailSubmit} noValidate className="space-y-3.5">
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="block text-[13px] font-semibold text-gv-text mb-1.5">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                autoComplete="name"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  setError(null);
                }}
                placeholder="Enter your name"
                className="w-full h-11 px-3.5 text-[14px] bg-white border border-gv-border rounded-[10px] text-gv-text placeholder:text-[#8691A6] focus:outline-none focus:border-gv-primary focus:ring-3 focus:ring-gv-primary/12 transition-all"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-[13px] font-semibold text-gv-text mb-1.5">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError(null);
              }}
              placeholder="you@gmail.com"
              className="w-full h-11 px-3.5 text-[14px] bg-white border border-gv-border rounded-[10px] text-gv-text placeholder:text-[#8691A6] focus:outline-none focus:border-gv-primary focus:ring-3 focus:ring-gv-primary/12 transition-all"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="auth-password" className="text-[13px] font-semibold text-gv-text">
                Password
              </label>
              {mode === 'signin' && (
                <button
                  type="button"
                  onClick={() => void handleForgotPassword()}
                  disabled={busy}
                  className="text-xs font-medium text-gv-primary hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                className="w-full h-11 pl-3.5 pr-11 text-[14px] bg-white border border-gv-border rounded-[10px] text-gv-text placeholder:text-[#8691A6] focus:outline-none focus:border-gv-primary focus:ring-3 focus:ring-gv-primary/12 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="w-10 h-10 absolute right-0.5 top-1/2 -translate-y-1/2 grid place-items-center text-gv-muted hover:text-gv-text cursor-pointer rounded-[9px]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-[13px] font-medium text-[#A62834] leading-snug">
              {error}
            </p>
          )}

          {info && (
            <p role="status" className="text-[13px] font-medium text-[#0E7A6E] leading-snug">
              {info}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full h-11 bg-gv-primary hover:bg-gv-primary-hover disabled:opacity-65 text-white text-[14px] font-semibold tracking-[-0.01em] rounded-[10px] shadow-[0_4px_14px_-4px_rgba(81,70,229,0.55)] cursor-pointer transition-all mt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-gv-primary"
          >
            {busy
              ? mode === 'signup'
                ? 'Creating account...'
                : 'Signing in...'
              : mode === 'signup'
                ? 'Create Account & Claim $15 Bonus'
                : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
