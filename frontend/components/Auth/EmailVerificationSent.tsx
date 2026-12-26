import React, { useState, useEffect } from 'react';
import { Mail, ExternalLink, HelpCircle, CheckCircle, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCurrentUser, useSendVerificationOTP } from '../../hooks/useAuth';
import { toast } from 'sonner';
import { AuthShell, AuthTitleAccent, authPrimary, authSecondary } from './AuthShell';

const VERIFICATION_POLL_INTERVAL = 10000;
const RESEND_COOLDOWN_SECONDS = 60;

export const EmailVerificationSent: React.FC = () => {
  const navigate = useNavigate();
  const { data: user, refetch: refetchUser } = useCurrentUser();
  const sendVerificationMutation = useSendVerificationOTP();

  const [resendCooldown, setResendCooldown] = useState(0);
  const [lastSentTime, setLastSentTime] = useState<Date | null>(null);
  const [isPolling, setIsPolling] = useState(true);

  useEffect(() => {
    if (!isPolling) return;
    const pollInterval = setInterval(async () => {
      try {
        const result = await refetchUser();
        if (result.data?.is_verified) {
          setIsPolling(false);
          toast.success('Email verified successfully!');
          setTimeout(() => navigate('/dashboard'), 1500);
        }
      } catch (error) {
        console.debug('Polling error:', error);
      }
    }, VERIFICATION_POLL_INTERVAL);
    return () => clearInterval(pollInterval);
  }, [isPolling, refetchUser, navigate]);

  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  const handleResend = () => {
    if (resendCooldown > 0) return;
    if (user?.email) {
      sendVerificationMutation.mutate(user.email, {
        onSuccess: () => {
          setResendCooldown(RESEND_COOLDOWN_SECONDS);
          setLastSentTime(new Date());
          toast.success('Verification email sent!');
        },
        onError: () => toast.error('Failed to send verification email'),
      });
    }
  };

  const getEmailProvider = (email: string) => {
    const domain = email.split('@')[1]?.toLowerCase();
    if (!domain) return null;
    if (domain.includes('gmail')) return { name: 'Gmail', url: 'https://mail.google.com' };
    if (domain.includes('outlook') || domain.includes('hotmail') || domain.includes('live'))
      return { name: 'Outlook', url: 'https://outlook.live.com' };
    if (domain.includes('yahoo')) return { name: 'Yahoo Mail', url: 'https://mail.yahoo.com' };
    if (domain.includes('icloud') || domain.includes('me.com'))
      return { name: 'iCloud Mail', url: 'https://www.icloud.com/mail' };
    return null;
  };

  const emailProvider = user?.email ? getEmailProvider(user.email) : null;

  const formatLastSentTime = (date: Date | null) =>
    date ? date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : null;

  return (
    <AuthShell
      variant="students"
      title={<>Check your <AuthTitleAccent>inbox</AuthTitleAccent></>}
      subtitle={
        <>
          We've sent a verification link to{' '}
          {user?.email ? <span className="font-semibold text-text">{user.email}</span> : 'your email address'}. Click it to confirm your account and open Presently.
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {emailProvider ? (
          <button type="button" onClick={() => window.open(emailProvider.url, '_blank')} className={authPrimary}>
            <Mail size={18} />
            Open {emailProvider.name}
            <ExternalLink size={16} />
          </button>
        ) : (
          <div className={`${authPrimary} cursor-not-allowed opacity-60`}>
            <Mail size={18} />
            Check your inbox
          </div>
        )}

        <button
          type="button"
          onClick={handleResend}
          disabled={resendCooldown > 0 || sendVerificationMutation.isPending}
          className={authSecondary}
        >
          {sendVerificationMutation.isPending ? (
            <Loader2 size={18} className="animate-spin" />
          ) : sendVerificationMutation.isSuccess && resendCooldown === 0 ? (
            <>
              <CheckCircle size={18} />
              Email sent
            </>
          ) : resendCooldown > 0 ? (
            `Resend email (${resendCooldown}s)`
          ) : (
            'Resend verification email'
          )}
        </button>

        {lastSentTime && (
          <p className="text-center text-sm text-textMuted">Last sent: {formatLastSentTime(lastSentTime)}</p>
        )}

        {isPolling && (
          <div role="status" className="flex items-center justify-center gap-2 pt-1 text-sm text-textMuted">
            <Loader2 size={16} className="animate-spin" />
            <span>Checking verification status...</span>
          </div>
        )}
      </div>

      <div className="mt-8 border-t border-outline pt-5 text-center text-sm text-textMuted">
        <p>Didn't receive it? Check your spam folder or try resending.</p>
        <p className="mt-2 inline-flex flex-wrap items-center justify-center gap-x-2">
          <HelpCircle size={16} />
          Having trouble?{' '}
          <a href="mailto:support@getpresently.com.ng" className="font-semibold text-text underline underline-offset-4">
            Contact support
          </a>
        </p>
      </div>
    </AuthShell>
  );
};
