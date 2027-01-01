import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useRequestPasswordReset } from '../../hooks/useAuth';
import { SEO } from '../SEO';
import { AuthShell, Field, Notice, primary, secondary, textLink } from './AuthShell';

type PageState = 'form' | 'sent';

export const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [pageState, setPageState] = useState<PageState>('form');
  const [emailError, setEmailError] = useState('');
  const [formError, setFormError] = useState('');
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
    if (!emailValue) { setEmailError('Enter your email address'); return false; }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailValue)) {
      setEmailError('Please enter a valid email address');
      return false;
    }
    setEmailError('');
    return true;
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    setEmailError('');
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cooldownRemaining > 0) {
      return;
    }
    if (!validateEmail(email)) return;
    setFormError('');

    requestPasswordResetMutation.mutate(email, {
      onSuccess: () => {
        setPageState('sent');
        setLastSentTime(Date.now());
      },
      onError: (error: any) => {
        setFormError(error?.response?.data?.message || 'We could not send the link. Please try again.');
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

  const waiting = cooldownRemaining > 0;
  const seo = <SEO title="Forgot Password | Presently" description="Reset your Presently password to regain access to your account." />;
  const aside = <Link to="/login" className={textLink}>Back to sign in</Link>;

  if (pageState === 'sent') {
    return (
      <AuthShell title="Check your email" intro={<>If <strong className="break-words text-[#1B1811]">{email}</strong> has an account, a reset link is on its way. Look in spam too.</>} aside={aside}>
        {seo}
        {formError && <Notice>{formError}</Notice>}
        <form onSubmit={handleSubmit} className="space-y-3">
          <button type="submit" disabled={waiting || requestPasswordResetMutation.isPending} className={secondary}>
            {requestPasswordResetMutation.isPending ? <><Loader2 size={20} className="animate-spin" />Sending</> : waiting ? `Send again in ${formatCooldown(cooldownRemaining)}` : 'Send again'}
          </button>
          <button type="button" onClick={handleReset} className={textLink}>Use a different email</button>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Forgot your password?" intro="Enter your account email and we will send you a link to set a new one." aside={aside}>
      {seo}
      {formError && <Notice>{formError}</Notice>}
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <Field label="Email" type="email" autoComplete="email" placeholder="you@university.edu.ng" value={email} onChange={handleEmailChange} error={emailError} />
        <button type="submit" disabled={waiting || requestPasswordResetMutation.isPending} className={primary}>
          {requestPasswordResetMutation.isPending ? <><Loader2 size={20} className="animate-spin" />Sending</> : waiting ? `Wait ${formatCooldown(cooldownRemaining)}` : 'Send reset link'}
        </button>
      </form>
      <p className="mt-6 text-[15px] text-[#4A4637]">Need help? <a href="mailto:support@getpresently.com.ng" className={textLink}>Email support</a></p>
    </AuthShell>
  );
};
