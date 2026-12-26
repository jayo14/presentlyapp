import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Menu, MapPin, X, TriangleAlert } from 'lucide-react';
import { SEO } from './SEO';
import { Reveal, StickySteps, useScrollProgress } from './LandingMotion';

const DEMO = 'mailto:support@getpresently.com.ng?subject=Campus%20demo%20request';

const NAV = [
  ['How it works', '#how'],
  ['What it covers', '#covers'],
  ['Pricing', '#pricing'],
  ['FAQ', '#faq'],
];

const WORKS_WITH = ['QR code', 'Check-in code', 'GPS location', 'Any phone browser', 'Manual marks', 'PDF export', 'Excel export', 'CSV export'];

const WORRY = 'Somewhere in every lecture hall, a friend is signing for someone who is still in the hostel.';

const COVERS = [
  { tab: 'Location', title: 'Is the student actually in the hall?', text: 'Each check-in is scored from location accuracy, distance from the venue boundary and how stable the readings are. Anything that looks off is flagged for the lecturer instead of quietly accepted.', mock: 'location' },
  { tab: 'QR and code', title: 'Two ways in, no app switching', text: 'Students scan the QR code on the screen or open the check-in link. Lecturers can share either from the live session.', mock: 'live' },
  { tab: 'Manual marks', title: 'For the student with a dead phone', text: 'Lecturers, and class reps for their own courses, can mark a student present or late while the session is running. Every manual mark is logged.', mock: 'start' },
  { tab: 'Exam clearance', title: 'The attendance threshold, tracked for you', text: 'Clearance is worked out from recorded attendance against your threshold. Lecturers and admins can approve or reject overrides.', mock: 'report' },
  { tab: 'Exports', title: 'Registers the department can file', text: 'Download recorded attendance as PDF, Excel or CSV.', mock: 'report' },
] as const;

const PLANS = [
  { name: 'Free', price: '₦0', period: 'forever', items: ['1 course', 'Unlimited students and sessions', 'Basic attendance records'], cta: 'Get started', to: '/register' },
  { name: 'Lecturer Pro', price: '₦3,000', period: 'per month', popular: true, items: ['Unlimited courses', 'Advanced analytics', 'PDF and CSV export', 'No Presently branding', 'Priority support'], cta: 'Upgrade to Pro', to: '/pricing' },
  { name: 'Campus', price: 'Custom', period: '', items: ['Seat-based pricing for departments', 'Onboarding and training', 'Admin dashboard'], cta: 'Talk to us', href: DEMO },
];

const FAQS = [
  ['What if a student’s phone dies?', 'A lecturer, or a class rep for that course, can mark the student present or late while the session is live. Every manual mark is logged.'],
  ['Is GPS accurate inside a hall?', 'Presently takes several readings to smooth out drift. If a student still cannot verify, a lecturer or class rep can mark them manually.'],
  ['Can it be fooled?', 'It raises the cost of proxy attendance a lot, but it is not proof against a determined attacker with a modified device. Treat flagged and accepted results as strong evidence.'],
  ['Who can see the records?', 'Students see their own attendance. Lecturers see the courses they teach. Authorised department administrators see records for their institution.'],
];

const dark = 'bg-[#1B1811] text-[#FBF9F4]';
const pill = 'inline-flex h-14 items-center justify-center gap-2 whitespace-nowrap rounded-full px-7 text-base font-semibold transition';
const yellow = `${pill} bg-[#F9C406] text-[#1B1811] hover:brightness-95`;
const ghost = `${pill} border border-[#1B1811]/25 text-[#1B1811] hover:bg-[#1B1811]/5`;
const wrap = 'mx-auto w-full max-w-[1200px] px-6';
const display = "font-['Bricolage_Grotesque']";
const serif = "font-['Instrument_Serif'] italic font-normal";
const h2 = `${display} text-4xl font-bold leading-[1.02] tracking-[-0.03em] md:text-6xl`;

function Action({ to, href, className, children }: { to?: string; href?: string; className: string; children: React.ReactNode }) {
  return to ? <Link to={to} className={className}>{children}</Link> : <a href={href} className={className}>{children}</a>;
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
      <p className="mt-4 text-center text-base font-bold">Checking you are in LT‑02</p>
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


const MOCKS = { location: CheckingMock, live: LiveMock, start: StartMock, report: ReportMock } as const;

function Inked({ text }: { text: string }) {
  const words = text.split(' ');
  const ref = useScrollProgress<HTMLParagraphElement>(0.85, 0.25);
  return (
    <p ref={ref} className={`${display} text-[32px] font-semibold leading-[1.12] tracking-[-0.025em] md:text-6xl`}>
      {words.map((w, i) => (
        <span key={i} className="ink-word" style={{ '--i': i, '--n': words.length } as React.CSSProperties}>{w} </span>
      ))}
    </p>
  );
}

const glass = 'border border-white/30 bg-black/25 text-white shadow-[0_18px_40px_rgba(0,0,0,0.18)] backdrop-blur-xl backdrop-saturate-150';

function HeroStage() {
  const ref = useScrollProgress<HTMLDivElement>(1, 0.2);
  return (
    <div ref={ref} className="mt-14" style={{ paddingInline: 'calc(24px - var(--p, 0) * 24px)' }}>
      <div className="relative mx-auto h-[560px] max-w-[1400px] overflow-hidden bg-[#1B1811] md:h-[680px]" style={{ borderRadius: 'calc(48px - var(--p, 0) * 16px)' }}>
        <img
          src="/images/landing/hero-students.jpg"
          alt="A smiling student in a red beanie checks his phone on a university staircase while classmates talk behind him"
          className="absolute inset-0 h-full w-full object-cover object-[28%_30%]"
          style={{ transform: 'scale(calc(1.12 - var(--p, 0) * 0.12))' }}
        />
        <div className="absolute inset-0 bg-[#1B1811]/20" />
        <div className={`${glass} floating absolute right-4 top-6 w-[250px] rounded-3xl p-4 md:right-10 md:top-10 md:w-[300px]`}>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#15803D]"><Check size={22} /></span>
            <div>
              <p className="text-sm font-bold">You are checked in</p>
              <p className="text-[13px] text-white/80">CSC 301 · LT‑02 · Location verified</p>
            </div>
          </div>
        </div>
        <div className={`${glass} absolute bottom-6 left-4 right-4 rounded-3xl p-4 md:bottom-10 md:left-10 md:right-auto md:w-[340px]`}>
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FEE2E2] text-[#B91C1C]"><TriangleAlert size={18} /></span>
            <div>
              <p className="text-sm font-bold">Flagged for review</p>
              <p className="text-[13px] leading-snug text-white/80">Checked in from outside the venue boundary.</p>
            </div>
          </div>
        </div>
        <div className={`${glass} floating absolute bottom-6 right-10 hidden w-[220px] rounded-3xl p-4 [animation-delay:-3s] md:block md:bottom-10`}>
          <p className="text-xs text-white/80">Checked in</p>
          <p className="text-3xl font-extrabold">86 <span className="text-sm font-medium text-white/80">of 142</span></p>
          <div className="mt-2 h-1.5 rounded-full bg-white/25"><div className="h-full w-[61%] rounded-full bg-[#F9C406]" /></div>
        </div>
        <p className="absolute left-5 top-4 rounded-full bg-black/30 px-3 py-1 text-xs font-medium text-white backdrop-blur-md md:left-10 md:top-6">Illustrative screens</p>
      </div>
    </div>
  );
}

const STEPS = [
  { title: 'Lecturer starts a session', text: 'Pick the course and venue. A code and QR appear for the room.', visual: <Phone><StartMock /></Phone>, tone: 'bg-[#F9C406]' },
  { title: 'Students check in', text: 'They enter the code or scan the QR. Presently checks they are inside the hall.', visual: <Phone><CheckingMock /></Phone>, tone: 'bg-[#E9E3D0]' },
  { title: 'The register builds itself', text: 'See who is present, who was flagged, and export it when the class ends.', visual: <Phone><ReportMock /></Phone>, tone: 'bg-[#1B1811]' },
];

const LandingPage: React.FC = () => {
  const [menu, setMenu] = useState(false);
  const [tab, setTab] = useState(0);
  const Cover = MOCKS[COVERS[tab].mock];

  return (
    <div className={`min-h-screen overflow-x-clip bg-[#FBF9F4] font-['DM_Sans'] text-[#1B1811]`}>
      <SEO
        title="Presently | GPS-Verified Attendance for Nigerian Universities"
        description="Location-aware lecture attendance management built for Nigerian universities. Reduce proxy signing and streamline exam clearance without expensive hardware."
        keywords="university attendance management system, lecture attendance software, student attendance tracking Nigeria, location verified attendance, anti proxy attendance"
        canonicalPath="/"
      />

      <header className="fixed inset-x-0 top-4 z-30 px-4">
        <div className="mx-auto flex h-14 max-w-[960px] items-center justify-between rounded-full border border-white/60 bg-[#FBF9F4]/70 pl-5 pr-2 shadow-[0_8px_30px_rgba(27,24,17,0.1)] backdrop-blur-xl backdrop-saturate-150">
          <Link to="/" className={`${display} flex items-center gap-2 text-lg font-extrabold tracking-tight`}>
            <img src="/logo.webp" alt="" className="h-7 w-auto" />
            Presently
          </Link>
          <nav aria-label="Main" className="hidden md:flex">
            {NAV.map(([label, href]) => (
              <a key={href} href={href} className="flex h-10 items-center px-4 text-[15px] font-medium text-[#4A4637] hover:text-[#1B1811]">{label}</a>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            <Link to="/login" className="hidden h-10 items-center px-4 text-[15px] font-semibold sm:flex">Sign in</Link>
            <Link to="/register" className="flex h-10 items-center rounded-full bg-[#1B1811] px-5 text-[15px] font-semibold text-[#FBF9F4]">Start free</Link>
            <button type="button" className="flex h-10 w-10 items-center justify-center rounded-full md:hidden" aria-label="Menu" aria-expanded={menu} onClick={() => setMenu((v) => !v)}>
              {menu ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {menu && (
          <nav aria-label="Mobile" className="mx-auto mt-2 max-w-[960px] rounded-3xl bg-[#FBF9F4] p-3 shadow-[0_8px_30px_rgba(27,24,17,0.12)] md:hidden">
            {NAV.map(([label, href]) => (
              <a key={href} href={href} onClick={() => setMenu(false)} className="flex h-12 items-center px-3 font-medium">{label}</a>
            ))}
            <Link to="/login" className="flex h-12 items-center px-3 font-medium">Sign in</Link>
          </nav>
        )}
      </header>

      <main>
        <section className={`${wrap} pb-0 pt-32 text-center md:pt-40`}>
          <p className="rise mx-auto inline-flex rounded-full bg-[#1B1811]/[0.06] px-4 py-1.5 text-sm font-medium text-[#4A4637]">Built at LASUSTECH for Nigerian universities</p>
          <h1 className={`rise ${display} mx-auto mt-6 max-w-[900px] text-[41px] font-bold leading-[0.98] tracking-[-0.035em] [animation-delay:80ms] md:text-[96px]`}>
            Attendance that is<br /><span className={`${serif} whitespace-nowrap tracking-normal`}>hard to fake</span>
          </h1>
          <p className="rise mx-auto mt-6 max-w-[560px] text-lg leading-relaxed text-[#4A4637] [animation-delay:160ms] md:text-xl">
            Students check in from their phone. Presently checks they are really in the hall and flags what looks off.
          </p>
          <div className="rise mt-9 flex flex-col items-center justify-center gap-3 [animation-delay:240ms] sm:flex-row">
            <Link to="/register" className={yellow}>Start free as a lecturer</Link>
            <a href={DEMO} className={ghost}>Request a campus demo</a>
          </div>
        </section>

        <HeroStage />

        <div className="marquee mt-14 overflow-hidden py-4" aria-label="What Presently works with">
          <div className="marquee-track flex w-max gap-3">
            {[...WORKS_WITH, ...WORKS_WITH].map((w, i) => (
              <span key={i} className="rounded-full border border-[#1B1811]/15 px-6 py-3 text-[15px] font-medium">{w}</span>
            ))}
          </div>
        </div>

        <section className={`${wrap} py-28 md:py-44`}>
          <Inked text={WORRY} />
        </section>

        <section id="how" className={`${wrap} py-12`}>
          <Reveal>
            <p className={`${serif} text-3xl`}>How it works</p>
            <h2 className={`${h2} mt-2 max-w-[700px]`}>From open session to finished register</h2>
          </Reveal>
          <div className="mt-12"><StickySteps steps={STEPS} /></div>
        </section>

        <section id="covers" className={`${wrap} py-24`}>
          <Reveal>
            <p className={`${serif} text-3xl`}>What it covers</p>
            <h2 className={`${h2} mt-2 max-w-[700px]`}>Everything a department asks for</h2>
          </Reveal>
          <div className="mt-10 flex flex-wrap gap-2" role="tablist">
            {COVERS.map((c, i) => (
              <button
                key={c.tab}
                type="button"
                role="tab"
                aria-selected={tab === i}
                onClick={() => setTab(i)}
                className={`h-11 rounded-full px-5 text-[15px] font-semibold transition ${tab === i ? 'bg-[#1B1811] text-[#FBF9F4]' : 'bg-[#1B1811]/[0.06] hover:bg-[#1B1811]/10'}`}
              >
                {c.tab}
              </button>
            ))}
          </div>
          <div className="mt-6 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
            <div className="flex min-h-[360px] flex-col justify-between rounded-[2rem] bg-[#E9E3D0] p-8 md:p-12">
              <h3 key={COVERS[tab].title} className={`rise ${display} max-w-[520px] text-3xl font-bold leading-[1.05] tracking-[-0.025em] md:text-5xl`}>{COVERS[tab].title}</h3>
              <p className="mt-8 max-w-[520px] text-lg leading-relaxed text-[#4A4637]">{COVERS[tab].text}</p>
            </div>
            <div className="flex min-h-[420px] items-center justify-center overflow-hidden rounded-[2rem] bg-[#F9C406] py-8">
              <div key={tab} className="rise"><Phone><Cover /></Phone></div>
            </div>
          </div>
        </section>

        <section id="pricing" className={`${wrap} py-24`}>
          <Reveal>
            <p className={`${serif} text-3xl`}>Pricing</p>
            <h2 className={`${h2} mt-2`}>Start free. Upgrade when you grow.</h2>
          </Reveal>
          <div className="mt-12 grid gap-4 lg:grid-cols-3">
            {PLANS.map((p, i) => (
              <Reveal key={p.name} delay={i * 100}>
                <div className={`flex h-full flex-col rounded-[2rem] p-8 ${p.popular ? dark : 'bg-[#E9E3D0]'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xl font-semibold">{p.name}</h3>
                    {p.popular && <span className="rounded-full bg-[#F9C406] px-3 py-1 text-[13px] font-bold text-[#1B1811]">Most popular</span>}
                  </div>
                  <p className={`${display} mt-6 text-5xl font-bold tracking-tight`}>
                    {p.price} <span className="text-base font-normal tracking-normal opacity-60">{p.period}</span>
                  </p>
                  <ul className="mb-8 mt-6 space-y-3">
                    {p.items.map((item) => (
                      <li key={item} className="flex gap-2.5 opacity-85"><Check size={20} className="mt-0.5 shrink-0" />{item}</li>
                    ))}
                  </ul>
                  <Action to={p.to} href={p.href} className={`${p.popular ? yellow : `${pill} bg-[#1B1811] text-[#FBF9F4]`} mt-auto`}>{p.cta}</Action>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section id="faq" className={`${wrap} grid gap-10 py-24 lg:grid-cols-[1fr_1.4fr]`}>
          <Reveal>
            <p className={`${serif} text-3xl`}>FAQ</p>
            <h2 className={`${h2} mt-2`}>Questions lecturers ask</h2>
          </Reveal>
          <div className="border-t border-[#1B1811]/15">
            {FAQS.map(([q, a], i) => (
              <details key={q} name="faq" open={i === 0} className="faq group border-b border-[#1B1811]/15">
                <summary className="flex min-h-[76px] cursor-pointer list-none items-center justify-between gap-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                  {q}
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1B1811]/[0.06] text-xl transition group-open:rotate-45">+</span>
                </summary>
                <p className="max-w-[560px] pb-6 leading-relaxed text-[#4A4637]">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="px-4 pb-4 pt-12">
          <div className={`relative mx-auto max-w-[1400px] overflow-hidden rounded-[2.5rem] ${dark} px-6 pt-16 md:px-16 md:pt-24`}>
            <img src="/images/landing/lecture-hall.jpg" alt="A student in a red beanie takes notes at a laptop in an empty tiered lecture hall" className="absolute inset-0 h-full w-full object-cover object-[50%_35%]" loading="lazy" />
            <div className="absolute inset-0 bg-[#1B1811]/70" />
            <div className={`${glass} relative z-10 flex flex-col gap-8 rounded-[2rem] p-6 md:flex-row md:items-end md:justify-between md:p-10`}>
              <div>
                <h2 className={`${display} max-w-[640px] text-4xl font-bold leading-[1.02] tracking-[-0.03em] md:text-6xl`}>
                  Run it in one class <span className={serif}>first</span>
                </h2>
                <p className="mt-5 max-w-[460px] text-lg text-[#D9D2BD]">Open a session, share the code, and watch the register fill.</p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link to="/register" className={yellow}>Start free <ArrowUpRight size={18} /></Link>
                <a href={DEMO} className={`${pill} border border-white/40 bg-white/10 text-[#FBF9F4] backdrop-blur-md hover:bg-white/20`}>Request a demo</a>
              </div>
            </div>
            <p aria-hidden="true" className={`${display} relative z-10 mt-12 select-none text-center text-[19.5vw] font-extrabold leading-[0.78] tracking-[-0.05em] text-[#F9C406] md:mt-20 md:text-[19vw]`} style={{ marginBottom: '-0.06em' }}>Presently</p>
          </div>
        </section>
      </main>

      <footer className="mx-auto flex max-w-[1400px] flex-col justify-between gap-4 px-6 py-8 text-sm text-[#4A4637] md:flex-row">
        <p>© {new Date().getFullYear()} Presently · Lagos, Nigeria · Photos by <a href="https://www.pexels.com/@yankrukov/" className="underline">Yan Krukov</a> on Pexels</p>
        <div className="flex gap-6">
          <a href="mailto:support@getpresently.com.ng">Contact</a>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
