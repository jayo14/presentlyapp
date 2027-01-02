import React, { useEffect, useState, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { authApi } from '../../services/api/auth';
import { toast } from 'sonner';
import { getGoogleAuthRedirectUri } from '../../utils/authRedirect';
import { SEO } from '../SEO';
import { AuthShell, Notice, Waiting, primary } from './AuthShell';

export const AuthCallback: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [message, setMessage] = useState('Checking your Google account');
  const [errorMessage, setErrorMessage] = useState('');
  const processingStarted = useRef(false);

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const code = searchParams.get('code');
    const error = searchParams.get('error');

    if (error) {
      setErrorMessage(error === 'access_denied' ? 'Google sign-in was cancelled.' : `Google returned an error: ${error}`);
      setTimeout(() => navigate('/login', { replace: true }), 3000);
      return;
    }

    if (code && !processingStarted.current) {
      processingStarted.current = true;
      window.history.replaceState(window.history.state, '', location.pathname);
      handleCallback(code);
    } else if (!code && !processingStarted.current) {
      setMessage('Taking you back to sign in');
      setTimeout(() => navigate('/login', { replace: true }), 2000);
    }
  }, [location, navigate]);

  const handleCallback = async (code: string) => {
    try {
      setMessage('Checking your Google account');
      
      const redirectUri = getGoogleAuthRedirectUri();
      
      // Set a timeout for the API call
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(
          () => reject(new Error('This is taking too long. Please try again.')),
          30000
        )
      );

      const callbackPromise = authApi.googleCallback(code, redirectUri);
      
      const response = await Promise.race([callbackPromise, timeoutPromise]) as any;

      if (response && response.success) {
        setMessage('Taking you to your account');
        toast.success('Login Successful', { description: 'Welcome back!' });

        // Check if user needs onboarding
        const requiresOnboarding = response.requires_onboarding || !response.user?.onboarding_complete;

        if (requiresOnboarding) {
          setTimeout(() => navigate('/onboarding', { replace: true }), 500);
        } else {
          // Check for pending check-in
          const pendingCheckIn = localStorage.getItem('pending_checkin');
          
          if (pendingCheckIn) {
            localStorage.removeItem('pending_checkin');
            toast.info('Redirecting to check-in...');
            setTimeout(() => navigate(`/check-in/${pendingCheckIn}`, { replace: true }), 500);
          } else {
            setTimeout(() => navigate('/dashboard', { replace: true }), 500);
          }
        }
      } else {
        throw new Error(response?.message || 'Authentication failed');
      }
    } catch (err: any) {
      console.error('[Google OAuth] Error Details:', {
        status: err.response?.status,
        statusText: err.response?.statusText,
        data: err.response?.data,
        message: err.message,
        code: err.code,
        fullError: err
      });
      
      const apiError = err.response?.data?.error || 
                       err.response?.data?.detail ||
                       err.response?.data?.message ||
                       err.message || 
                       'Failed to complete Google authentication';
      
      setErrorMessage(apiError);
      
      console.error('[Google OAuth] Login failed, user can click Return to Login button');
    }
  };

  return (
    <AuthShell title={errorMessage ? 'We could not sign you in' : 'Signing you in'}>
      <SEO title="Signing In | Presently" />
      {errorMessage ? (
        <>
          <Notice>{errorMessage}</Notice>
          <button type="button" onClick={() => navigate('/login', { replace: true })} className={primary}>Back to sign in</button>
        </>
      ) : (
        <Waiting>{message}</Waiting>
      )}
    </AuthShell>
  );
};

export default AuthCallback;
