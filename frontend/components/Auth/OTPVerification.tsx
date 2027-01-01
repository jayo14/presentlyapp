import React, { useState, useEffect, useRef } from 'react';
import { Loader2 } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { SEO } from '../SEO';
import { useVerifyEmailOTP, useResendEmailVerification } from '../../hooks/useAuth';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { AuthShell, Field, Notice, primary, textLink } from './AuthShell';

export const OTPVerification: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const email = searchParams.get('email') || '';
  const [emailEntry, setEmailEntry] = useState('');

  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [tried, setTried] = useState(false);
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

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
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

  const aside = <Link to="/login" className={textLink}>Back to sign in</Link>;

  if (!email) {
    return (
      <AuthShell title="Verify your email" intro="Enter the email you signed up with, then the code we sent you." aside={aside}>
        <SEO title="OTP Verification | Presently" />
        <form onSubmit={(e) => { e.preventDefault(); setSearchParams({ email: emailEntry.trim() }, { replace: true }); }} className="space-y-5">
          <Field label="Email" type="email" autoComplete="email" required value={emailEntry} onChange={(e) => setEmailEntry(e.target.value)} />
          <button type="submit" className={primary}>Continue</button>
        </form>
      </AuthShell>
    );
  }

  const incomplete = tried && !isOtpComplete;

  return (
    <AuthShell title="Enter your code" intro={<>We sent 6 digits to <strong className="break-words text-[#1B1811]">{email}</strong>.</>} aside={aside}>
      <SEO title="OTP Verification | Presently" />
      {verifyMutation.isError && <Notice>That code did not work. Check the digits or ask for a new one.</Notice>}
      {resendMutation.isError && <Notice>We could not send a new code. Please try again.</Notice>}
      <form onSubmit={handleVerify}>
        <fieldset>
          <legend className="sr-only">6-digit code</legend>
          <div className="grid grid-cols-6 gap-2 sm:gap-3" onPaste={handlePaste}>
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
                className={`h-16 w-full !min-w-0 rounded-2xl border bg-white text-center text-2xl font-bold text-[#1B1811] outline-none transition-shadow focus:border-[#1B1811] focus:ring-4 focus:ring-[#F9C406]/40 ${incomplete && !digit ? 'border-[#B91C1C]' : digit ? 'border-[#1B1811]' : 'border-[#8C8570]'}`}
                aria-label={`OTP digit ${index + 1}`}
              />
            ))}
          </div>
        </fieldset>
        {incomplete && <p role="alert" className="mt-3 text-sm text-[#B91C1C]">Enter all 6 digits.</p>}
        <button type="submit" disabled={verifyMutation.isPending} className={`${primary} mt-6`}>
          {verifyMutation.isPending ? <><Loader2 size={20} className="animate-spin" />Checking</> : 'Verify email'}
        </button>
      </form>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-[15px] text-[#4A4637]">
        <button type="button" onClick={handlePasteFromClipboard} className={textLink}>Paste code</button>
        {canResend ? (
          <button type="button" onClick={handleResend} disabled={resendMutation.isPending} className={textLink}>
            {resendMutation.isPending ? 'Sending' : 'Send a new code'}
          </button>
        ) : (
          <span>New code in {countdown}s</span>
        )}
      </div>
    </AuthShell>
  );
};
