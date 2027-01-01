import { Link, useNavigate } from 'react-router-dom';
import { Check, Loader2 } from 'lucide-react';
import { useCurrentPlan, useCheckout } from '../../hooks/useBilling';
import { authApi } from '../../services/api/auth';
import { closingLink } from '../LandingPage/Closing';
import { display, gold, quiet, wrap } from '../LandingPage/ui';
import { CAMPUS_DEMO, StartFreeButton } from '../marketing/blocks';
import { DataTable, PageHero, Section, SiteShell, inlineLink } from '../PublicPage';
import { SEO } from '../SEO';

const FREE_FEATURES = ['1 course', 'Unlimited students', 'Unlimited sessions'];
const PRO_FEATURES = ['Unlimited courses', 'Course analytics', 'PDF, Excel and CSV export'];
const CAMPUS_FEATURES = ['₦450,000 for 25 lecturers', '₦800,000 for 50 lecturers', 'Unlimited courses and students'];

const card = 'flex flex-col rounded-[2rem] p-7 md:min-h-[480px] md:p-9';
const dimmed = 'disabled:cursor-not-allowed disabled:opacity-60';

function PlanDetails({ name, price, period, items, dark }: { name: string; price: string; period: string; items: string[]; dark?: boolean }) {
  return (
    <>
      <h2 className="text-xl font-semibold">{name}</h2>
      <p className={`${display} mt-6 text-[56px] leading-none`}>{price}</p>
      <p className={`mt-2 ${dark ? 'text-[#D9D2BD]' : 'text-[#6B6657]'}`}>{period}</p>
      <ul className="mb-10 mt-8 space-y-3.5">
        {items.map((item) => (
          <li key={item} className="flex gap-3 text-[17px]">
            <Check size={20} aria-hidden="true" className={`mt-0.5 shrink-0 ${dark ? 'text-[#F9C406]' : 'text-[#8A6A00]'}`} />
            {item}
          </li>
        ))}
      </ul>
    </>
  );
}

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
    <>
      <SEO
        title="Attendance Software Pricing in Naira"
        description="Presently is free for one course. Lecturer Pro is ₦3,000 a month for unlimited courses. Department plans start at ₦200,000 a year."
        canonicalPath="/pricing"
        software
      />
      <SiteShell
        closing={{
          title: 'Start with one course.',
          text: 'It is free, with unlimited students and sessions. Students never pay.',
          actions: <><StartFreeButton label="Start free" /><Link to="/for-departments" className={closingLink}>See department prices</Link></>,
        }}
      >
        <PageHero
          name="Pricing"
          title="How much does Presently cost?"
          intro="Nothing for one course. Lecturer Pro costs ₦3,000 a month and removes the course limit. Department plans start at ₦200,000 a year. Students are never charged."
        />

        <div className={`${wrap} mt-12 grid gap-4 md:mt-16 lg:grid-cols-3`}>
          <div className={`${card} bg-white`}>
            <PlanDetails name="Free" price="₦0" period="to start, no end date" items={FREE_FEATURES} />
            {!signedIn ? (
              <Link to="/register" className={`${quiet} mt-auto`}>Start free</Link>
            ) : !isPro ? (
              <button type="button" disabled className={`${quiet} ${dimmed} mt-auto`}>Current plan</button>
            ) : (
              <button type="button" onClick={() => navigate('/dashboard')} className={`${quiet} mt-auto`}>Back to dashboard</button>
            )}
          </div>

          <div className={`${card} bg-[#1B1811] text-[#FBF9F4]`}>
            <PlanDetails dark name="Lecturer Pro" price="₦3,000" period="a month" items={PRO_FEATURES} />
            {isPro ? (
              <button type="button" disabled className={`${gold} ${dimmed} mt-auto`}>Active plan</button>
            ) : (
              <button type="button" onClick={handleUpgrade} disabled={checkout.isPending} className={`${gold} ${dimmed} mt-auto focus-visible:outline-white`}>
                {checkout.isPending ? (
                  <><Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" />Redirecting…</>
                ) : (
                  'Upgrade to Pro'
                )}
              </button>
            )}
          </div>

          <div className={`${card} bg-white`}>
            <PlanDetails name="Campus" price="₦200,000" period="a year, for a department of 10 lecturers" items={CAMPUS_FEATURES} />
            <a href={CAMPUS_DEMO} className={`${quiet} mt-auto`}>Request a demo</a>
          </div>
        </div>

        <Section wide title="What is the difference between the plans?">
          <DataTable
            caption="Presently plans compared"
            head={['', 'Free', 'Lecturer Pro', 'Campus']}
            rows={[
              ['Price', '₦0', '₦3,000 a month', 'From ₦200,000 a year for 10 lecturers'],
              ['Courses', '1', 'Unlimited', 'Unlimited'],
              ['Students and sessions', 'Unlimited', 'Unlimited', 'Unlimited'],
              ['Best for', 'Trying it with one class', 'Lecturers with several courses', 'Departments and universities'],
            ]}
          />
          <p className="mt-6 max-w-[720px] text-lg leading-relaxed text-textMuted">
            Planning for a department? <Link className={inlineLink} to="/for-departments">See department prices</Link>. You can also <Link className={inlineLink} to="/compare/lecture-attendance-nigeria">compare attendance tools</Link>.
          </p>
        </Section>
      </SiteShell>
    </>
  );
}
