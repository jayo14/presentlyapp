import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3, Check, ChevronDown, Clock, Download, FileText, MapPin, Menu, QrCode, ShieldCheck, UserCheck, Users, X,
} from 'lucide-react';
import { SEO } from './SEO';

const DEMO = 'mailto:support@getpresently.com.ng?subject=Campus%20demo%20request';

const NAV = [
  ['Features', '#features'],
  ['How it works', '#how'],
  ['Pricing', '#pricing'],
  ['FAQ', '#faq'],
];

const PROBLEMS = [
  [Clock, 'A quarter of the lecture goes to signing', 'Sheets travel row by row through the hall.'],
  [Users, 'Proxy sign-ins go unchecked', 'Nothing proves who is actually in the room.'],
  [FileText, 'Clearance takes days', 'Departments tally handwritten sheets by hand, then handle disputes.'],
] as const;

const FEATURES = [
  [MapPin, 'Location check', 'Multiple GPS readings checked against your venue boundary.'],
  [QrCode, 'QR and code', 'Two quick ways to check in, with no app switching.'],
  [UserCheck, 'Manual check-in', 'Lecturers and class reps can mark a student who has a dead phone.'],
  [ShieldCheck, 'Exam clearance', 'The 75% rule is tracked for every student, automatically.'],
  [Download, 'Exports', 'Download registers as PDF or CSV for the department.'],
  [BarChart3, 'Course analytics', 'Trends and at-risk students for each course.'],
] as const;

const CAMPUS = [
  ['Weak signal indoors.', 'Multiple readings reduce GPS drift.'],
  ['Any Android phone.', 'Check-in is light and quick.'],
  ['Slow networks.', 'A tiny payload completes on weak data.'],
];

const AUDIENCES = [
  { name: 'Lecturers', text: 'Start a session in seconds and get a clean register.', cta: 'Start free', to: '/register' },
  { name: 'Students', text: 'Check in fast and always know your exam standing.', cta: 'See how it looks', href: '#how' },
  { name: 'Universities', text: 'Verified records and fewer clearance disputes.', cta: 'Request a demo', href: DEMO },
];

const PLANS = [
  { name: 'Free', price: '₦0', period: 'forever', items: ['1 course', 'Unlimited students and sessions', 'Basic attendance records'], cta: 'Get started', to: '/register' },
  { name: 'Lecturer Pro', price: '₦3,000', period: 'per month', popular: true, items: ['Unlimited courses', 'Advanced analytics', 'PDF and CSV export', 'No Presently branding', 'Priority support'], cta: 'Upgrade to Pro', to: '/pricing' },
  { name: 'Campus', price: 'Custom', period: '', items: ['Seat-based pricing for departments', 'Onboarding and training', 'Admin dashboard'], cta: 'Talk to us', href: DEMO },
];

const FAQS = [
  ['What if a student’s phone dies?', 'A lecturer, or a class rep for that course, can mark the student present or late while the session is live. Every manual mark is logged.'],
  ['Is GPS accurate inside a hall?', 'Presently takes several readings to smooth out drift. If a student still cannot verify, a lecturer or class rep can mark them manually.'],
  ['Who can see the records?', 'Students see their own attendance. Lecturers see the courses they teach. Authorised department administrators see records for their institution.'],
];

const primary = 'inline-flex h-14 items-center justify-center whitespace-nowrap rounded-full bg-[#F9C406] px-7 text-base font-bold text-[#1B1811] transition hover:brightness-95';
const outline = 'inline-flex h-14 items-center justify-center whitespace-nowrap rounded-full border border-[#B5AE9B] bg-white px-7 text-base font-semibold text-[#1B1811] transition hover:bg-[#F5F2EB]';
const wrap = 'mx-auto w-full max-w-[1200px] px-6';
const h2 = 'mt-4 text-3xl font-bold leading-tight tracking-tight md:text-[44px]';

function Action({ to, href, className, children }: { to?: string; href?: string; className: string; children: React.ReactNode }) {
  return to ? (
    <Link to={to} className={className}>{children}</Link>
  ) : (
    <a href={href} className={className}>{children}</a>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex min-h-8 items-center rounded-full bg-[#FFF4CC] px-3.5 py-1 text-[13px] font-semibold text-[#6B5200]">
      {children}
    </span>
  );
}

function Phone({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div aria-hidden="true" className={`w-[240px] rounded-[34px] bg-[#1B1811] p-[7px] shadow-[0_24px_48px_rgba(27,24,17,0.22)] ${className}`}>
      <div className="flex h-[490px] flex-col rounded-[27px] bg-[#FBF9F4] px-4 pb-4 pt-8 text-[#1B1811]">{children}</div>
    </div>
  );
}

function LiveMock() {
  return (
    <>
      <p className="text-center text-[13px] font-bold">CSC 301 · LT-02</p>
      <div className="mt-3 rounded-2xl bg-[#1B1811] p-3 text-center">
        <p className="text-[10px] text-[#D9D2BD]">Say this code aloud or show the QR</p>
        <div className="mt-2 flex justify-center gap-[3px]">
          {'K7M2QX9P'.split('').map((c, i) => (
            <span key={i} className={`flex h-8 w-[19px] items-center justify-center rounded-md bg-[#26221A] text-[15px] font-bold text-[#F9C406] ${i === 4 ? 'ml-1.5' : ''}`}>{c}</span>
          ))}
        </div>
      </div>
      <div className="mt-2.5 rounded-xl border border-[#E8E3D7] bg-white p-3">
        <p className="text-[10px] text-[#6B6657]">Checked in</p>
        <p className="text-2xl font-extrabold">86 <span className="text-[11px] font-medium text-[#6B6657]">of 142</span></p>
        <div className="mt-1 h-1.5 rounded-full bg-[#F5F2EB]"><div className="h-full w-[61%] rounded-full bg-[#F9C406]" /></div>
      </div>
      <div className="mt-2.5 rounded-xl border border-[#E8E3D7] bg-white">
        {['Amaka Obi', 'Tunde Bello', 'Zainab Musa'].map((n) => (
          <div key={n} className="flex items-center gap-2 border-b border-[#E8E3D7] px-3 py-2 last:border-0">
            <span className="h-6 w-6 rounded-full bg-[#FFF4CC]" />
            <span className="text-[11px] font-semibold">{n}</span>
          </div>
        ))}
      </div>
    </>
  );
}

function SuccessMock() {
  return (
    <>
      <span className="mx-auto mt-8 flex h-16 w-16 items-center justify-center rounded-full bg-[#15803D] text-white"><Check size={32} /></span>
      <p className="mt-4 text-center text-lg font-extrabold">You are checked in</p>
      <p className="text-center text-[11px] text-[#4A4637]">Location verified</p>
      <div className="mt-5 rounded-xl border border-[#E8E3D7] bg-white px-3">
        {[['Course', 'CSC 301'], ['Venue', 'LT-02'], ['Time', '10:14 AM'], ['Attendance', '82%']].map(([k, v]) => (
          <div key={k} className="flex justify-between border-b border-[#E8E3D7] py-2.5 text-[11px] last:border-0">
            <span className="text-[#6B6657]">{k}</span>
            <span className="font-medium">{v}</span>
          </div>
        ))}
      </div>
      <span className="mt-auto flex h-10 items-center justify-center rounded-full bg-[#F9C406] text-[13px] font-bold">Done</span>
    </>
  );
}

function StartMock() {
  return (
    <>
      <p className="text-center text-[13px] font-bold">Start a session</p>
      {[['Course', 'CSC 301 · Operating Systems'], ['Venue', 'LT-02']].map(([k, v]) => (
        <div key={k} className="mt-3">
          <p className="mb-1 text-[10px] font-medium">{k}</p>
          <div className="rounded-xl border border-[#B5AE9B] bg-white p-3 text-[11px] font-semibold">{v}</div>
        </div>
      ))}
      <p className="mb-1 mt-3 text-[10px] font-medium">How long</p>
      <div className="flex gap-1">
        {['30 min', '1 hour', '2 hours'].map((l, i) => (
          <span key={l} className={`flex-1 rounded-full border py-1.5 text-center text-[10px] font-semibold ${i === 1 ? 'border-[#1B1811] bg-[#1B1811] text-white' : 'border-[#E8E3D7] bg-white'}`}>{l}</span>
        ))}
      </div>
      <span className="mt-auto flex h-10 items-center justify-center rounded-full bg-[#F9C406] text-[13px] font-bold">Start session</span>
    </>
  );
}

function CheckingMock() {
  return (
    <>
      <span className="mx-auto mt-12 flex h-14 w-14 items-center justify-center rounded-full bg-[#FEF8E6] text-[#8A6A00]"><MapPin size={26} /></span>
      <p className="mt-4 text-center text-base font-bold">Checking you are in LT-02</p>
      <div className="mt-6 space-y-3 text-[11px] font-medium">
        {['Session found: CSC 301', 'Location signal is good', 'Confirming your check-in'].map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <span className={`h-4 w-4 rounded-full ${i < 2 ? 'bg-[#15803D]' : 'bg-[#F9C406]'}`} />
            {s}
          </div>
        ))}
      </div>
    </>
  );
}

function ReportMock() {
  return (
    <>
      <p className="text-center text-[13px] font-bold">Session report</p>
      <p className="mt-4 text-center text-4xl font-extrabold">61%</p>
      <p className="text-center text-[11px] text-[#6B6657]">CSC 301 · Operating Systems</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {[['86', 'Present'], ['56', 'Absent']].map(([v, k]) => (
          <div key={k} className="rounded-xl border border-[#E8E3D7] bg-white p-3 text-center">
            <p className="text-xl font-extrabold">{v}</p>
            <p className="text-[10px] text-[#6B6657]">{k}</p>
          </div>
        ))}
      </div>
    </>
  );
}

const STEPS = [
  ['Lecturer starts a session', 'Pick the course and venue. A code and QR appear for the room.', StartMock],
  ['Students check in', 'They enter the code or scan the QR. Presently confirms they are inside the hall.', CheckingMock],
  ['The register builds itself', 'See who is present, export it, and track who is below the 75% exam limit.', ReportMock],
] as const;

const LandingPage: React.FC = () => {
  const [menu, setMenu] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);

  return (
    <div className="min-h-screen bg-[#FBF9F4] font-['Lexend'] text-[#1B1811]">
      <SEO
        title="Presently | GPS-Verified Attendance for Nigerian Universities"
        description="Location-aware lecture attendance management built for Nigerian universities. Reduce proxy signing and streamline exam clearance without expensive hardware."
        keywords="university attendance management system, lecture attendance software, student attendance tracking Nigeria, location verified attendance, anti proxy attendance"
        canonicalPath="/"
      />

      <header className="sticky top-0 z-30 border-b border-[#E8E3D7] bg-[#FBF9F4]">
        <div className={`${wrap} flex h-[68px] items-center justify-between md:h-20`}>
          <span className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
            <img src="/logo.webp" alt="" className="h-8 w-auto" />
            Presently
          </span>
          <nav aria-label="Main" className="hidden gap-2 md:flex">
            {NAV.map(([label, href]) => (
              <a key={href} href={href} className="flex h-11 items-center px-4 text-[15px] font-medium text-[#4A4637] hover:text-[#1B1811]">{label}</a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/login" className="flex min-h-11 items-center px-3 text-[15px] font-semibold text-[#8A6A00]">Sign in</Link>
            <Link to="/register" className={`${primary} !hidden !h-12 !px-6 !text-[15px] md:!inline-flex`}>Start free</Link>
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E8E3D7] bg-white md:hidden"
              aria-label="Menu"
              aria-expanded={menu}
              onClick={() => setMenu((v) => !v)}
            >
              {menu ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
        {menu && (
          <nav aria-label="Mobile" className="border-t border-[#E8E3D7] px-6 py-2 md:hidden">
            {NAV.map(([label, href]) => (
              <a key={href} href={href} onClick={() => setMenu(false)} className="flex h-12 items-center font-medium">{label}</a>
            ))}
            <Link to="/register" className={`${primary} my-2 w-full`}>Start free</Link>
          </nav>
        )}
      </header>

      <main>
        <section className={`${wrap} flex flex-col gap-10 py-10 lg:flex-row lg:items-center lg:gap-16 lg:py-[72px]`}>
          <div className="flex-1">
            <Eyebrow>Built at LASUSTECH for Nigerian universities</Eyebrow>
            <h1 className="mt-5 text-[40px] font-bold leading-[1.06] tracking-tight md:text-[64px]">Attendance you can trust, in under a minute</h1>
            <p className="mt-4 text-base leading-relaxed text-[#4A4637] md:text-xl">
              Presently checks that students are physically in the lecture hall, so registers are accurate and exam eligibility is worked out for you.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/register" className={primary}>Start free as a lecturer</Link>
              <a href={DEMO} className={outline}>Request a campus demo</a>
            </div>
            <p className="mt-6 flex items-center gap-2 text-sm text-[#4A4637] md:text-[15px]">
              <ShieldCheck size={20} className="shrink-0 text-[#15803D]" />
              Location-verified check-ins. No paper registers.
            </p>
          </div>
          <div className="relative flex h-[420px] justify-center overflow-hidden rounded-[32px] bg-gradient-to-br from-[#FFF4CC] to-[#F5F2EB] sm:h-[620px] lg:w-[580px]">
            <Phone className="absolute left-4 top-8 origin-top-left scale-[0.75] sm:left-11 sm:top-11 sm:scale-100"><LiveMock /></Phone>
            <Phone className="absolute right-4 top-20 origin-top-right scale-[0.75] sm:right-10 sm:top-24 sm:scale-100"><SuccessMock /></Phone>
          </div>
        </section>

        <div className="border-y border-[#E8E3D7] bg-white py-10">
          <dl className={`${wrap} grid gap-6 sm:grid-cols-3`}>
            {[['20 s', 'to start a session'], ['50 m', 'venue boundary'], ['0', 'paper sheets']].map(([v, k]) => (
              <div key={k} className="flex flex-col">
                <dt className="order-2 mt-1 text-base text-[#4A4637]">{k}</dt>
                <dd className="text-[44px] font-bold tracking-tight">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <section className={`${wrap} flex flex-col gap-10 py-16 lg:flex-row lg:gap-24 lg:py-24`}>
          <div className="lg:w-[460px]">
            <Eyebrow>The problem</Eyebrow>
            <h2 className={h2}>Paper registers do not scale to 300 students</h2>
            <p className="mt-4 text-lg leading-relaxed text-[#4A4637]">Every lecture loses time to sheets that cannot be trusted.</p>
          </div>
          <ul className="flex-1 border-t border-[#E8E3D7]">
            {PROBLEMS.map(([Icon, title, text]) => (
              <li key={title} className="flex gap-4 border-b border-[#E8E3D7] py-6">
                <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[14px] bg-[#FEE2E2] text-[#B91C1C]"><Icon size={26} /></span>
                <div>
                  <h3 className="text-xl font-semibold">{title}</h3>
                  <p className="mt-1 text-[#4A4637]">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section id="how" className={`${wrap} py-16`}>
          <Eyebrow>How it works</Eyebrow>
          <h2 className={h2}>From start to register in three steps</h2>
          <ol className="mt-12 grid gap-6 lg:grid-cols-3">
            {STEPS.map(([title, text, Mock], i) => (
              <li key={title} className="overflow-hidden rounded-[28px] border border-[#E8E3D7] bg-white">
                <div className="flex h-[340px] justify-center overflow-hidden bg-[#F5F2EB] pt-6">
                  <Phone><Mock /></Phone>
                </div>
                <div className="p-7">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F9C406] font-bold">{i + 1}</span>
                  <h3 className="mt-4 text-xl font-semibold">{title}</h3>
                  <p className="mt-2 leading-relaxed text-[#4A4637]">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="features" className={`${wrap} py-16`}>
          <Eyebrow>Features</Eyebrow>
          <h2 className={h2}>Everything a department needs</h2>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(([Icon, title, text]) => (
              <div key={title} className="flex flex-col gap-3.5 rounded-3xl border border-[#E8E3D7] bg-white p-8">
                <span className="flex h-[52px] w-[52px] items-center justify-center rounded-[14px] bg-[#FFF4CC] text-[#6B5200]"><Icon size={26} /></span>
                <h3 className="text-xl font-semibold">{title}</h3>
                <p className="leading-relaxed text-[#4A4637]">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className={`${wrap} py-16`}>
          <Eyebrow>Built on campus</Eyebrow>
          <h2 className={h2}>Tested in real lecture theatres</h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#4A4637]">
            Concrete walls, older phones and congested networks are normal here. Presently is built for them.
          </p>
          <ul className="mt-8 space-y-3">
            {CAMPUS.map(([title, text]) => (
              <li key={title} className="flex gap-3">
                <Check size={22} className="shrink-0 text-[#15803D]" />
                <p><strong>{title}</strong> <span className="text-[#4A4637]">{text}</span></p>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${wrap} py-16`}>
          <Eyebrow>Who it is for</Eyebrow>
          <h2 className={h2}>One system for the whole campus</h2>
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {AUDIENCES.map((a) => (
              <div key={a.name} className="flex flex-col items-start rounded-3xl border border-[#E8E3D7] bg-white p-8">
                <h3 className="text-xl font-semibold">{a.name}</h3>
                <p className="mb-6 mt-2 leading-relaxed text-[#4A4637]">{a.text}</p>
                <Action to={a.to} href={a.href} className="mt-auto flex min-h-11 items-center font-semibold text-[#8A6A00]">{a.cta}</Action>
              </div>
            ))}
          </div>
        </section>

        <section id="pricing" className={`${wrap} py-16`}>
          <Eyebrow>Pricing</Eyebrow>
          <h2 className={h2}>Start free. Upgrade when you grow.</h2>
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {PLANS.map((p) => (
              <div key={p.name} className={`flex flex-col rounded-3xl border bg-white p-8 ${p.popular ? 'border-2 border-[#F9C406]' : 'border-[#E8E3D7]'}`}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xl font-semibold">{p.name}</h3>
                  {p.popular && <Eyebrow>Most popular</Eyebrow>}
                </div>
                <p className="mt-4 text-[44px] font-bold tracking-tight">
                  {p.price} <span className="text-base font-normal tracking-normal text-[#6B6657]">{p.period}</span>
                </p>
                <ul className="mb-8 mt-4 space-y-3">
                  {p.items.map((item) => (
                    <li key={item} className="flex gap-2.5 text-[#4A4637]"><Check size={20} className="shrink-0 text-[#15803D]" />{item}</li>
                  ))}
                </ul>
                <Action to={p.to} href={p.href} className={`${p.popular ? primary : outline} mt-auto`}>{p.cta}</Action>
              </div>
            ))}
          </div>
        </section>

        <section id="faq" className={`${wrap} flex flex-col gap-8 py-16 lg:flex-row lg:gap-24`}>
          <div className="lg:w-[360px]">
            <Eyebrow>FAQ</Eyebrow>
            <h2 className={h2}>Questions lecturers ask</h2>
          </div>
          <div className="flex-1 border-t border-[#E8E3D7]">
            {FAQS.map(([q, a], i) => (
              <div key={q} className="border-b border-[#E8E3D7]">
                <h3>
                  <button
                    type="button"
                    className="flex min-h-[72px] w-full items-center justify-between gap-4 text-left text-lg font-semibold"
                    aria-expanded={openFaq === i}
                    onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                  >
                    {q}
                    <ChevronDown size={22} className={`shrink-0 transition-transform ${openFaq === i ? 'rotate-180' : ''}`} />
                  </button>
                </h3>
                {openFaq === i && <p className="pb-6 leading-relaxed text-[#4A4637]">{a}</p>}
              </div>
            ))}
          </div>
        </section>

        <section className={`${wrap} pb-24 pt-6`}>
          <div className="flex flex-col justify-between gap-10 rounded-[36px] bg-[#1B1811] px-8 py-12 lg:flex-row lg:items-center lg:px-16 lg:py-[72px]">
            <div>
              <h2 className="text-3xl font-bold leading-tight tracking-tight text-[#FBF9F4] md:text-[44px]">Bring Presently to your department</h2>
              <p className="mt-4 text-lg leading-relaxed text-[#D9D2BD]">Run it in one class first. It takes about 20 seconds to start.</p>
            </div>
            <div className="flex shrink-0 flex-col gap-3 lg:w-[300px]">
              <Link to="/register" className={primary}>Start free as a lecturer</Link>
              <a href={DEMO} className="inline-flex h-14 items-center justify-center rounded-full border border-[#B5AE9B] font-semibold text-[#FBF9F4]">Request a campus demo</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E8E3D7] bg-white py-12">
        <div className={`${wrap} flex flex-col justify-between gap-8 md:flex-row`}>
          <div>
            <span className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
            <img src="/logo.webp" alt="" className="h-8 w-auto" />
            Presently
          </span>
            <p className="mt-3 text-[#4A4637]">GPS-verified attendance for Nigerian universities.</p>
          </div>
          <div className="flex gap-16">
            <div>
              <p className="font-semibold">Product</p>
              {NAV.slice(0, 3).map(([label, href]) => (
                <a key={href} href={href} className="flex min-h-10 items-center text-[#4A4637]">{label}</a>
              ))}
            </div>
            <div>
              <p className="font-semibold">Company</p>
              <a href="mailto:support@getpresently.com.ng" className="flex min-h-10 items-center text-[#4A4637]">Contact</a>
              <Link to="/privacy" className="flex min-h-10 items-center text-[#4A4637]">Privacy</Link>
              <Link to="/terms" className="flex min-h-10 items-center text-[#4A4637]">Terms</Link>
            </div>
          </div>
        </div>
        <p className={`${wrap} mt-8 text-sm text-[#6B6657]`}>© {new Date().getFullYear()} Presently · Lagos, Nigeria</p>
      </footer>
    </div>
  );
};

export default LandingPage;
