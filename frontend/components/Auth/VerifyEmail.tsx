import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { AuthShell, AuthTitleAccent, authPrimary } from './AuthShell';
import { useVerifyEmailOTP } from '../../hooks/useAuth';

export const VerifyEmail: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Verifying your email...');
  const verifyEmailMutation = useVerifyEmailOTP();

  const email = searchParams.get('email');
  const otp = searchParams.get('otp');

  useEffect(() => {
    if (email && otp) {
      verifyEmailMutation.mutate({ email, otp });
    } else {
      setStatus('error');
      setMessage('Invalid verification link. Missing parameters.');
    }
  }, [email, otp]);

  useEffect(() => {
    if (verifyEmailMutation.isPending) {
      setStatus('loading');
      setMessage('Verifying your email...');
    } else if (verifyEmailMutation.isSuccess) {
      setStatus('success');
      setMessage('Email verified successfully! Redirecting...');
    } else if (verifyEmailMutation.isError) {
      setStatus('error');
      setMessage(verifyEmailMutation.error.message || 'An error occurred during verification.');
    }
  }, [verifyEmailMutation.status]);

  const copy = {
    loading: { title: <>Verifying <AuthTitleAccent>email</AuthTitleAccent></>, icon: <Loader2 className="animate-spin text-primary-foreground" size={30} />, tone: 'bg-primary' },
    success: { title: <>Email <AuthTitleAccent>verified</AuthTitleAccent></>, icon: <CheckCircle className="text-green-600" size={30} />, tone: 'bg-green-500/15' },
    error: { title: <>Verification <AuthTitleAccent>failed</AuthTitleAccent></>, icon: <XCircle className="text-red-500" size={30} />, tone: 'bg-red-500/15' },
  }[status];

  return (
    <AuthShell variant="students" title={copy.title} subtitle={message}>
      <div role="status" className="flex flex-col items-start gap-6">
        <span className={`flex h-16 w-16 items-center justify-center rounded-full ${copy.tone}`}>{copy.icon}</span>
        {status === 'error' && (
          <button type="button" onClick={() => navigate('/login')} className={authPrimary}>
            Go to sign in
          </button>
        )}
      </div>
    </AuthShell>
  );
};
