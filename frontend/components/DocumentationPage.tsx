import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  HelpCircle,
  CheckCircle2,
  Book,
  Shield,
  Zap,
  Search,
  ChevronRight,
  MessageCircle,
  X,
  GraduationCap,
  ServerCog,
  LifeBuoy,
  Workflow,
  Lock,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { LandingFooter } from './LandingFooter';
import { LandingHeader } from './LandingHeader';
import { SEO } from './SEO';

type SearchEntry = {
  id: string;
  targetId: string;
  sectionId: string;
  title: string;
  detail: string;
  kind: 'quick-start' | 'guide' | 'faq' | 'troubleshooting' | 'security' | 'integration' | 'resource';
};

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
      { id: 'guide-lecturer-1', text: 'Widen the allowed distance for a large or difficult hall' },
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
    a: 'It looks at distance from the venue, sudden jumps in location, signs of a fake GPS app, and whether the student has used the device before.',
  },
  {
    id: 'faq-late',
    q: 'When is a student marked late?',
    a: 'When a good check-in arrives more than 15 minutes after the session opens. Late check-ins do not count as present for exam clearance.',
  },
  {
    id: 'faq-export',
    q: 'Which formats can we export?',
    a: 'Course attendance can be downloaded as PDF, Excel or CSV.',
  },
];

const troubleshootingItems = [
  {
    id: 'trouble-location',
    title: 'Location not found',
    description: 'Turn on precise location, close any fake GPS app, move near a window and try again inside the hall.',
    icon: Zap,
  },
  {
    id: 'trouble-session',
    title: 'Session not showing',
    description: 'Make sure you are registered for the course and that the lecturer’s session is still open.',
    icon: Search,
  },
  {
    id: 'trouble-device',
    title: 'Using a new phone',
    description: 'A first check-in from a new device gets a lower score. Ask your lecturer if it is flagged.',
    icon: Shield,
  },
  {
    id: 'trouble-support',
    title: 'Still stuck?',
    description: 'Email support@getpresently.com.ng with a screenshot and the course code.',
    icon: MessageCircle,
  },
];

const securityStandards = [
  { id: 'security-1', title: 'Who can open a session?', detail: 'Only people with the right role for the course can create and manage its sessions.' },
  { id: 'security-2', title: 'Who can see the records?', detail: 'Students see their own attendance. Lecturers see their courses. Administrators see their institution.' },
  { id: 'security-3', title: 'Who decides a check-in?', detail: 'The server does. A phone sends its readings but cannot approve itself.' },
  { id: 'security-4', title: 'What can it not stop?', detail: 'A modified phone can send false signals. Treat the register as strong evidence, not proof.' },
];

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const DocumentationPage: React.FC = () => {
  const targetRefs = useRef<Record<string, HTMLElement | null>>({});
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [highlightedTargetId, setHighlightedTargetId] = useState<string>('');
  const [highlightedTerm, setHighlightedTerm] = useState<string>('');

  const searchEntries = useMemo<SearchEntry[]>(
    () => [
      { id: 'hero-title', targetId: 'hero-title', sectionId: 'hero', title: 'Presently documentation', detail: 'Setup, check-in and troubleshooting.', kind: 'resource' },
      { id: 'hero-subtitle', targetId: 'hero-subtitle', sectionId: 'hero', title: 'Setup guides', detail: 'For lecturers, students and administrators.', kind: 'resource' },
      ...quickStartTracks.flatMap((track) => [
        {
          id: `search-${track.id}`,
          targetId: track.id,
          sectionId: 'quick-start',
          title: track.title,
          detail: track.intro,
          kind: 'quick-start' as const,
        },
        ...track.steps.map((step) => ({
          id: `search-${step.id}`,
          targetId: step.id,
          sectionId: 'quick-start',
          title: step.text,
          detail: track.title,
          kind: 'quick-start' as const,
        })),
      ]),
      ...guideSections.flatMap((guide) => [
        {
          id: `search-${guide.id}`,
          targetId: guide.id,
          sectionId: 'user-guides',
          title: guide.title,
          detail: 'Common tasks by role.',
          kind: 'guide' as const,
        },
        ...guide.items.map((item) => ({
          id: `search-${item.id}`,
          targetId: item.id,
          sectionId: 'user-guides',
          title: item.text,
          detail: guide.title,
          kind: 'guide' as const,
        })),
      ]),
      ...faqItems.map((faq) => ({
        id: `search-${faq.id}`,
        targetId: faq.id,
        sectionId: 'faq',
        title: faq.q,
        detail: faq.a,
        kind: 'faq' as const,
      })),
      ...troubleshootingItems.map((item) => ({
        id: `search-${item.id}`,
        targetId: item.id,
        sectionId: 'troubleshooting',
        title: item.title,
        detail: item.description,
        kind: 'troubleshooting' as const,
      })),
      ...securityStandards.map((item) => ({
        id: `search-${item.id}`,
        targetId: item.id,
        sectionId: 'security',
        title: item.title,
        detail: item.detail,
        kind: 'security' as const,
      })),
      { id: 'search-resource-support', targetId: 'resource-support', sectionId: 'resources', title: 'Contact Support', detail: 'Email the Presently team.', kind: 'resource' },
    ],
    []
  );

  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      return searchEntries.slice(0, 8);
    }

    return searchEntries
      .map((entry) => {
        const haystack = `${entry.title} ${entry.detail}`.toLowerCase();
        const score = haystack.includes(normalized)
          ? (entry.title.toLowerCase().includes(normalized) ? 3 : 1)
          : 0;
        return { entry, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((item) => item.entry)
      .slice(0, 10);
  }, [query, searchEntries]);

  const registerTargetRef = (id: string) => (element: HTMLElement | null) => {
    targetRefs.current[id] = element;
  };

  const isExpanded = isSearchFocused || query.length > 0;

  const getMarkedCopy = (text: string, targetId: string) => {
    const shouldMark = highlightedTargetId === targetId && highlightedTerm.trim();
    if (!shouldMark) return text;

    const matcher = new RegExp(`(${escapeRegExp(highlightedTerm)})`, 'ig');
    const parts = text.split(matcher);

    return (
      <>
        {parts.map((part, index) =>
          part.toLowerCase() === highlightedTerm.toLowerCase() ? (
            <mark key={`${targetId}-${index}`} className="bg-primary/35 text-text px-1 rounded">
              {part}
            </mark>
          ) : (
            <React.Fragment key={`${targetId}-${index}`}>{part}</React.Fragment>
          )
        )}
      </>
    );
  };

  const getTargetClass = (targetId: string) =>
    highlightedTargetId === targetId ? 'ring-2 ring-primary/50 bg-primary/5 transition-all' : '';

  const handleSearchSelect = (entry: SearchEntry) => {
    const target = targetRefs.current[entry.targetId];
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setHighlightedTargetId(entry.targetId);
    setHighlightedTerm(query.trim() || entry.title);
    setIsSearchFocused(false);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsSearchFocused(true);
        window.setTimeout(() => searchInputRef.current?.focus(), 0);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-surface text-textMuted font-sans selection:bg-primary selection:text-black">
      <SEO
        title="Attendance Setup Guides and Help"
        description="Set up Presently, run a lecture check-in and fix common problems such as weak GPS, dead phones or a missing session. For lecturers and students."
        canonicalPath="/documentation"
        faq={faqItems}
      />
      <LandingHeader />

      <div className="pt-32 pb-44 px-6 max-w-7xl mx-auto">
        <section id="hero" ref={registerTargetRef('hero')} className="mb-14">
          <h1 id="hero-title" ref={registerTargetRef('hero-title')} className={`font-headline text-4xl md:text-6xl font-bold mb-5 tracking-tight scroll-mt-40 rounded-xl ${getTargetClass('hero-title')}`}>
            {getMarkedCopy('How to set up and use Presently', 'hero-title')}
          </h1>
          <p id="hero-subtitle" ref={registerTargetRef('hero-subtitle')} className={`text-lg md:text-xl text-textMuted max-w-3xl leading-relaxed scroll-mt-40 rounded-xl ${getTargetClass('hero-subtitle')}`}>
            {getMarkedCopy('Lecturers open a session, students check in from their phones, and the register is ready to export. These guides cover setup, daily use and common check-in problems.', 'hero-subtitle')}
          </p>
        </section>

        <section id="resources" ref={registerTargetRef('resources')} className="scroll-mt-40 bg-surface/50 border border-outline rounded-2xl p-6 mb-14 flex flex-col lg:flex-row gap-4 lg:items-center justify-between">
          <div className="flex items-start gap-4 text-textMuted">
            <div className="bg-surfaceHigh p-2.5 rounded-lg"><HelpCircle size={20} /></div>
            <div>
              <p className="text-text font-semibold mb-1">Need help quickly?</p>
              <p>Use <span className="font-semibold text-text">Find</span> at the bottom of the page, or email us.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <div id="resource-support" ref={registerTargetRef('resource-support')} className={`rounded-full ${getTargetClass('resource-support')}`}>
              <a href="mailto:support@getpresently.com.ng" className="inline-flex h-11 items-center rounded-full bg-primary px-5 font-semibold text-black">
                {getMarkedCopy('Contact Support', 'resource-support')}
              </a>
            </div>
          </div>
        </section>

        <div className="space-y-24">
          <section id="quick-start" ref={registerTargetRef('quick-start')} className="scroll-mt-40">
            <h2 className="font-headline text-3xl font-bold mb-8 flex items-center gap-3">
              <Workflow size={24} className="text-primary" />
              Getting started
            </h2>
            <div className="grid lg:grid-cols-3 gap-6">
              {quickStartTracks.map((track, index) => (
                <article key={track.id} ref={registerTargetRef(track.id)} className={`rounded-3xl border border-outline bg-surface/40 p-7 ${getTargetClass(track.id)}`}>
                  <div className="flex items-center gap-3 mb-4">
                    {index === 0 && <GraduationCap size={20} className="text-primary" />}
                    {index === 1 && <Book size={20} className="text-primary" />}
                    {index === 2 && <ServerCog size={20} className="text-primary" />}
                    <h3 className="font-headline text-xl font-bold text-text">{getMarkedCopy(track.title, track.id)}</h3>
                  </div>
                  <p className="text-sm text-textMuted mb-5">{getMarkedCopy(track.intro, track.id)}</p>
                  <ul className="space-y-3">
                    {track.steps.map((step) => (
                      <li key={step.id} ref={registerTargetRef(step.id)} className={`text-sm flex gap-2 items-start rounded-lg p-2 ${getTargetClass(step.id)}`}>
                        <CheckCircle2 size={15} className="text-primary mt-0.5" />
                        <span>{getMarkedCopy(step.text, step.id)}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>

          <section id="user-guides" ref={registerTargetRef('user-guides')} className="scroll-mt-40">
            <h2 className="font-headline text-3xl font-bold mb-8 flex items-center gap-3">
              <Book size={24} className="text-primary" />
              Common tasks
            </h2>
            <div className="grid md:grid-cols-3 gap-6">
              {guideSections.map((guide) => (
                <article key={guide.id} ref={registerTargetRef(guide.id)} className={`p-8 bg-surface/30 border border-white/10 rounded-3xl ${getTargetClass(guide.id)}`}>
                  <h3 className="font-headline text-xl font-bold mb-4 flex items-center justify-between text-text">
                    {getMarkedCopy(guide.title, guide.id)}
                    <ChevronRight size={18} className="text-textMuted" />
                  </h3>
                  <ul className="space-y-3 text-sm text-textMuted">
                    {guide.items.map((item) => (
                      <li key={item.id} ref={registerTargetRef(item.id)} className={`flex gap-2 items-start rounded-lg p-2 ${getTargetClass(item.id)}`}>
                        <CheckCircle2 size={15} className="text-primary mt-0.5" />
                        <span>{getMarkedCopy(item.text, item.id)}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>

          <section id="faq" ref={registerTargetRef('faq')} className="scroll-mt-40 bg-background -mx-6 px-6 py-20 border-y border-white/5">
            <div className="max-w-5xl mx-auto">
              <h2 className="font-headline text-3xl md:text-4xl font-bold mb-10 text-center">Frequently Asked Questions</h2>
              <div className="grid md:grid-cols-2 gap-5">
                {faqItems.map((item) => (
                  <article key={item.id} ref={registerTargetRef(item.id)} className={`bg-surface/10 border border-white/10 p-6 rounded-2xl ${getTargetClass(item.id)}`}>
                    <h3 className="font-headline font-bold text-base mb-3 flex items-start gap-2 text-text">
                      <HelpCircle size={16} className="text-primary mt-1" />
                      <span>{getMarkedCopy(item.q, item.id)}</span>
                    </h3>
                    <p className="text-sm leading-relaxed">{getMarkedCopy(item.a, item.id)}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section id="troubleshooting" ref={registerTargetRef('troubleshooting')} className="scroll-mt-40">
            <h2 className="font-headline text-3xl font-bold mb-8 flex items-center gap-3">
              <LifeBuoy size={24} className="text-primary" />
              Troubleshooting
            </h2>
            <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-6">
              {troubleshootingItems.map((item) => (
                <article key={item.id} ref={registerTargetRef(item.id)} className={`p-6 bg-surface/50 border border-white/10 rounded-2xl ${getTargetClass(item.id)}`}>
                  <item.icon size={24} className="text-primary mb-4" />
                  <h3 className="font-headline font-bold mb-2 text-text">{getMarkedCopy(item.title, item.id)}</h3>
                  <p className="text-sm">{getMarkedCopy(item.description, item.id)}</p>
                </article>
              ))}
            </div>
          </section>

          <section id="security" ref={registerTargetRef('security')} className="scroll-mt-40">
            <h2 className="font-headline text-3xl font-bold mb-8 flex items-center gap-3">
              <Lock size={24} className="text-primary" />
              Security and privacy
            </h2>
            <div className="grid md:grid-cols-2 gap-5">
              {securityStandards.map((item) => (
                <article key={item.id} ref={registerTargetRef(item.id)} className={`rounded-2xl border border-outline bg-surface/30 p-6 ${getTargetClass(item.id)}`}>
                  <h3 className="font-semibold text-text mb-2">{getMarkedCopy(item.title, item.id)}</h3>
                  <p className="text-sm">{getMarkedCopy(item.detail, item.id)}</p>
                </article>
              ))}
            </div>
          </section>

        </div>
      </div>

      <div className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-[120] transition-all duration-300 ${isExpanded ? 'w-[min(94vw,760px)]' : 'w-36'}`}>
        <div className="relative">
          {(isSearchFocused || query) && (
            <div className="absolute bottom-full mb-3 w-full rounded-2xl border border-outline bg-surface/95 backdrop-blur-xl shadow-2xl overflow-hidden">
              <div className="px-4 py-3 border-b border-outline text-xs text-textMuted">
                {query ? `Results for "${query}"` : 'Search all documentation'}
              </div>
              <div className="max-h-72 overflow-y-auto">
                {results.length > 0 ? (
                  results.map((result) => (
                    <button
                      key={result.id}
                      type="button"
                      onClick={() => handleSearchSelect(result)}
                      className="w-full px-4 py-3 text-left hover:bg-surfaceHigh/60 transition-colors border-b border-outline/40 last:border-b-0"
                    >
                      <p className="text-sm font-semibold text-text">{result.title}</p>
                      <p className="text-xs text-textMuted mt-0.5">{result.detail}</p>
                    </button>
                  ))
                ) : (
                  <p className="px-4 py-4 text-sm text-textMuted">No matches found. Try terms like "attendance", "GPS", "analytics", or "security".</p>
                )}
              </div>
            </div>
          )}

          <div className="rounded-full border border-primary/30 bg-surface/95 backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.35)] px-2.5 h-12 flex items-center">
            <button
              type="button"
              onClick={() => {
                setIsSearchFocused(true);
                searchInputRef.current?.focus();
              }}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/15 text-primary shrink-0"
              aria-label="Focus find search input"
            >
              <Search size={14} />
              <span className="text-xs font-semibold tracking-wide">Find</span>
            </button>
            <input
              ref={searchInputRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setIsSearchFocused(false), 120)}
              className={`bg-transparent outline-none text-sm text-text placeholder:text-textMuted transition-all duration-300 ${
                isExpanded ? 'w-full opacity-100 ml-2 pr-2' : 'w-0 opacity-0 pointer-events-none ml-0 pr-0'
              }`}
              placeholder="Search everything in documentation... (Ctrl/Cmd + K)"
              aria-label="Find documentation content"
            />
            {query && isExpanded && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="w-8 h-8 rounded-full hover:bg-surfaceHigh/80 text-textMuted hover:text-text flex items-center justify-center shrink-0"
                aria-label="Clear find query"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto -mt-24 mb-24 max-w-7xl px-6">
        <Link to="/how-it-works" className="inline-flex items-center font-semibold text-text underline decoration-sungold decoration-2 underline-offset-4">See what happens during a check-in</Link>
      </div>
      <LandingFooter />
    </div>
  );
};
