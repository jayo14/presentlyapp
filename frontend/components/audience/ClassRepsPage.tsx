import React from 'react';
import { Link } from 'react-router-dom';
import { closingLink } from '../LandingPage/Closing';
import { PublicPage, Section, inlineLink } from '../PublicPage';
import { SEO } from '../SEO';
import { CheckList, FaqSection, Photo, RelatedLinks, StartFreeButton, Steps, type FaqItem } from '../marketing/blocks';

const STEPS: Array<[string, string]> = [
  ['Your lecturer opens the session', 'They choose the course, the hall and how long the session lasts. Reps cannot open a session.'],
  ['The code goes on the board', 'If you are asked to share the link, post it once in the class group, close to the start of the lecture.'],
  ['Your coursemates check in', 'Each person uses their own phone and account, inside the hall. You check in on your own phone too.'],
  ['You help with the problems', 'If a phone is dead, mark that student present or late while the session is still open.'],
];

const FAQ: FaqItem[] = [
  { q: 'Can I mark myself present?', a: 'No. Check in on your own phone like everyone else. If that fails, ask your lecturer to mark you.' },
  { q: 'Can I mark someone who is on the way?', a: 'You should not. Your account is stored with every mark you make, so your lecturer can see which ones came from you.' },
  { q: 'Is it a problem if the link reaches people outside the hall?', a: 'The link alone is not enough. Presently compares each phone with the venue, and a check-in from the link is refused when the phone is outside the boundary. It is still best to keep the link in the class group.' },
  { q: 'Does it cost me or my coursemates anything?', a: 'No. Students are never charged, and that includes class reps. The lecturer or the school pays.' },
  { q: 'How do I become the rep on Presently?', a: 'Your lecturer adds you for their course. You must already be registered for it.' },
];

export const ClassRepsPage: React.FC = () => (
  <>
    <SEO
      title="Attendance for Class Reps: What You Can Do"
      description="Share the check-in link, help coursemates with dead phones and mark them by hand. See what a class rep can and cannot do. Free for students."
      canonicalPath="/for-class-reps"
      faq={FAQ}
    />
    {/* Photo from Pexels (Pexels licence), the same file as the landing page. */}
    <PublicPage
      closing={{
        title: 'Want this in your class?',
        text: 'Send this page to your lecturer. They can start free with one course, and your whole class can use it.',
        actions: (
          <>
            <StartFreeButton label="Create a free account" />
            <Link to="/for-lecturers" className={closingLink}>The page for lecturers</Link>
          </>
        ),
      }}
      name="For class reps"
      title="No more carrying the attendance sheet."
      intro="Your coursemates check in on their own phones. You help the few who cannot, and nobody has a reason to beg you to write their name."
      visual={<Photo src="/images/landing/students-outside-1800.webp" srcSet="/images/landing/students-outside-900.webp 900w, /images/landing/students-outside-1800.webp 1800w" width={1800} height={1200} position="object-[44%_50%]" alt="Three students laughing together as they leave a campus building." />}
    >
      <Section
        title="The part of the job nobody wants"
        answer="You guard the sheet, chase the back row and answer the late-night messages asking you to add a name. If the sheet goes missing, it is your fault. If you refuse a friend, that is your fault too."
      />

      <Section title="What happens in a lecture">
        <Steps items={STEPS} />
      </Section>

      <Section title="How to mark someone by hand" answer="Use this for a dead phone, no phone, or a location that will not settle. First check that the person is really in the hall.">
        <div className="mt-6"><CheckList
          items={[
            'Sign in, add /dashboard/sessions to the site address, and open the live session.',
            'Choose manual attendance.',
            'Enter the student’s full name and matric number, then save.',
            'If you are told the student is not registered for the course, send them to the lecturer.',
          ]}
        /></div>
      </Section>

        <Section title="What you can do">
          <CheckList
            items={[
              'Mark a registered coursemate present or late while the session is open',
              'Pass on the link your lecturer shares',
              'See your own attendance record',
            ]}
          />
        </Section>
        <Section title="What stays with your lecturer">
          <ul className="list-disc space-y-4 pl-5 text-lg leading-relaxed text-textMuted md:text-xl md:leading-relaxed">
            <li>Opening and ending sessions</li>
            <li>Marking anyone after the session has ended</li>
            <li>Marking you, if your own check-in fails</li>
            <li>Deciding what to do about flagged check-ins</li>
            <li>The full register. Ask your lecturer if you need a copy</li>
          </ul>
        </Section>

      <Section
        id="pricing"
        title="What it costs you"
        answer={<>Nothing. Students and class reps are never charged. Your lecturer can start with one free course. See <Link className={inlineLink} to="/for-lecturers">what a lecturer gets</Link>.</>}
      />

      <FaqSection items={FAQ} />


      <RelatedLinks
        links={[
          ['/blog/gps-attendance-in-concrete-lecture-halls', 'Why GPS struggles in concrete halls', 'What to try when a coursemate cannot check in'],
          ['/how-it-works', 'How a check-in works', 'Every result, from accepted to refused'],
          ['/alternatives/paper-register', 'Presently or the paper register', 'What changes when the sheet goes away'],
        ]}
      />
    </PublicPage>
  </>
);
