import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Loader2,
  Sparkles,
  GraduationCap,
} from 'lucide-react';
import { Button } from '../Button';
import { useCurrentPlan, useCheckout } from '../../hooks/useBilling';
import { authApi } from '../../services/api/auth';
import { LandingFooter } from '../LandingFooter';
import { LandingHeader } from '../LandingHeader';
import { DataTable, mainAction, textLink } from '../PublicPage';
import { SEO } from '../SEO';

const FREE_FEATURES = [
  'Up to 1 course',
  'Unlimited students',
  'Unlimited sessions',
  'Basic attendance tracking',
  'Presently branding',
];

const PRO_FEATURES = [
  'Unlimited courses',
  'Advanced analytics & insights',
  'CSV/PDF export',
  'AI-powered insights',
  'No Presently branding',
  'Priority support',
];

export default function PricingPage() {
  const navigate = useNavigate();
  const { data: currentPlan, isLoading: planLoading } = useCurrentPlan();
  const checkout = useCheckout();

  const signedIn = authApi.isAuthenticated();
  const isPro = currentPlan?.plan?.code === 'lecturer_pro_monthly';

  const handleUpgrade = async () => {
    if (!signedIn) {
      navigate('/register');
      return;
    }
    try {
      const result = await checkout.mutateAsync('lecturer_pro_monthly');
      window.location.href = result.authorization_url;
    } catch {
      // error toast handled by api client interceptor
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Attendance Software Pricing in Naira"
        description="Presently is free for one course. Lecturer Pro costs ₦3,000 a month or ₦30,000 a year for unlimited courses. Compare plans for lecturers and campuses."
        canonicalPath="/pricing"
        software
      />
      <LandingHeader />
      <div className="mx-auto max-w-5xl px-4 pb-24 pt-32 sm:px-6 lg:px-8">

        <div className="text-center">
          <h1 className="font-headline text-4xl font-bold tracking-tight text-text sm:text-5xl">
            How much does Presently cost?
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-textMuted">
            Presently is free for one course, with unlimited students and sessions. Lecturer Pro costs ₦3,000 a month or ₦30,000 a year and removes the course limit. Departments and universities can ask for a campus plan.
          </p>
        </div>

        <div className="mt-16 grid gap-8 lg:grid-cols-2">
          {/* Free Plan */}
          <div className="relative flex flex-col rounded-2xl border border-outline/20 bg-surface p-8">
            <h2 className="font-headline text-2xl font-semibold text-text">Free</h2>
            <p className="mt-2 text-sm text-textMuted">For getting started</p>
            <p className="mt-6">
              <span className="font-headline text-5xl font-bold text-text">₦0</span>
              <span className="text-sm text-textMuted">/forever</span>
            </p>
            <ul className="mt-8 flex-1 space-y-4">
              {FREE_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-3 text-sm text-textMuted">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sungold" />
                  {f}
                </li>
              ))}
            </ul>
            {!signedIn ? (
              <Link to="/register" className={`${mainAction} mt-8 justify-center`}>Start free</Link>
            ) : !isPro ? (
              <Button
                disabled
                className="mt-8 w-full cursor-not-allowed opacity-50"
                variant="outline"
              >
                Current plan
              </Button>
            ) : (
              <Button
                onClick={() => navigate('/dashboard')}
                className="mt-8 w-full"
                variant="outline"
              >
                Back to dashboard
              </Button>
            )}
          </div>

          {/* Pro Plan */}
          <div className="relative flex flex-col rounded-2xl border-2 border-sungold/50 bg-surface p-8 shadow-lg shadow-sungold/5">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <span className="inline-flex items-center gap-1 rounded-full bg-sungold px-4 py-1 text-xs font-semibold text-presently-black">
                <Sparkles className="h-3 w-3" />
                Most popular
              </span>
            </div>
            <h2 className="font-headline text-2xl font-semibold text-text">
              Lecturer Pro
            </h2>
            <p className="mt-2 text-sm text-textMuted">
              For professional lecturers
            </p>
            <p className="mt-6">
              <span className="font-headline text-5xl font-bold text-text">₦3,000</span>
              <span className="text-sm text-textMuted">/month</span>
            </p>
            <p className="mt-2 text-sm text-textMuted">
              Or ₦30,000/year (save 2 months)
            </p>
            <ul className="mt-8 flex-1 space-y-4">
              {PRO_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-3 text-sm text-text">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sungold" />
                  {f}
                </li>
              ))}
            </ul>
            {isPro ? (
              <Button
                disabled
                className="mt-8 w-full cursor-not-allowed"
              >
                <GraduationCap className="mr-2 h-4 w-4" />
                Active plan
              </Button>
            ) : (
              <Button
                onClick={handleUpgrade}
                disabled={checkout.isPending}
                className="mt-8 w-full"
              >
                {checkout.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Redirecting…
                  </>
                ) : (
                  'Upgrade to Pro'
                )}
              </Button>
            )}
          </div>
        </div>

        <section className="mt-20">
          <h2 className="font-headline text-2xl font-bold text-text sm:text-3xl">What is the difference between the plans?</h2>
          <DataTable
            caption="Presently plans compared"
            head={['', 'Free', 'Lecturer Pro', 'Campus']}
            rows={[
              ['Price', '₦0', '₦3,000 a month or ₦30,000 a year', 'Agreed with your institution'],
              ['Courses', '1', 'Unlimited', 'Agreed with your institution'],
              ['Students and sessions', 'Unlimited', 'Unlimited', 'Agreed with your institution'],
              ['Best for', 'Trying it with one class', 'Lecturers with several courses', 'Departments and universities'],
            ]}
          />
          <p className="mt-8 text-textMuted">
            Planning for a department? <a className={textLink} href="mailto:support@getpresently.com.ng?subject=Campus%20demo%20request">Request a campus demo</a> or <Link className={textLink} to="/features">see all attendance features</Link>.
          </p>
        </section>
      </div>
      <LandingFooter />
    </div>
  );
}
