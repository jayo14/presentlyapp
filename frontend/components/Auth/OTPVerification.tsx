import React, { useState, useEffect, useRef } from 'react';
import { ClipboardPaste, Loader2 } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SEO } from '../SEO';
import { AuthShell, AuthTitleAccent, authPrimary } from './AuthShell';
import { useVerifyEmailOTP, useResendEmailVerification } from '../../hooks/useAuth';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

export const OTPVerification: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const email = searchParams.get('email') || '';
  const phone = searchParams.get('phone') || '';

  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const verifyMutation = useVerifyEmailOTP();
  const resendMutation = useResendEmailVerification();

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [countdown]);

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);

    try {
      if (typeof Haptics !== 'undefined') Haptics.impact({ style: ImpactStyle.Light });
    } catch {
      // Haptics not available
    }

    if (value && index < 5) inputRefs.current[index + 1]?.focus();

    if (index === 5 && value) {
      const completeOtp = [...newOtp];
      completeOtp[5] = value;
      if (completeOtp.every(d => d !== '') && email) {
        setTimeout(() => {
          verifyMutation.mutate({ email, otp: completeOtp.join('') });
        }, 300);
      }
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').slice(0, 6);
    if (!/^\d+$/.test(pastedData)) return;

    const newOtp = [...otp];
    for (let i = 0; i < pastedData.length && i < 6; i++) {
      newOtp[i] = pastedData[i];
    }
    setOtp(newOtp);
    const nextIndex = Math.min(pastedData.length, 5);
    inputRefs.current[nextIndex]?.focus();
  };

  const handlePasteFromClipboard = async () => {
    try {
      const clipboardText = await navigator.clipboard.readText();
      const digits = clipboardText.replace(/\D/g, '').slice(0, 6);
      if (!digits) return;

      const newOtp = ['', '', '', '', '', ''];
      for (let i = 0; i < digits.length; i += 1) {
        newOtp[i] = digits[i];
      }
      setOtp(newOtp);
      inputRefs.current[Math.min(digits.length, 5)]?.focus();
    } catch {
      // Clipboard API may be blocked by browser permissions.
    }
  };

  const handleVerify = () => {
    const otpCode = otp.join('');
    if (otpCode.length === 6 && email) {
      verifyMutation.mutate({ email, otp: otpCode });
    }
  };

  const handleResend = () => {
    if (canResend && email) {
      resendMutation.mutate(email, {
        onSuccess: () => {
          setCountdown(60);
          setCanResend(false);
        }
      });
    }
  };

  const isOtpComplete = otp.every(d => d !== '');

  const formatPhoneDisplay = (phoneNum: string) => {
    if (!phoneNum) return '';
    const cleaned = phoneNum.replace(/\D/g, '');
    const last2 = cleaned.slice(-2);
    return `+1 (555) *** ***${last2}`;
  };

  const formatCountdown = () => {
    const minutes = Math.floor(countdown / 60);
    const seconds = countdown % 60;
    return minutes > 0 ? `${minutes}:${String(seconds).padStart(2, '0')}` : `${seconds}`;
  };

  return (
    <AuthShell
      variant="students"
      title={<>Verify your <AuthTitleAccent>{email ? 'email' : 'phone'}</AuthTitleAccent></>}
      subtitle={
        <>
          Enter the 6-digit code we sent to{' '}
          <span className="font-semibold text-text">{email || formatPhoneDisplay(phone)}</span>
        </>
      }
    >
      <SEO title="OTP Verification | Presently" />

      <div className="mb-4 flex justify-between gap-2" onPaste={handlePaste}>
        {otp.map((digit, index) => (
          <input
            key={index}
            ref={(el) => { inputRefs.current[index] = el; }}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            maxLength={1}
            value={digit}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            className={[
              'h-14 w-full min-w-0 rounded-2xl border bg-surface text-center text-2xl font-bold text-text',
              'transition focus:outline-none focus:ring-2 focus:ring-primary/30',
              digit ? 'border-primary' : 'border-outline focus:border-primary',
            ].join(' ')}
            aria-label={`OTP digit ${index + 1}`}
          />
        ))}
      </div>

      <div className="mb-6 flex items-center justify-between text-sm">
        <button
          type="button"
          onClick={handlePasteFromClipboard}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-outline px-4 font-semibold transition hover:bg-surface-container"
        >
          <ClipboardPaste size={16} />
          Paste code
        </button>
        {!canResend ? (
          <span className="text-textMuted">Resend in {formatCountdown()}s</span>
        ) : (
          <button
            type="button"
            onClick={handleResend}
            disabled={resendMutation.isPending}
            className="inline-flex items-center gap-2 font-semibold underline underline-offset-4 disabled:opacity-50"
          >
            {resendMutation.isPending && <Loader2 size={16} className="animate-spin" />}
            Resend code
          </button>
        )}
      </div>

      {verifyMutation.isError && (
        <div role="alert" className="mb-4 rounded-2xl border border-red-500/40 bg-red-500/10 p-3">
          <p className="text-center text-sm text-red-600">Invalid code. Please try again.</p>
        </div>
      )}

      <button type="button" onClick={handleVerify} disabled={!isOtpComplete || verifyMutation.isPending} className={authPrimary}>
        {verifyMutation.isPending ? (
          <>
            <Loader2 size={20} className="animate-spin" />
            <span>Verifying...</span>
          </>
        ) : (
          'Verify code'
        )}
      </button>
    </AuthShell>
  );
};
