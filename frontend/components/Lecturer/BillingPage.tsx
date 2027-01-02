import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Lock } from 'lucide-react';
import { useCheckout, useCurrentPlan } from '../../hooks/useBilling';
import { billingApi } from '../../services/api/billing';
import { LoadError, Loading, Page, card, field, focusRing, heading, link, plural, quiet, strong, tell } from './ui';

const PRO = 'lecturer_pro_monthly';
const DAY = 86400000;

export const naira = (kobo: number) => `₦${(kobo / 100).toLocaleString('en-NG')}`;
export const fullDate = (value: string) => new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

const Benefit: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <li className="flex gap-3 text-lg leading-snug"><Check size={24} aria-hidden="true" className="shrink-0" />{children}</li>
);

const PayButton: React.FC<{ label: string; className: string }> = ({ label, className }) => {
  const checkout = useCheckout();
  const [error, setError] = useState('');
  const [leaving, setLeaving] = useState(false);

  const pay = async () => {
    setError('');
    setLeaving(true);
    try {
      window.location.assign((await checkout.mutateAsync(PRO)).authorization_url);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'The payment page did not open. Check your internet connection and try again.');
      setLeaving(false);
    }
  };

  return (
    <>
      <button type="button" disabled={leaving} onClick={pay} className={className}>{leaving ? 'Opening Paystack...' : label}</button>
      {error && <p role="alert" className="mt-3 text-lg font-semibold">{error}</p>}
      <p className="mt-4 flex gap-2.5 text-base leading-snug"><Lock size={20} aria-hidden="true" className="shrink-0" />You pay on Paystack’s own page. Presently never sees your card details.</p>
    </>
  );
};

const FindPayment: React.FC = () => {
  const queryClient = useQueryClient();
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const check = useMutation({ mutationFn: billingApi.verify });

  const find = async (event: React.FormEvent) => {
    event.preventDefault();
    setNote('');
    try {
      const result = await check.mutateAsync(reference.trim());
      if (result.status === 'success') {
        await queryClient.invalidateQueries({ queryKey: ['currentUser', 'billing'] });
        setReference('');
        tell(`Payment found. ${result.plan_name} is paid until ${fullDate(result.current_period_end)}.`);
      } else {
        setNote({
          pending: 'Paystack is still working on this payment. Check again in a few minutes.',
          not_paid: 'Paystack says this payment was not completed.',
          needs_help: 'We found the payment, but it needs a person to look at it. Email support@getpresently.com.ng with this reference.',
        }[result.status]);
      }
    } catch (err: any) {
      setNote(err?.response?.data?.error || 'We could not check that. Please try again.');
    }
  };

  return (
    <details className={`${card} group`}>
      <summary className={`flex min-h-12 cursor-pointer items-center rounded-xl text-lg font-semibold underline decoration-sungold decoration-[3px] underline-offset-[6px] ${focusRing}`}>I paid, but my plan did not change</summary>
      <form onSubmit={find} className="mt-4 max-w-xl">
        <label htmlFor="payment-reference" className="block text-lg font-semibold">Payment reference</label>
        <p id="reference-help" className="mb-2 mt-1 text-lg text-textMuted">It is in the receipt Paystack emailed to you.</p>
        <input id="payment-reference" value={reference} onChange={(event) => setReference(event.target.value)} autoComplete="off" spellCheck={false} required aria-describedby="reference-help" className={field} />
        <p role="status" className="mt-3 text-lg font-semibold empty:hidden">{note}</p>
        <button type="submit" disabled={check.isPending || !reference.trim()} className={`${quiet} mt-4`}>{check.isPending ? 'Checking...' : 'Find my payment'}</button>
      </form>
    </details>
  );
};

export const BillingPage: React.FC = () => {
  const plan = useCurrentPlan();
  const payments = useQuery({ queryKey: ['currentUser', 'billing', 'payments'], queryFn: billingApi.getPayments, refetchOnMount: 'always' });

  if (plan.isPending) return <Page title="Billing"><Loading label="Loading your plan..." /></Page>;
  if (plan.isError || !plan.data) return <Page title="Billing"><LoadError what="your plan" onRetry={() => plan.refetch()} /></Page>;

  const { plan: current, course_limit: limit, course_count: used, current_period_end: end, pro_price_kobo: price, billing_owner: owner } = plan.data;
  const byDepartment = Boolean(current) && owner?.owner_type !== 'SELF';
  const daysLeft = end ? Math.max(0, Math.ceil((new Date(end).getTime() - Date.now()) / DAY)) : 0;
  const courses = limit === null ? `${used}, with no limit` : `${used}. Your plan covers ${limit}.`;

  return (
    <Page title="Billing" intro="Your plan, and what you have paid.">
      <section aria-labelledby="plan-heading" className={`${card} sm:!p-9`}>
        <p className="text-lg text-textMuted">Your plan</p>
        <h2 id="plan-heading" className="mt-1 font-headline text-4xl font-bold leading-tight sm:text-5xl">{current?.name ?? 'Free'}</h2>
        <dl className="mt-6 grid gap-5 sm:grid-cols-2">
          <div><dt className="text-lg text-textMuted">Courses you teach now</dt><dd className="text-xl font-semibold">{courses}</dd></div>
          {end && <div><dt className="text-lg text-textMuted">Paid until</dt><dd className="text-xl font-semibold">{fullDate(end)}, {plural(daysLeft, 'day')} left</dd></div>}
        </dl>
        {byDepartment && <p className="mt-6 text-lg leading-relaxed">Your department pays for this plan. You do not need to pay anything.</p>}
        {current?.code === PRO && !byDepartment && (
          <div className="mt-7 border-t border-outline pt-6">
            <p className="mb-5 max-w-2xl text-lg leading-relaxed">Nothing is taken from you automatically. When the time runs out you go back to Free. Your courses and registers stay, but you cannot add another course or download registers until you pay again.</p>
            {price && <PayButton label={`Add 30 days for ${naira(price)}`} className={strong} />}
          </div>
        )}
      </section>

      {!current && price && (
        <section aria-labelledby="pro-heading" className="rounded-[1.75rem] bg-sungold p-6 text-[#1B1811] sm:p-9">
          <h2 id="pro-heading" className={heading}>Lecturer Pro</h2>
          <p className="mt-3 font-headline text-5xl font-extrabold leading-none sm:text-6xl">{naira(price)}</p>
          <p className="mt-2 text-lg">for 30 days</p>
          <ul className="mb-7 mt-6 space-y-3">
            <Benefit>Add every course you teach, not only one</Benefit>
            <Benefit>Download registers as Excel, PDF or CSV</Benefit>
            <Benefit>See how full each class was, and the average attendance</Benefit>
            <Benefit>Pay once. It does not renew by itself</Benefit>
          </ul>
          <PayButton label={`Pay ${naira(price)}`} className={`inline-flex min-h-14 w-full items-center justify-center rounded-full bg-[#1B1811] px-9 py-3 text-lg font-semibold text-[#FBF9F4] hover:bg-[#363223] disabled:opacity-70 sm:w-auto ${focusRing}`} />
        </section>
      )}

      <section aria-labelledby="payments-heading" className={card}>
        <h2 id="payments-heading" className={heading}>Your payments</h2>
        {payments.isPending ? <Loading label="Loading your payments..." /> : payments.isError ? <LoadError what="your payments" onRetry={() => payments.refetch()} /> : payments.data.length === 0 ? (
          <p className="mt-2 text-lg text-textMuted">You have not paid for anything yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-outline">
            {payments.data.map((payment) => (
              <li key={payment.reference} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-1 py-4">
                <div className="min-w-0"><p className="text-lg font-semibold">{payment.plan_name ?? 'Payment'}{payment.status === 'REFUNDED' && ', refunded'}</p><p className="text-lg text-textMuted">{payment.paid_at && fullDate(payment.paid_at)}</p><p className="break-all text-base text-textMuted">Reference {payment.reference}</p></div>
                <p className="font-headline text-2xl font-bold">{naira(payment.amount_kobo)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <FindPayment />
      {!byDepartment && <p className="text-lg">Paying for several lecturers? <Link to="/for-departments" className={link}>See department plans</Link></p>}
    </Page>
  );
};
