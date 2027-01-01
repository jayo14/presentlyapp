import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LandingFooter } from './LandingFooter';
import { LandingHeader } from './LandingHeader';
import { inlineLink, mainAction } from './PublicPage';
import { SEO } from './SEO';
import { StartFree, StartFreeButton, bandLink } from './marketing/blocks';

const quickStartTracks = [
  {
    id: 'quick-lecturer',
    title: 'How do lecturers start?',
    intro: 'The free plan covers one course.',
    steps: [
      { id: 'quick-lecturer-1', text: 'Create an account and complete your profile.' },
      { id: 'quick-lecturer-2', text: 'Open a session: choose the course, venue and how long check-in lasts.' },
      { id: 'quick-lecturer-3', text: 'Show the QR code, read out the 8-character code or share the link.' },
      { id: 'quick-lecturer-4', text: 'Mark anyone with a phone problem by hand, then export the register.' },
    ],
  },
  {
    id: 'quick-student',
    title: 'How do students check in?',
    intro: 'You need a Presently account and must be registered for the course.',
    steps: [
      { id: 'quick-student-1', text: 'Sign in and register for your courses.' },
      { id: 'quick-student-2', text: 'Scan the QR code, type the code or open the link.' },
      { id: 'quick-student-3', text: 'Allow location access and wait for the result.' },
      { id: 'quick-student-4', text: 'Check in within 15 minutes of the start, or you are recorded as late.' },
    ],
  },
  {
    id: 'quick-admin',
    title: 'How do administrators set up?',
    intro: 'For departments and universities.',
    steps: [
      { id: 'quick-admin-1', text: 'Add colleges, departments and courses.' },
      { id: 'quick-admin-2', text: 'Add lecture venues and draw their boundaries on the map.' },
      { id: 'quick-admin-3', text: 'Invite staff and choose what each person can do.' },
    ],
  },
];

const guideSections = [
  {
    id: 'guide-lecturer',
    title: 'For lecturers',
    items: [
      { id: 'guide-lecturer-5', text: 'Add a missing hall: open New session, choose Add it, and save while you stand in the hall' },
      { id: 'guide-lecturer-6', text: 'Settle flagged check-ins: open Reports, choose the session, then mark each student present or absent' },
      { id: 'guide-lecturer-1', text: 'Ask your administrator to widen the boundary of a difficult hall' },
      { id: 'guide-lecturer-2', text: 'Mark a student by name and matric number' },
      { id: 'guide-lecturer-3', text: 'Download attendance as PDF, Excel or CSV' },
      { id: 'guide-lecturer-4', text: 'Filter the report for students below 75%' },
    ],
  },
  {
    id: 'guide-student',
    title: 'For students',
    items: [
      { id: 'guide-student-1', text: 'Turn on precise location before you check in' },
      { id: 'guide-student-2', text: 'See your attendance for each course' },
      { id: 'guide-student-3', text: 'Review the devices that use your account' },
      { id: 'guide-student-4', text: 'Choose which notifications you get' },
    ],
  },
  {
    id: 'guide-admin',
    title: 'For administrators',
    items: [
      { id: 'guide-admin-1', text: 'Manage institutions, colleges, departments and courses' },
      { id: 'guide-admin-2', text: 'Manage venues and their map boundaries' },
      { id: 'guide-admin-3', text: 'Manage users and staff permissions' },
      { id: 'guide-admin-4', text: 'Review system logs' },
    ],
  },
];

export const faqItems = [
  {
    id: 'faq-gps',
    q: 'How accurate is the GPS check?',
    a: 'It depends on the phone and the building. Presently takes several readings and compares them with the venue, and a check-in with poor accuracy can be flagged for the lecturer.',
  },
  {
    id: 'faq-battery',
    q: 'What happens if a student’s battery dies?',
    a: 'A lecturer or class rep can mark the student by hand with their name and matric number.',
  },
  {
    id: 'faq-tracking',
    q: 'Is student location tracked all day?',
    a: 'No. Presently uses location when a student tries to check in, not between lectures.',
  },
  {
    id: 'faq-proxy',
    q: 'How does Presently spot proxy check-ins?',
    a: 'It looks at distance from the venue, sudden jumps in location, signs of a fake GPS app, whether the student has used the device before, and whether one phone is used for two students.',
  },
  {
    id: 'faq-late',
    q: 'When is a student marked late?',
    a: 'When a good check-in arrives more than 15 minutes after the session opens. Late check-ins do not count as present for exam clearance.',
  },
  {
    id: 'faq-export',
    q: 'Which formats can we export?',
    a: 'PDF, Excel or CSV, as part of Lecturer Pro and department plans. Late and flagged check-ins count as absent in the file, so settle flagged check-ins first.',
  },
];

const troubleshootingItems = [
  {
    id: 'trouble-location',
    title: 'Location not found',
    description: 'Turn on precise location, close any fake GPS app, move near a window and try again inside the hall.',
  },
  {
    id: 'trouble-session',
    title: 'Session not showing',
    description: 'Make sure you are registered for the course and that the lecturer’s session is still open.',
  },
  {
    id: 'trouble-device',
    title: 'Using a new phone',
    description: 'A first check-in from a new device gets a lower score. Ask your lecturer if it is flagged.',
  },
  {
    id: 'trouble-support',
    title: 'Still stuck?',
    description: 'Email support@getpresently.com.ng with a screenshot and the course code.',
  },
];

const securityStandards = [
  { id: 'security-1', title: 'Who can open a session?', detail: 'Only people with the right role for the course can create and manage its sessions.' },
  { id: 'security-2', title: 'Who can see the records?', detail: 'Students see their own attendance. Lecturers see their courses. Administrators see their institution.' },
  { id: 'security-3', title: 'Who decides a check-in?', detail: 'The server does. A phone sends its readings but cannot approve itself.' },
  { id: 'security-4', title: 'What can it not stop?', detail: 'A modified phone can send false signals. Treat the register as strong evidence, not proof.' },
];

const SECTIONS = [
  ['quick-start', 'Getting started'],
  ['user-guides', 'Common tasks'],
  ['troubleshooting', 'Fix a problem'],
  ['faq', 'Common questions'],
  ['security', 'Security and privacy'],
  ['resource-support', 'Contact us'],
] as const;

const ENTRIES = [
  ...quickStartTracks.flatMap(({ id, title, intro, steps }) => [
    { id, title, detail: intro },
    ...steps.map((step) => ({ id: step.id, title: step.text, detail: title })),
  ]),
  ...guideSections.flatMap(({ title, items }) => items.map((item) => ({ id: item.id, title: item.text, detail: title }))),
  ...troubleshootingItems.map(({ id, title, description }) => ({ id, title, detail: description })),
  ...faqItems.map(({ id, q, a }) => ({ id, title: q, detail: a })),
  ...securityStandards.map(({ id, title, detail }) => ({ id, title, detail })),
  { id: 'resource-support', title: 'Contact us', detail: 'Email the Presently team.' },
];

const heading = 'font-headline text-3xl font-bold leading-tight text-text md:text-4xl';
const found = 'scroll-mt-32 rounded-lg transition-colors duration-500 motion-reduce:transition-none';

export const DocumentationPage: React.FC = () => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [target, setTarget] = useState('');

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return [];
    const inTitle = ENTRIES.filter(({ title }) => title.toLowerCase().includes(term));
    const inDetail = ENTRIES.filter((entry) => !inTitle.includes(entry) && entry.detail.toLowerCase().includes(term));
    return [...inTitle, ...inDetail].slice(0, 8);
  }, [query]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const goTo = (id: string) => {
    const element = document.getElementById(id);
    if (!element) return;
    if (element instanceof HTMLDetailsElement) element.open = true;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTarget(id);
    setQuery('');
    element.setAttribute('tabindex', '-1');
    element.focus({ preventScroll: true });
    element.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
  };

  const mark = (id: string) => `${found} ${target === id ? 'bg-sungold/40' : ''}`;

  return (
    <div className="min-h-screen bg-background text-text">
      <SEO
        title="Attendance Setup Guides and Help"
        description="Set up Presently, run a lecture check-in and fix common problems such as weak GPS, dead phones or a missing session. For lecturers and students."
        canonicalPath="/documentation"
        faq={faqItems}
      />
      <LandingHeader />

      <div className="mx-auto max-w-5xl px-6 pb-24 pt-32">
        <h1 className="max-w-4xl font-headline text-5xl font-bold leading-[1.02] text-balance md:text-7xl">How to set up and use Presently</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-textMuted">
          Short guides for lecturers, students and administrators, and help when a check-in goes wrong.
        </p>

        <form role="search" className="relative z-20 mt-8 max-w-2xl" onSubmit={(event) => { event.preventDefault(); if (results[0]) goTo(results[0].id); }}>
          <div className="flex h-14 items-center gap-3 rounded-full border border-outline bg-surface px-6 focus-within:outline focus-within:outline-2 focus-within:outline-text">
            <Search size={20} aria-hidden="true" className="shrink-0 text-textMuted" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Escape') setQuery(''); }}
              placeholder="Try GPS, late or export"
              aria-label="Search the documentation"
              className="w-full min-w-0 bg-transparent text-base text-text placeholder:text-textMuted focus:outline-none"
            />
          </div>
          {query.trim() && (
            <div className="absolute inset-x-0 top-full mt-2 overflow-hidden rounded-3xl bg-surface p-2 shadow-[0_16px_40px_rgba(27,24,17,0.16)]">
              {results.length ? (
                <ul className="max-h-80 overflow-y-auto">
                  {results.map(({ id, title, detail }) => (
                    <li key={id}>
                      <button type="button" onClick={() => goTo(id)} className="w-full rounded-2xl px-4 py-3 text-left hover:bg-background focus-visible:bg-background focus-visible:outline-none">
                        <span className="block font-semibold text-text">{title}</span>
                        <span className="mt-0.5 block text-sm text-textMuted">{detail}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p role="status" className="px-4 py-3 text-textMuted">Nothing found. Try another word, or email us.</p>
              )}
            </div>
          )}
        </form>

        <div className="mt-14 grid gap-12 lg:mt-20 lg:grid-cols-[200px_minmax(0,1fr)] lg:gap-16">
          <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:self-start">
            <ul className="flex flex-wrap gap-2 lg:block">
              {SECTIONS.map(([id, label]) => (
                <li key={id}>
                  <a href={`#${id}`} className="flex items-center rounded-full border border-outline px-4 text-sm font-medium text-text hover:border-text lg:rounded-none lg:border-0 lg:px-0 lg:text-base lg:text-textMuted lg:underline-offset-4 lg:hover:text-text lg:hover:underline">{label}</a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="min-w-0 space-y-20">
            <section id="quick-start" className="scroll-mt-28">
              <h2 className={heading}>Getting started</h2>
              <div className="mt-8 space-y-5">
                {quickStartTracks.map((track, index) => (
                  <article key={track.id} id={track.id} className={`scroll-mt-28 rounded-[2rem] p-7 md:p-10 ${['bg-sungold text-[#1B1811]', 'bg-surface text-text', 'bg-[#1B1811] text-[#FBF9F4]'][index]}`}>
                    <h3 className="font-headline text-2xl font-bold md:text-3xl">{track.title}</h3>
                    <p className="mt-2">{track.intro}</p>
                    <ol className="mt-7 grid gap-x-10 gap-y-6 md:grid-cols-2">
                      {track.steps.map((step, i) => (
                        <li key={step.id} id={step.id} className={`flex gap-4 scroll-mt-32 ${target === step.id ? 'rounded-lg outline outline-2 outline-offset-8 outline-current' : ''}`}>
                          <span aria-hidden="true" className="font-headline text-3xl font-extrabold leading-none">{i + 1}</span>
                          <span className="leading-relaxed">{step.text}</span>
                        </li>
                      ))}
                    </ol>
                  </article>
                ))}
              </div>
              <p className="mt-6 text-textMuted">Want the detail? See <Link to="/how-it-works" className={inlineLink}>what happens during a check-in</Link>.</p>
            </section>

            <section id="user-guides" className="scroll-mt-28">
              <h2 className={heading}>Common tasks</h2>
              <div className="mt-6 divide-y divide-outline border-y border-outline">
                {guideSections.map((guide) => (
                  <div key={guide.id} id={guide.id} className="grid scroll-mt-28 gap-4 py-7 md:grid-cols-[1fr_2fr]">
                    <h3 className="font-headline text-xl font-bold">{guide.title}</h3>
                    <ul className="space-y-3 leading-relaxed text-textMuted">
                      {guide.items.map((item) => <li key={item.id} id={item.id} className={mark(item.id)}>{item.text}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            <section id="troubleshooting" className="scroll-mt-28">
              <h2 className={heading}>Fix a problem</h2>
              <dl className="mt-6 grid gap-x-12 gap-y-8 md:grid-cols-2">
                {troubleshootingItems.map((item) => (
                  <div key={item.id} id={item.id} className={mark(item.id)}>
                    <dt className="font-headline text-xl font-bold">{item.title}</dt>
                    <dd className="mt-2 leading-relaxed text-textMuted">{item.description}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section id="faq" className="scroll-mt-28">
              <h2 className={heading}>Common questions</h2>
              <div className="mt-6 divide-y divide-outline border-y border-outline">
                {faqItems.map((item) => (
                  <details key={item.id} id={item.id} className={`group ${mark(item.id)}`}>
                    <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-text [&::-webkit-details-marker]:hidden">
                      <h3 className="font-headline text-lg font-semibold">{item.q}</h3>
                      <Plus size={20} aria-hidden="true" className="shrink-0 transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none" />
                    </summary>
                    <p className="pb-6 pr-8 leading-relaxed text-textMuted">{item.a}</p>
                  </details>
                ))}
              </div>
            </section>

            <section id="security" className="scroll-mt-28">
              <h2 className={heading}>Security and privacy</h2>
              <dl className="mt-6 grid gap-x-12 gap-y-8 md:grid-cols-2">
                {securityStandards.map((item) => (
                  <div key={item.id} id={item.id} className={mark(item.id)}>
                    <dt className="font-headline text-xl font-bold">{item.title}</dt>
                    <dd className="mt-2 leading-relaxed text-textMuted">{item.detail}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section id="resource-support" className="scroll-mt-28">
              <h2 className={heading}>Contact us</h2>
              <p className="mt-4 max-w-xl leading-relaxed text-textMuted">Send the course code and a screenshot of what you see. It helps us find the problem faster.</p>
              <a href="mailto:support@getpresently.com.ng" className={`${mainAction} mt-6 max-w-full`}>Email support</a>
            </section>
          </div>
        </div>

        <StartFree title="Set up your first session." text="One course is free, with unlimited students and sessions. Students never pay.">
          <StartFreeButton />
          <Link to="/for-lecturers" className={bandLink}>See how it works for lecturers</Link>
        </StartFree>
      </div>
      <LandingFooter />
    </div>
  );
};
