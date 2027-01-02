import React from 'react';
import { Link } from 'react-router-dom';
import { CHECKED_ON, COMPETITORS, OTHER_TOOLS } from '../../data/competitors';
import { PublicPage, Section, inlineLink } from '../PublicPage';
import { SEO } from '../SEO';
import { SITE_URL } from '../seo/seoConfig';
import { FaqSection, RelatedLinks, StartFreeButton, type FaqItem } from '../marketing/blocks';
import { HUB } from './AlternativePage';

const SUMMARY: Record<string, { fit: string; pay: string }> = {
  attenova: { fit: 'A university that wants classes, hostels, chapel and exams in one system, with face checks and offline use', pay: 'Students, ₦5,000 a semester as standard' },
  zentor: { fit: 'An institution that wants a changing QR code, face photos and a view for parents', pay: 'No price found' },
  ueno: { fit: 'Halls with poor GPS, where everyone can install an app', pay: 'No price found for departments' },
};

const OPTIONS = [
  { name: 'Presently', to: '/features', link: 'See Presently’s features', fit: 'A lecturer who wants to start today, or a department that wants the same register for every course', pay: 'The lecturer or the school. Students pay nothing.' },
  { name: 'Paper register', to: '/alternatives/paper-register', link: 'Paper and Presently compared', fit: 'Small classes where you know every face, or a class where few people have phones', pay: 'Nobody, apart from paper and time' },
  ...COMPETITORS.map(({ slug, name }) => ({ name, to: `/alternatives/${slug}`, link: `${name} and Presently compared`, ...SUMMARY[slug] })),
];

const FAQ: FaqItem[] = [
  { q: 'Which attendance app is best for Nigerian universities?', a: 'It depends on what you need. Look first at who pays, whether students must install an app, what happens without internet, and whether you need a face check. We make Presently, so we do not rank the list.' },
  { q: 'Which tools let one lecturer start alone?', a: 'Presently does, with one free course, as long as your university is listed. You can add a missing hall yourself. Attenova starts with the university, and Zentor describes its users as members of partner institutions. Ueno offers pilots for a few courses, so ask them.' },
  { q: 'Can any of them stop proxy attendance completely?', a: 'Be careful with any tool that says so. Location can drift or be faked, and phones can be shared. These tools make cheating harder and give you something to check.' },
];

export const ComparePage: React.FC = () => (
  <>
    <SEO
      title="Lecture Attendance Apps in Nigeria Compared"
      description="Paper, Attenova, Zentor, Ueno, AttendSys, Fasvia and Presently: who each suits, who pays and what to ask. Written by the makers of Presently."
      canonicalPath={HUB.to}
      pageType="CollectionPage"
      faq={FAQ}
      breadcrumbs={[
        { name: 'Home', url: `${SITE_URL}/` },
        { name: HUB.name, url: `${SITE_URL}${HUB.to}` },
      ]}
    />
    <PublicPage
      closing={{ title: 'Test Presently in your own hall.', text: 'One course is free, with unlimited students. Try it next to whatever you use now.', actions: <StartFreeButton /> }}
      name={HUB.name}
      title="Lecture attendance tools for Nigerian universities"
      intro={<>We make Presently, so this is not a neutral ranking. It is a list of what each option suits, based on what each provider says on its own website. Checked {CHECKED_ON}. Confirm with the provider before you decide.</>}
    >
      <Section wide title="What each option suits.">
        <ul className="mt-8 divide-y divide-outline border-y border-outline">
          {OPTIONS.map(({ name, to, link, fit, pay }) => (
            <li key={name} className="grid gap-x-8 gap-y-3 py-9 md:grid-cols-[1fr_2fr]">
              <h3 className="font-headline text-[32px] font-bold leading-none md:text-[40px]">{name}</h3>
              <div className="text-lg">
                <p className="leading-relaxed text-textMuted"><span className="font-semibold text-text">Suits:</span> {fit}</p>
                <p className="mt-1 leading-relaxed text-textMuted"><span className="font-semibold text-text">Who pays:</span> {pay}</p>
                <Link to={to} className={`${inlineLink} mt-2 inline-flex items-center`}>{link}</Link>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Two more to know about">
        <div className="grid gap-10 md:grid-cols-2">
          {OTHER_TOOLS.map(({ name, site, text }) => (
            <div key={name}>
              <h3 className="font-headline text-[28px] font-bold leading-tight">{name}</h3>
              <p className="mt-2 leading-relaxed text-textMuted">{text}</p>
              <p className="mt-2 text-sm text-textMuted">Source: {site.replace('https://', '').replace(/\/$/, '')}, checked {CHECKED_ON}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section
        title="Four questions that settle it"
        answer="Ask these before you look at any feature list."
      >
        <dl className="mt-8 grid gap-x-12 gap-y-10 md:grid-cols-2">
          {[
            ['Who pays?', 'If students pay, decide now what happens to the ones who cannot.'],
            ['Can you start alone?', 'Some tools need the university to join first. That can take weeks.'],
            ['What happens without signal?', 'Try it in your worst hall, not in your office.'],
            ['Can you take the records out?', 'You will need a PDF or Excel file when the department asks for it.'],
          ].map(([q, a]) => (
            <div key={q}>
              <dt className="font-headline text-[28px] font-bold leading-tight">{q}</dt>
              <dd className="mt-2 text-lg leading-relaxed text-textMuted">{a}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <FaqSection items={FAQ} />


      <RelatedLinks
        links={[
          ['/blog/what-to-check-before-trusting-an-attendance-app', 'What to check before trusting an attendance app', 'Privacy, who pays, exports and fallback'],
          ['/for-departments', 'Presently for departments', 'Seats, prices and what administrators can see'],
          ['/pricing', 'Plans and prices', 'Every Presently plan in naira'],
        ]}
      />
    </PublicPage>
  </>
);
