import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useCurrentUser } from '../../hooks/useAuth';
import { authApi } from '../../services/api/auth';
import { billingApi, type PaymentCheck } from '../../services/api/billing';
import { UserRole } from '../../types';
import { AuthShell, Waiting, dark, primary } from '../Auth/AuthShell';
import { SEO } from '../SEO';

const TRIES = 8;
const WAIT = 3000;

type Result = PaymentCheck | { status: 'unsure' | 'missing' };

export default function CheckoutCallback() {
  const [params] = useSearchParams();
  const reference = params.get('reference') || params.get('trxref') || '';
  const queryClient = useQueryClient();
  const signedIn = authApi.isAuthenticated();
  const { data: user } = useCurrentUser();
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<Result | null>(null);

  useEffect(() => {
    if (!reference || !signedIn) {
      setResult({ status: 'missing' });
      return;
    }
    let stopped = false;
    const check = async () => {
      for (let attempt = 0; attempt < TRIES && !stopped; attempt += 1) {
        try {
          const answer = await billingApi.verify(reference);
          if (stopped) return;
          if (answer.status !== 'pending') {
            await queryClient.invalidateQueries({ queryKey: ['currentUser', 'billing'] });
            setResult(answer);
            return;
          }
        } catch (error: any) {
          if (stopped) return;
          const code = error?.response?.status;
          if (code === 400 || code === 404) {
            setResult({ status: 'missing' });
            return;
          }
        }
        await new Promise((resolve) => window.setTimeout(resolve, WAIT));
      }
      if (!stopped) setResult({ status: 'unsure' });
    };
    void check();
    return () => { stopped = true; };
  }, [reference, signedIn, round, queryClient]);

  const billing = user?.role === UserRole.ADMIN ? '/dashboard' : '/dashboard/billing';
  const until = result?.status === 'success'
    ? new Date(result.current_period_end).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    : '';

  const copy = result && {
    success: { title: 'Payment received', text: `${result.status === 'success' ? result.plan_name : ''} is on. It is paid until ${until}.` },
    not_paid: { title: 'Payment not completed', text: 'Paystack says this payment did not go through, so your plan has not changed.' },
    needs_help: { title: 'We need to check this', text: `Your payment arrived, but we could not match it to a plan. Email support@getpresently.com.ng with this reference: ${reference}` },
    unsure: { title: 'Still waiting for Paystack', text: 'Please do not pay again. Check once more, or look at your billing page in a few minutes.' },
    missing: { title: 'We could not find a payment', text: signedIn ? 'Open your billing page to see your plan. If you paid, you can enter your payment reference there.' : 'Sign in with the account you paid from, then open your billing page.' },
    pending: { title: 'Still waiting for Paystack', text: 'Please do not pay again.' },
  }[result.status];

  return (
    <AuthShell title={copy?.title ?? 'Checking your payment'} intro={copy?.text}>
      <SEO title="Payment | Presently" description="Check a Presently payment." noIndex />
      {!result ? <Waiting>This usually takes a few seconds. Please keep this page open.</Waiting> : (
        <div role="status" className="space-y-3">
          {result.status === 'unsure' && <button type="button" onClick={() => { setResult(null); setRound((value) => value + 1); }} className={primary}>Check again</button>}
          {result.status === 'success' && billing === '/dashboard/billing' && <Link to="/dashboard/courses/new" className={primary}>Add a course</Link>}
          {signedIn ? <Link to={billing} className={result.status === 'success' || result.status === 'unsure' ? dark : primary}>{billing === '/dashboard' ? 'Go to my dashboard' : 'Go to billing'}</Link> : <Link to="/login?redirect_to=/dashboard/billing" className={primary}>Sign in</Link>}
        </div>
      )}
    </AuthShell>
  );
}
