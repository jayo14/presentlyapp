import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useResetPassword, useVerifyResetToken } from '../../hooks/useAuth';
import { SEO } from '../SEO';
import { AuthShell, Notice, PasswordField, Requirements, Waiting, primary, textLink } from './AuthShell';

type PageState = 'form' | 'success' | 'loading' | 'invalid-link';

const PasswordResetSuccess: React.FC<{ onBackToLogin: () => void }> = ({ onBackToLogin }) => {
  const [countdown, setCountdown] = useState(5);
  const [cancelRedirect, setCancelRedirect] = useState(false);

  useEffect(() => {
    if (cancelRedirect) return;
    if (countdown <= 0) {
      onBackToLogin();
      return;
    }
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, cancelRedirect, onBackToLogin]);

  return (
    <AuthShell title="Password changed" intro="You can now sign in with your new password.">
      <SEO title="Password Reset Successful | Presently" />
      <button type="button" onClick={onBackToLogin} className={primary}>Go to sign in</button>
      {!cancelRedirect && (
        <p className="mt-5 text-[15px] text-[#4A4637]">
          Opening sign in after {countdown} seconds. <button type="button" onClick={() => setCancelRedirect(true)} className={textLink}>Stay here</button>
        </p>
      )}
    </AuthShell>
  );
};

export const ResetPassword: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pageState, setPageState] = useState<PageState>('loading');

  const [formError, setFormError] = useState('');
  const [tried, setTried] = useState(false);

  const uid = searchParams.get('uid');
  const token = searchParams.get('token');

  const verifyTokenMutation = useVerifyResetToken();
  const resetPasswordMutation = useResetPassword();

  useEffect(() => {
    if (uid && token) {
      verifyTokenMutation.mutate({ uid, token }, {
        onSuccess: (data) => {
          setPageState(data.valid ? 'form' : 'invalid-link');
        },
        onError: () => setPageState('invalid-link'),
      });
    } else {
      setPageState('invalid-link');
    }
  }, [uid, token]);

  const requirements = [
    { label: 'At least 8 characters', met: password.length >= 8 },
    { label: 'One capital letter', met: /[A-Z]/.test(password) },
    { label: 'One number', met: /[0-9]/.test(password) },
    { label: 'One symbol, such as ! or #', met: /[!@#$%^&*(),.?":{}|<>]/.test(password) },
  ];

  const allRequirementsMet = requirements.every(req => req.met);
  const passwordsMatch = password && confirmPassword && password === confirmPassword;
  const isPasswordValid = allRequirementsMet && passwordsMatch;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    setFormError('');
    if (!isPasswordValid || !uid || !token) return;

    resetPasswordMutation.mutate({ uid, token, newPassword: password }, {
      onSuccess: () => {
        setPageState('success');
      },
      onError: (error: any) => {
        setFormError(error?.response?.data?.message || 'We could not change your password. Please try again.');
      },
    });
  };

  const handleBackToLogin = () => navigate('/login', { replace: true });

  if (pageState === 'loading' || verifyTokenMutation.isPending) {
    return (
      <AuthShell title="One moment">
        <SEO title="Verifying Reset Link | Presently" />
        <Waiting>Checking your reset link</Waiting>
      </AuthShell>
    );
  }

  if (pageState === 'invalid-link') {
    return (
      <AuthShell title="This link has expired" intro="Reset links only work for a short time. Ask for a new one and use it straight away.">
        <SEO title="Invalid Reset Link | Presently" />
        <Link to="/forgot-password" className={primary}>Get a new link</Link>
      </AuthShell>
    );
  }

  if (pageState === 'success') {
    return <PasswordResetSuccess onBackToLogin={handleBackToLogin} />;
  }

  return (
    <AuthShell title="Set a new password" aside={<Link to="/login" className={textLink}>Back to sign in</Link>}>
      <SEO title="Reset Password | Presently" />
      {formError && <Notice>{formError}</Notice>}
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <PasswordField
            label="New password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={tried && !allRequirementsMet ? 'Your password still needs the items below.' : undefined}
          />
          <div className="mt-3 text-sm"><Requirements items={requirements} /></div>
        </div>
        <PasswordField
          label="Repeat new password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          error={(tried || confirmPassword.length >= password.length) && confirmPassword !== password ? 'The two passwords do not match.' : undefined}
        />
        <button type="submit" disabled={resetPasswordMutation.isPending} className={primary}>
          {resetPasswordMutation.isPending ? <><Loader2 size={20} className="animate-spin" />Saving</> : 'Save new password'}
        </button>
      </form>
    </AuthShell>
  );
};
