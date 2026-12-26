import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, Lock, Eye, EyeOff, CheckCircle2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { SEO } from '../SEO';
import { AuthShell, AuthTitleAccent, authInputIcon, authLabel, authPrimary } from './AuthShell';
import { staffApi } from '../../services/api/staff';

type PageState = 'form' | 'loading' | 'success' | 'error';

export const AcceptInvitePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [pageState, setPageState] = useState<PageState>('form');
  const [errorMessage, setErrorMessage] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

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

    if (password.length < 8) {
      toast.error('Password too short', { description: 'Password must be at least 8 characters.' });
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match', { description: 'Please make sure both passwords are identical.' });
      return;
    }

    try {
      setPageState('loading');
      await staffApi.acceptInvitation({ token, password });
      setPageState('success');
      toast.success('Invitation accepted!', { description: 'Your staff account is ready. Redirecting…' });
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

  const heading = {
    form: { title: <>Accept your <AuthTitleAccent>invitation</AuthTitleAccent></>, subtitle: 'Set a password to activate your staff account.' },
    loading: { title: <>Setting <AuthTitleAccent>up</AuthTitleAccent></>, subtitle: 'Setting up your account…' },
    success: { title: <>You're all <AuthTitleAccent>set</AuthTitleAccent></>, subtitle: 'Your staff account has been activated. Redirecting you to the dashboard…' },
    error: { title: <>Invalid <AuthTitleAccent>invitation</AuthTitleAccent></>, subtitle: 'Please contact your administrator for a new invitation link.' },
  }[pageState];

  const passwordField = (id: string, label: string, value: string, setValue: (v: string) => void, visible: boolean, toggle: () => void) => (
    <div>
      <label htmlFor={id} className={authLabel}>{label}</label>
      <div className="relative">
        <Lock size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-textMuted" />
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="••••••••"
          required
          minLength={8}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className={`${authInputIcon} pr-12`}
        />
        <button
          type="button"
          onClick={toggle}
          className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-textMuted transition-colors hover:text-primary"
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </div>
    </div>
  );

  return (
    <AuthShell variant="hall" title={heading.title} subtitle={heading.subtitle}>
      <SEO title="Accept Staff Invitation | Presently" description="Accept your staff invitation and set a password to get started." />

      {pageState === 'loading' && (
        <div role="status" className="flex items-center gap-3 text-textMuted">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <span>Setting up your account…</span>
        </div>
      )}

      {pageState === 'success' && (
        <span role="status" className="flex h-16 w-16 items-center justify-center rounded-full bg-green-500/15"><CheckCircle2 className="h-9 w-9 text-green-600" /></span>
      )}

      {pageState === 'error' && (
        <div role="alert" className="flex flex-col gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500/15"><XCircle className="h-9 w-9 text-red-500" /></span>
          <p className="text-sm text-red-600">{errorMessage}</p>
        </div>
      )}

      {pageState === 'form' && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {passwordField('invite-password', 'Password', password, setPassword, showPassword, () => setShowPassword(!showPassword))}
          {passwordField('invite-confirm', 'Confirm password', confirmPassword, setConfirmPassword, showConfirm, () => setShowConfirm(!showConfirm))}
          <button type="submit" className={authPrimary}>Activate account</button>
        </form>
      )}
    </AuthShell>
  );
};
