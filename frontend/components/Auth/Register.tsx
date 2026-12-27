import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useRegister, useCurrentUser, useGoogleAuth } from '../../hooks/useAuth';
import { toast } from 'sonner';
import { SEO } from '../SEO';
import { Mail, Lock, User as UserIcon, Eye, EyeOff, Loader2 } from 'lucide-react';
import { AuthShell, AuthTitleAccent, authInputIcon, authLabel, authPrimary, authSecondary } from './AuthShell';
import { getGoogleAuthRedirectUri } from '../../utils/authRedirect';

export const Register: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const registerMutation = useRegister();
  const googleAuthMutation = useGoogleAuth();
  const { data: user, isLoading } = useCurrentUser();
  const [isRedirecting, setIsRedirecting] = useState(false);

  const redirectTo = searchParams.get('redirect_to') || '/dashboard';

  // OAuth callback is handled by the dedicated /auth/callback route

  useEffect(() => {
    if (user && !isLoading) {
      if (!user.email_verified) {
        navigate(`/otp-verification?email=${encodeURIComponent(user.email)}`, { replace: true });
      } else if (!user.onboarding_complete) {
        navigate('/onboarding', { replace: true });
      } else {
        navigate(redirectTo, { replace: true });
      }
    }
  }, [user, isLoading, navigate, redirectTo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Check if password is too weak
    const strength = calculatePasswordStrength(password);
    if (strength < 50) {
      toast.error('Weak Password', {
        description: 'Please use a stronger password with at least 8 characters, letters, and numbers.'
      });
      return;
    }

    registerMutation.mutate({ email, password, password2: password, full_name: name }, {
      onError: (error: any) => {
        toast.error('Registration Failed', {
          description: error.message || 'Failed to create account. Please try again.'
        });
      },
      onSuccess: () => {
        toast.success('Account Created', {
          description: 'Welcome! Setting up your account...'
        });
      }
    });
  };

  const handleGoogleLogin = () => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId) {
      toast.error('Google Auth Error', {
        description: 'Google Client ID is not configured.'
      });
      return;
    }

    const redirectUri = getGoogleAuthRedirectUri();
    const scope = 'email profile';
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent(scope)}&access_type=offline&prompt=consent`;
    window.location.href = authUrl;
  };

  const calculatePasswordStrength = (pwd: string) => {
    if (!pwd) return 0;

    // Common passwords list (basic check)
    const commonPasswords = ['password', '123456', '12345678', 'qwerty', 'admin', 'password123', 'Password123'];
    if (commonPasswords.includes(pwd.toLowerCase())) return 10;

    let score = 0;
    if (pwd.length >= 8) score += 25;
    if (/[A-Z]/.test(pwd)) score += 25;
    if (/[0-9]/.test(pwd)) score += 25;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 25;

    // Pattern checks
    if (/(.)\1{2,}/.test(pwd)) score -= 15; // Repeating characters (aaa)
    if (pwd.length < 6) score = Math.min(score, 15);

    return Math.max(0, Math.min(100, score));
  };

  const getStrengthColor = (score: number) => {
    if (score < 25) return 'bg-red-500';
    if (score < 50) return 'bg-orange-500';
    if (score < 75) return 'bg-yellow-500';
    if (score < 100) return 'bg-lime-500';
    return 'bg-green-500';
  };

  const getStrengthLabel = (score: number) => {
    if (score === 0) return '';
    if (score <= 10) return 'Too Common / Poor';
    if (score < 25) return 'Very Weak';
    if (score < 50) return 'Weak';
    if (score < 75) return 'Medium';
    if (score < 100) return 'Strong';
    return 'Very Strong';
  };

  const passwordStrength = calculatePasswordStrength(password);

  const handleAppleLogin = () => {
    toast.info('Apple Login', { description: 'Apple authentication is coming soon.' });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 size={40} className="animate-spin text-primary" />
          <p className="text-textMuted">Loading</p>
        </div>
      </div>
    );
  }

  return (
    <AuthShell
      variant="hall"
      title={<>Create your <AuthTitleAccent>account</AuthTitleAccent></>}
      subtitle="Start free. One course, unlimited students and sessions."
    >
      <SEO
        title="Register | Presently"
        description="Create a Presently account to start tracking attendance efficiently with GPS-verified check-ins."
      />

      {registerMutation.error && (
        <div role="alert" className="mb-5 rounded-2xl border border-red-500/40 bg-red-500/10 p-3">
          <p className="text-sm text-red-500">{(registerMutation.error as any).message}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div>
          <label htmlFor="reg-name" className={authLabel}>Full name</label>
          <div className="relative">
            <UserIcon size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-textMuted" />
            <input
              id="reg-name"
              type="text"
              autoComplete="name"
              placeholder="Your full name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={authInputIcon}
            />
          </div>
        </div>

        <div>
          <label htmlFor="reg-email" className={authLabel}>Email address</label>
          <div className="relative">
            <Mail size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-textMuted" />
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              placeholder="name@university.edu"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={authInputIcon}
            />
          </div>
        </div>

        <div>
          <label htmlFor="reg-password" className={authLabel}>Password</label>
          <div className="relative">
            <Lock size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-textMuted" />
            <input
              id="reg-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${authInputIcon} pr-12`}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-textMuted transition-colors hover:text-primary"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>

          {password && (
            <div className="mt-3" aria-live="polite">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-xs font-medium text-textMuted">Password strength</span>
                <span className={`text-xs font-bold ${getStrengthColor(passwordStrength).replace('bg-', 'text-')}`}>
                  {getStrengthLabel(passwordStrength)}
                </span>
              </div>
              <div className="flex h-1.5 w-full gap-1 overflow-hidden rounded-full">
                {[25, 50, 75, 100].map((step) => (
                  <div
                    key={step}
                    className={`h-full flex-1 rounded-full transition-all duration-500 ${passwordStrength >= step ? getStrengthColor(passwordStrength) : 'bg-outline'}`}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        <p className="text-xs leading-relaxed text-textMuted">
          By creating an account you agree to our{' '}
          <Link to="/terms" className="underline hover:text-text">Terms</Link> and{' '}
          <Link to="/privacy" className="underline hover:text-text">Privacy Policy</Link>.
        </p>

        <button type="submit" disabled={registerMutation.isPending} className={authPrimary}>
          {registerMutation.isPending ? (
            <>
              <Loader2 size={20} className="animate-spin" />
              <span>Creating account...</span>
            </>
          ) : (
            'Create account'
          )}
        </button>
      </form>

      <div className="my-7 flex items-center gap-4">
        <div className="h-px flex-1 bg-outline" />
        <span className="text-xs font-semibold uppercase tracking-wide text-textMuted">or</span>
        <div className="h-px flex-1 bg-outline" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={googleAuthMutation.isPending || isRedirecting}
          className={`${authSecondary} !h-12 !text-[15px]`}
          aria-label="Sign up with Google"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
          </svg>
          Google
        </button>
        <button
          type="button"
          onClick={handleAppleLogin}
          className={`${authSecondary} !h-12 !text-[15px]`}
          aria-label="Sign up with Apple"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" className="fill-current" aria-hidden="true">
            <path d="M17.05 20.28c-.96.95-2.45 2.1-4.05 2.1-1.45 0-2.1-.8-3.65-.8-1.55 0-2.3.75-3.6.8-1.5.05-3.1-1.25-4.15-2.85-1.95-3.15-1.5-8.25.95-11.5 1.25-1.6 2.85-2.6 4.6-2.6 1.45 0 2.3.85 3.55.85s2.1-.9 3.8-.85c1.45.05 2.75.65 3.65 1.7-3.05 1.8-2.55 6 .65 7.4-.7 1.7-1.6 3.4-2.75 4.85zM12.03 5.48c-.05-1.85 1.55-3.65 3.35-3.7.25 1.95-1.7 3.8-3.35 3.7z" />
          </svg>
          Apple
        </button>
      </div>

      <p className="mt-8 text-center text-sm text-textMuted">
        Already have an account?{' '}
        <button type="button" onClick={() => navigate('/login')} className="font-semibold text-text underline underline-offset-4">
          Log in
        </button>
      </p>
    </AuthShell>
  );
};
