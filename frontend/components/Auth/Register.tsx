import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useRegister, useCurrentUser } from '../../hooks/useAuth';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { SEO } from '../SEO';
import { Row } from '../LandingPage/ui';
import { AuthShell, Divider, Field, GoogleButton, Notice, OverlayCard, PasswordField, Waiting, primary, textLink } from './AuthShell';

export const Register: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const registerMutation = useRegister();
  const { data: user, isLoading } = useCurrentUser();
  const [passwordError, setPasswordError] = useState('');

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
      setPasswordError('Choose a stronger password with at least 8 characters, letters and numbers.');
      return;
    }

    registerMutation.mutate({ email, password, password2: password, full_name: name }, {
      onSuccess: () => {
        toast.success('Account Created', {
          description: 'Welcome! Setting up your account...'
        });
      }
    });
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

  const getStrengthLabel = (score: number) => {
    if (score === 0) return '';
    if (score <= 10) return 'Too common';
    if (score < 25) return 'Very Weak';
    if (score < 50) return 'Weak';
    if (score < 75) return 'Medium';
    if (score < 100) return 'Strong';
    return 'Very Strong';
  };

  const passwordStrength = calculatePasswordStrength(password);

  const strengthColor = passwordStrength < 50 ? 'bg-[#B91C1C]' : passwordStrength < 75 ? 'bg-[#F9C406]' : 'bg-[#15803D]';
  const redirectParam = searchParams.get('redirect_to');

  return (
    <AuthShell
      title={user ? 'Almost there' : 'Join Presently'}
      intro={user ? undefined : 'Lecturers and students both start here. You choose your role next.'}
      aside={<>Have an account? <Link className={textLink} to={redirectParam ? `/login?redirect_to=${encodeURIComponent(redirectParam)}` : '/login'}>Sign in</Link></>}
      photo="lecturer"
      overlay={
        <OverlayCard>
          <p className="text-sm font-semibold">CSC 301 register</p>
          <div className="divide-y divide-[#EFEADD]">
            <Row name="Amaka Obi" meta="10:02 AM" tag="Present" />
            <Row name="Tunde Bello" meta="10:04 AM" tag="Flagged" tone="warn" />
          </div>
        </OverlayCard>
      }
    >
      <SEO
        title="Register | Presently"
        description="Create a Presently account to start tracking attendance efficiently with GPS-verified check-ins."
      />
      {user ? (
        <Waiting>Setting up your account</Waiting>
      ) : (
        <>
          {registerMutation.error && <Notice>{(registerMutation.error as any).message || 'We could not create your account. Please try again.'}</Notice>}
          <form onSubmit={handleSubmit} className="space-y-5">
            <Field label="Full name" type="text" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} />
            <Field label="Email" type="email" autoComplete="email" placeholder="you@university.edu.ng" required value={email} onChange={(e) => setEmail(e.target.value)} />
            <PasswordField
              label="Password"
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => { setPassword(e.target.value); setPasswordError(''); }}
              error={passwordError}
              hint={password ? (
                <span className="flex items-center gap-3">
                  <span className="flex flex-1 gap-1.5" aria-hidden="true">
                    {[25, 50, 75, 100].map((step) => <span key={step} className={`h-1.5 flex-1 rounded-full ${passwordStrength >= step ? strengthColor : 'bg-[#DDD6C4]'}`} />)}
                  </span>
                  <span className="min-w-[84px] text-right font-semibold text-[#4A4637]">{getStrengthLabel(passwordStrength)}</span>
                </span>
              ) : 'Use at least 8 characters, with letters and numbers.'}
            />
            <button type="submit" disabled={registerMutation.isPending} className={primary}>
              {registerMutation.isPending ? <><Loader2 size={20} className="animate-spin" />Creating account</> : 'Create account'}
            </button>
          </form>
          <Divider />
          <GoogleButton />
          <p className="mt-6 text-sm leading-relaxed text-[#6B6657]">
            By creating an account you agree to the <Link to="/terms" className="!min-h-0 !min-w-0 underline underline-offset-2">Terms</Link> and <Link to="/privacy" className="!min-h-0 !min-w-0 underline underline-offset-2">Privacy Policy</Link>.
          </p>
        </>
      )}
    </AuthShell>
  );
};
