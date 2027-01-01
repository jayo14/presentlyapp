import React, { useEffect } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useVerifyEmailOTP } from '../../hooks/useAuth';
import { SEO } from '../SEO';
import { AuthShell, Waiting, primary } from './AuthShell';

export const VerifyEmail: React.FC = () => {
  const [searchParams] = useSearchParams();
  const verifyEmailMutation = useVerifyEmailOTP();
  const email = searchParams.get('email');
  const otp = searchParams.get('otp');
  const codePage = `/otp-verification${email ? `?email=${encodeURIComponent(email)}` : ''}`;

  useEffect(() => {
    if (email && otp) verifyEmailMutation.mutate({ email, otp });
  }, [email, otp]);

  if (!email || !otp) return <Navigate to={codePage} replace />;

  if (verifyEmailMutation.isError) {
    return (
      <AuthShell title="That did not work" intro={verifyEmailMutation.error.message || 'The code may have expired.'}>
        <SEO title="Verify Your Email | Presently" />
        <Link to={codePage} className={primary}>Enter the code yourself</Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={verifyEmailMutation.isSuccess ? 'Email verified' : 'One moment'}>
      <SEO title="Verify Your Email | Presently" />
      <Waiting>{verifyEmailMutation.isSuccess ? 'Taking you to your account' : 'Verifying your email'}</Waiting>
    </AuthShell>
  );
};
