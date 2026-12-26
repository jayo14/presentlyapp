import React, { useState, useEffect } from 'react';
import { Mail, X, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { useRequestPasswordReset } from '../../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { SEO } from '../SEO';
import { AuthShell, AuthTitleAccent, authInputIcon, authLabel, authPrimary } from './AuthShell';
import { toast } from 'sonner';

type PageState = 'form' | 'sent' | 'error';

export const ForgotPassword: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [pageState, setPageState] = useState<PageState>('form');
  const [emailError, setEmailError] = useState('');
  const [lastSentTime, setLastSentTime] = useState<number | null>(null);
  const [cooldownRemaining, setCooldownRemaining] = useState(0);
  const requestPasswordResetMutation = useRequestPasswordReset();

  const COOLDOWN_SECONDS = 120;

  useEffect(() => {
    if (lastSentTime) {
      const interval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - lastSentTime) / 1000);
        const remaining = Math.max(0, COOLDOWN_SECONDS - elapsed);
        setCooldownRemaining(remaining);
        if (remaining === 0) clearInterval(interval);
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [lastSentTime]);

  const validateEmail = (emailValue: string) => {
    if (!emailValue) { setEmailError(''); return false; }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailValue)) {
      setEmailError('Please enter a valid email address');
      return false;
    }
    setEmailError('');
    return true;
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setEmail(value);
    validateEmail(value);
  };

  const clearEmail = () => { setEmail(''); setEmailError(''); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cooldownRemaining > 0) {
      toast.error(`Please wait ${cooldownRemaining} seconds before requesting another link`);
      return;
    }
    if (!validateEmail(email)) return;

    requestPasswordResetMutation.mutate(email, {
      onSuccess: () => {
        setPageState('sent');
        setLastSentTime(Date.now());
        toast.success('Reset link sent to your email!');
      },
      onError: (error: any) => {
        setPageState('error');
        const errorMessage = error?.response?.data?.message || 'Failed to send reset link. Please try again.';
        toast.error(errorMessage);
      },
    });
  };

  const handleReset = () => {
    setEmail('');
    setEmailError('');
    requestPasswordResetMutation.reset();
    setPageState('form');
  };

  const formatCooldown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <AuthShell
      variant="hall"
      title={<>Reset your <AuthTitleAccent>password</AuthTitleAccent></>}
      subtitle="Enter your registered email address and we'll send you a secure link to reset your password."
    >
      <SEO
        title="Forgot Password | Presently"
        description="Reset your Presently password to regain access to your account."
      />

      {pageState === 'form' && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <label htmlFor="forgot-email" className={authLabel}>Email address</label>
            <div className="relative">
              <Mail size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-textMuted" />
              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                placeholder="name@university.edu"
                required
                value={email}
                onChange={handleEmailChange}
                disabled={requestPasswordResetMutation.isPending}
                aria-invalid={!!emailError}
                className={`${authInputIcon} pr-12 disabled:opacity-50 ${emailError ? '!border-red-500 focus:!ring-red-500/30' : ''}`}
              />
              {email && !requestPasswordResetMutation.isPending && (
                <button
                  type="button"
                  onClick={clearEmail}
                  className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-textMuted transition-colors hover:text-text"
                  aria-label="Clear email"
                >
                  <X size={20} />
                </button>
              )}
            </div>
            {emailError && (
              <div role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-red-500">
                <AlertCircle size={14} />
                <span>{emailError}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={requestPasswordResetMutation.isPending || !email || !!emailError || cooldownRemaining > 0}
            className={authPrimary}
          >
            {requestPasswordResetMutation.isPending ? (
              <>
                <Loader2 size={20} className="animate-spin" />
                <span>Sending...</span>
              </>
            ) : cooldownRemaining > 0 ? (
              `Wait ${formatCooldown(cooldownRemaining)}`
            ) : (
              'Send reset link'
            )}
          </button>

          <p className="text-center text-sm text-textMuted">
            Having trouble?{' '}
            <a href="mailto:support@getpresently.com.ng" className="font-semibold text-text underline underline-offset-4">
              Contact support
            </a>
          </p>
        </form>
      )}

      {pageState === 'sent' && (
        <div role="status" className="flex flex-col gap-5 rounded-[1.75rem] bg-surface-container p-6">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-green-500/15 text-green-600"><CheckCircle size={28} /></span>
          <div>
            <h2 className="font-['Bricolage_Grotesque'] text-2xl font-bold tracking-tight">Link sent</h2>
            <p className="mt-1 text-textMuted">Check your email for the password reset link.</p>
          </div>
          <button type="button" onClick={handleReset} className="self-start font-semibold underline underline-offset-4">
            Send to a different email
          </button>
        </div>
      )}

      {pageState === 'error' && (
        <div role="alert" className="flex flex-col gap-5 rounded-[1.75rem] bg-surface-container p-6">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/15 text-red-500"><AlertCircle size={28} /></span>
          <div>
            <h2 className="font-['Bricolage_Grotesque'] text-2xl font-bold tracking-tight">Something went wrong</h2>
            <p className="mt-1 text-textMuted">We couldn't send the reset link. Please try again.</p>
          </div>
          <button type="button" onClick={handleReset} className={authPrimary}>Try again</button>
        </div>
      )}

      <p className="mt-8 text-center text-sm text-textMuted">
        Remembered it?{' '}
        <button type="button" onClick={() => navigate('/login')} className="font-semibold text-text underline underline-offset-4">
          Back to sign in
        </button>
      </p>
    </AuthShell>
  );
};
