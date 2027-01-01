import React, { useState, useEffect } from 'react';
import { ExternalLink, Loader2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useCurrentUser, useSendVerificationOTP } from '../../hooks/useAuth';
import { toast } from 'sonner';
import { SEO } from '../SEO';
import { AuthShell, primary, secondary, textLink } from './AuthShell';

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
      title="Check your email"
      intro={<>We sent a 6-digit code to {user?.email ? <strong className="break-words text-[#1B1811]">{user.email}</strong> : 'your email address'}. Look in spam too.</>}
      aside={<Link to="/login" className={textLink}>Back to sign in</Link>}
    >
      <SEO title="Verify Your Email | Presently" />
      <div className="space-y-3">
        <Link to={`/otp-verification${user?.email ? `?email=${encodeURIComponent(user.email)}` : ''}`} className={primary}>Enter the code</Link>
        {emailProvider && (
          <a href={emailProvider.url} target="_blank" rel="noopener noreferrer" className={secondary}>Open {emailProvider.name}<ExternalLink size={17} /></a>
        )}
        {user?.email && (
          <button type="button" onClick={handleResend} disabled={resendCooldown > 0 || sendVerificationMutation.isPending} className={secondary}>
            {sendVerificationMutation.isPending ? <><Loader2 size={18} className="animate-spin" />Sending</> : resendCooldown > 0 ? `Send again in ${resendCooldown}s` : 'Send again'}
          </button>
        )}
      </div>
      {lastSentTime && <p className="mt-4 text-sm text-[#6B6657]">Last sent at {formatLastSentTime(lastSentTime)}</p>}
      <p className="mt-6 text-[15px] text-[#4A4637]">Need help? <a href="mailto:support@getpresently.com.ng" className={textLink}>Email support</a></p>
    </AuthShell>
  );
};
