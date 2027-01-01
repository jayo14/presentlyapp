import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useLogin, useCurrentUser } from '../../hooks/useAuth';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { SEO } from '../SEO';
import { display } from '../LandingPage/ui';
import { AuthShell, Divider, Field, GoogleButton, Notice, OverlayCard, PasswordField, Waiting, primary, textLink } from './AuthShell';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const loginMutation = useLogin();
  const { data: user, isLoading } = useCurrentUser();
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [formError, setFormError] = useState('');

  const redirectTo = searchParams.get('redirect_to');
  const message = searchParams.get('message');

  useEffect(() => {
    if (!user || isLoading || isRedirecting) return;

    setIsRedirecting(true);
    const pendingCheckIn = localStorage.getItem('pending_checkin');
    const explicitRedirect = searchParams.get('redirect_to');

    if (!user.email_verified) {
      navigate(`/otp-verification?email=${encodeURIComponent(user.email)}`, { replace: true });
    } else if (!user.onboarding_complete) {
      navigate('/onboarding', { replace: true });
    } else if (explicitRedirect) {
      navigate(explicitRedirect, { replace: true });
    } else if (pendingCheckIn) {
      localStorage.removeItem('pending_checkin');
      navigate(`/check-in/${pendingCheckIn}`, { replace: true });
    } else {
      navigate('/dashboard', { replace: true });
    }
  }, [user, isLoading, navigate, searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    loginMutation.mutate({ email, password, rememberMe }, {
      onError: (error: any) => {
        let errorMessage = 'Invalid credentials. Please try again.';
        const errorData = error.response?.data;

        if (errorData) {
          if (errorData.errors?.non_field_errors) {
            errorMessage = errorData.errors.non_field_errors[0];
          } else if (errorData.non_field_errors) {
            errorMessage = errorData.non_field_errors[0];
          } else if (errorData.error) {
            errorMessage = errorData.error;
          } else if (errorData.message) {
            errorMessage = errorData.message;
          }
        }

        setFormError(errorMessage);
      },
      onSuccess: (response: any) => {
        if (response?.requires_email_verification) {
          toast.info('Verify Your Email', {
            description: response?.otp_send_failed
              ? 'Your email is not verified. We could not send a code automatically. Please use resend on the verification page.'
              : 'Your email is not verified. A verification code has been sent to your email.'
          });
          return;
        }

        toast.success('Login Successful', {
          description: 'Welcome back! Redirecting to dashboard...'
        });
      }
    });
  };

  return (
    <AuthShell
      title={user ? 'Signing you in' : 'Welcome back'}
      intro={user ? undefined : 'Sign in to open a session, check in or see your attendance.'}
      aside={<>New here? <Link className={textLink} to={redirectTo ? `/register?redirect_to=${encodeURIComponent(redirectTo)}` : '/register'}>Create an account</Link></>}
      photo="phone"
      overlay={
        <OverlayCard>
          <p className="text-sm text-[#6B6657]">CSC 301, live now</p>
          <p className={`${display} mt-1 text-5xl`}>86 <span className="text-lg font-medium tracking-normal text-[#6B6657]">of 142</span></p>
          <div className="mt-3 h-2 rounded-full bg-[#EFEADD]"><div className="h-full w-[61%] rounded-full bg-[#F9C406]" /></div>
        </OverlayCard>
      }
    >
      <SEO
        title="Login | Presently"
        description="Sign in to your Presently account to manage attendance, track sessions, and view analytics."
      />
      {user ? (
        <Waiting>Taking you to your account</Waiting>
      ) : (
        <>
          {formError ? <Notice>{formError}</Notice> : message && <Notice tone="info">{message}</Notice>}
          <form onSubmit={handleSubmit} className="space-y-5">
            <Field label="Email" type="email" autoComplete="email" placeholder="you@university.edu.ng" required value={email} onChange={(e) => setEmail(e.target.value)} />
            <PasswordField
              label="Password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              action={<Link to="/forgot-password" className={`${textLink} text-[15px]`}>Forgot password?</Link>}
            />
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
              <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="h-5 !min-h-0 w-5 !min-w-0 cursor-pointer accent-[#1B1811]" />
              Keep me signed in
            </label>
            <button type="submit" disabled={loginMutation.isPending} className={primary}>
              {loginMutation.isPending ? <><Loader2 size={20} className="animate-spin" />Signing in</> : 'Sign in'}
            </button>
          </form>
          <Divider />
          <GoogleButton />
        </>
      )}
    </AuthShell>
  );
};
