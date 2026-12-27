import * as React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useSiteData } from '../contexts/SiteDataContext';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input, Label } from '../components/ui/input';
import { cn } from '../lib/utils';

type AuthMode = 'login' | 'signup';

function friendlyAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. If you are new, switch to Create Account.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Switch to Log In to sign in.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled in Firebase Console yet. Enable it under Authentication → Sign-in method, or use Continue with Google.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in window was closed. Please try again.';
    default:
      return err instanceof Error && err.message
        ? err.message
        : 'Authentication failed. Please try again.';
  }
}

export function AuthPage() {
  const {
    user,
    profile,
    isAdmin,
    authReady,
    signIn,
    signInWithEmail,
    signUpWithEmail,
    resetPassword,
    logout,
  } = useAuth();
  const { settings } = useSiteData();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [mode, setMode] = React.useState<AuthMode>('login');
  const [fullName, setFullName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [showPassword, setShowPassword] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [infoMsg, setInfoMsg] = React.useState('');

  const nextParam = searchParams.get('next');
  const safeNext =
    nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')
      ? nextParam
      : null;

  React.useEffect(() => {
    if (authReady && user && safeNext) {
      navigate(safeNext, { replace: true });
    }
  }, [authReady, user, safeNext, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Please enter your email and password.');
      return;
    }
    if (mode === 'signup' && password.length < 6) {
      setError('Please choose a password with at least 6 characters.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'signup') {
        await signUpWithEmail(fullName, cleanEmail, password);
      } else {
        await signInWithEmail(cleanEmail, password);
      }
      navigate(safeNext || (isAdmin ? '/admin' : '/dashboard'), { replace: true });
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setInfoMsg('');
    setBusy(true);
    try {
      await signIn();
      navigate(safeNext || (isAdmin ? '/admin' : '/dashboard'), { replace: true });
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async () => {
    setError('');
    setInfoMsg('');
    if (!email.trim()) {
      setError('Enter your email above first, then click Forgot Password.');
      return;
    }
    setBusy(true);
    try {
      await resetPassword(email.trim());
      setInfoMsg('Password reset link sent to your email.');
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  if (authReady && user) {
    return (
      <div className="max-w-[480px] mx-auto px-5 py-20 lg:py-28">
        <Card className="p-8 space-y-6 text-center">
          <div className="space-y-2">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#A3E635]">
              Signed In
            </p>
            <h1 className="text-2xl font-semibold text-white">
              Welcome back, {profile?.fullName || user.displayName || 'Builder'}
            </h1>
            <p className="text-sm text-[#94A0B4]">{user.email}</p>
          </div>

          <div className="flex flex-col gap-3">
            <Button
              size="lg"
              className="w-full"
              onClick={() => navigate(isAdmin ? '/admin' : '/dashboard')}
            >
              {isAdmin ? 'Open Admin Panel' : 'Open Dashboard'}
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="w-full"
              onClick={async () => {
                await logout();
              }}
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              Log Out
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-[480px] mx-auto px-5 py-16 lg:py-24">
      <Card className="p-7 sm:p-8 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs text-[#A3E635]">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            Student & Builder Account
          </div>
          <h1 className="text-3xl font-semibold text-white">
            {mode === 'login' ? `Log in to ${settings.brandName}` : `Create your account`}
          </h1>
          <p className="text-sm text-[#94A0B4] leading-relaxed">
            Use your email (Gmail or any email) and password anytime, or continue with Google.
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#090C10] border border-white/[0.08]">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
              setInfoMsg('');
            }}
            className={cn(
              'py-2 text-xs font-medium rounded-md transition-colors cursor-pointer',
              mode === 'login'
                ? 'bg-[#A3E635] text-[#090C10] font-semibold'
                : 'text-[#94A0B4] hover:text-white'
            )}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setError('');
              setInfoMsg('');
            }}
            className={cn(
              'py-2 text-xs font-medium rounded-md transition-colors cursor-pointer',
              mode === 'signup'
                ? 'bg-[#A3E635] text-[#090C10] font-semibold'
                : 'text-[#94A0B4] hover:text-white'
            )}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 p-3.5 text-sm text-rose-200 leading-relaxed">
            {error}
          </div>
        )}

        {infoMsg && (
          <div className="rounded-lg bg-[#A3E635]/10 border border-[#A3E635]/30 p-3.5 text-sm text-[#ECFCCB]">
            {infoMsg}
          </div>
        )}

        {/* Email & Password Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <Label htmlFor="auth-name">Full Name</Label>
              <Input
                id="auth-name"
                type="text"
                autoComplete="name"
                required
                placeholder="e.g., Aarav Sharma"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
          )}

          <div>
            <Label htmlFor="auth-email">Email / Gmail Address</Label>
            <Input
              id="auth-email"
              type="email"
              autoComplete="email"
              required
              placeholder="student@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <Label htmlFor="auth-password" className="mb-0">Password</Label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => void handleResetPassword()}
                  className="text-xs text-[#94A0B4] hover:text-[#A3E635] transition-colors cursor-pointer"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <Input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                required
                minLength={6}
                placeholder={mode === 'signup' ? 'Create a password (min 6 chars)' : 'Enter your password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pr-10"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((p) => !p)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7689] hover:text-white cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <Button type="submit" size="lg" className="w-full" disabled={busy || !authReady}>
            {busy
              ? mode === 'signup'
                ? 'Creating Account...'
                : 'Logging In...'
              : mode === 'signup'
              ? 'Create Account'
              : 'Log In'}
          </Button>
        </form>

        {/* OR Divider */}
        <div className="relative flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#6B7689]">OR</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        {/* Optional Google Sign-In */}
        <Button
          type="button"
          variant="secondary"
          size="lg"
          className="w-full"
          disabled={busy || !authReady}
          onClick={handleGoogleSignIn}
        >
          Continue with Google
        </Button>

        <p className="text-xs text-[#6B7689] leading-relaxed">
          Your account profile is saved automatically and visible in the Admin Participants list. Passwords are encrypted securely by Firebase Authentication and never stored in plain text.
        </p>
      </Card>
    </div>
  );
}
