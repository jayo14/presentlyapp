import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SEO } from '../SEO';
import { staffApi } from '../../services/api/staff';
import { AuthShell, Notice, PasswordField, Waiting, primary, textLink } from './AuthShell';

type PageState = 'form' | 'loading' | 'success' | 'error';

export const AcceptInvitePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [pageState, setPageState] = useState<PageState>('form');
  const [errorMessage, setErrorMessage] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [tried, setTried] = useState(false);

  useEffect(() => {
    if (!token) {
      setPageState('error');
      setErrorMessage('No invitation token found. Please use the link from your invitation email.');
      return;
    }
    // Basic sanity check: tokens are URL-safe base64 strings (alphanumeric + - and _)
    if (token.length < 20 || !/^[\w-]+$/.test(token)) {
      setPageState('error');
      setErrorMessage('Invalid invitation token format. Please use the original link from your invitation email.');
    }
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setTried(true);
    if (password.length < 8 || password !== confirmPassword) return;

    try {
      setPageState('loading');
      await staffApi.acceptInvitation({ token, password });
      setPageState('success');
      setTimeout(() => navigate('/dashboard', { replace: true }), 2000);
    } catch (err: any) {
      const msg =
        err?.response?.data?.error ||
        err?.response?.data?.detail ||
        err?.message ||
        'Something went wrong. Please try again or request a new invitation.';
      setPageState('error');
      setErrorMessage(msg);
    }
  };

  const copy = {
    form: { title: 'Join your team', intro: 'Set a password to open your Presently staff account.' },
    loading: { title: 'One moment', intro: undefined },
    success: { title: 'You are in', intro: undefined },
    error: { title: 'This invitation did not work', intro: undefined },
  }[pageState];

  return (
    <AuthShell title={copy.title} intro={copy.intro} photo="lecturer">
      <SEO title="Accept Staff Invitation | Presently" description="Accept your staff invitation and set a password to get started." />
      {pageState === 'loading' && <Waiting>Setting up your account</Waiting>}
      {pageState === 'success' && <Waiting>Taking you to your dashboard</Waiting>}
      {pageState === 'error' && (
        <>
          <Notice>{errorMessage}</Notice>
          <p className="text-lg leading-relaxed text-[#4A4637]">Ask your administrator to send a new one, or <a href="mailto:support@getpresently.com.ng" className={textLink}>email support</a>.</p>
        </>
      )}
      {pageState === 'form' && (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <PasswordField label="Password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} hint="Use at least 8 characters." error={tried && password.length < 8 ? 'Use at least 8 characters.' : undefined} />
          <PasswordField label="Repeat password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} error={tried && password !== confirmPassword ? 'The two passwords do not match.' : undefined} />
          <button type="submit" className={primary}>Open my account</button>
        </form>
      )}
    </AuthShell>
  );
};
