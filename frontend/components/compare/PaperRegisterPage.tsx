import React from 'react';
import { Link } from 'react-router-dom';
import { PublicPage, Section, inlineLink } from '../PublicPage';
import { SEO } from '../SEO';
import { ComparisonTable, FaqSection, RelatedLinks, SampleRegister, StartFreeButton, type FaqItem } from '../marketing/blocks';
import { HUB, compareBreadcrumbs } from './AlternativePage';

const PATH = '/alternatives/paper-register';

const ROWS: Array<[string, string, string]> = [
  ['Signing for a friend', 'Easy. One pen can write five names, and the sheet looks normal.', 'Harder. Each check-in comes from a student’s own account and is compared with the venue.'],
  ['Time in class', 'A sheet passes along every row, or you call every name', 'Students check in at the same time while you teach'],
  ['Doubtful entries', 'You notice only if you recognise the handwriting', 'Flagged on the register so you can ask the student'],
  ['Adding it up', 'Someone counts the sheets at the end of the semester', 'Totals update after each session'],
  ['If it gets lost', 'The record is gone', 'The record stays in your account'],
  ['No phone, power or signal', 'Works', 'A student with Presently open can scan without signal. Mark dead phones by hand.'],
  ['Cost', 'Paper and someone’s time', 'Free for one course. ₦3,000 a month for unlimited courses. Students pay nothing.'],
];

const FAQ: FaqItem[] = [
  { q: 'Can students still cheat?', a: 'Some may try. A student can hand a phone to a friend who is going to class, and a modified phone can lie about its location. Presently makes cheating harder and leaves a record, but it is strong evidence, not proof.' },
  { q: 'What if a student has no smartphone?', a: 'Mark them by hand with their name and matric number. A class rep can also do this for registered students while the session is open.' },
  { q: 'Can I keep using paper as a backup?', a: 'Yes. Many lecturers will want both for the first few weeks. Compare the two, then decide which one you trust.' },
  { q: 'What do I need to start?', a: 'A lecturer account, a course, and your university on Presently. If your hall is missing, stand in it and add it. If your university is missing, email support@getpresently.com.ng.' },
];

export const PaperRegisterPage: React.FC = () => (
  <>
    <SEO
      title="Alternative to the Paper Attendance Register"
      description="Paper registers hide proxy signing and take time to add up. See what changes with location-checked attendance, and when paper still works better."
      canonicalPath={PATH}
      faq={FAQ}
      breadcrumbs={compareBreadcrumbs('Paper register', PATH)}
    />
    <PublicPage
      closing={{ title: 'Run it beside paper for one week.', text: 'Use your free course in your next lecture and keep the sheet going too. Then compare the two lists.', actions: <StartFreeButton /> }}
      name="Paper register"
      parent={HUB}
      title="The paper register cannot tell you who was in the hall."
      intro="It tells you whose name was written down. Presently ties each name to a student account, a place and a time, and shows you the check-ins that look wrong."
      visual={<SampleRegister />}
    >
      <Section
        title="What goes wrong with paper"
        answer="Picture a 300-level class on a Monday morning. You pass a sheet round at 8:15. By the time it reaches the back, some names are in the same handwriting, two rows never saw it, and a latecomer adds four friends at the door."
      >
        <p className="mt-6 max-w-[720px] text-lg leading-relaxed text-textMuted">
          Calling names is fairer but slow. At three seconds a name, 300 names take 15 minutes. Then exam time comes, and someone has to add up a semester of loose sheets to work out who reached the attendance minimum.
        </p>
      </Section>

      <Section wide title="Paper and Presently, side by side.">
        <ComparisonTable caption="Paper register and Presently compared" left="Paper register" right="Presently" rows={ROWS} />
      </Section>

      <Section
        title="How the location check helps"
        answer="You open a session for a course and a venue, then put the code on the board. Each phone sends several location readings, and the server compares them with the venue. A good check-in goes on the register. A weak or odd one is flagged. A faked location is refused."
      >
        <p className="mt-6 max-w-[720px] text-lg leading-relaxed text-textMuted">
          The flagged list is the useful part. Instead of suspecting the whole class, you have a few names to ask about. Read <Link className={inlineLink} to="/how-it-works">how a check-in is decided</Link>.
        </p>
      </Section>

      <Section
        title="What it cannot do"
        answer="GPS can drift in a concrete hall, so an honest student may be flagged or turned away. Presently cannot see who is holding the phone either. You still decide, and you can mark anyone by hand."
      />

      <FaqSection items={FAQ} />


      <RelatedLinks
        links={[
          ['/blog/stop-proxy-attendance-without-fingerprint-scanners', 'How to stop proxy attendance without fingerprint scanners', 'What you can change in your next lecture'],
          ['/for-lecturers', 'Presently for lecturers', 'The steps, the price and the limits'],
          [HUB.to, 'Compare attendance tools', 'Presently beside the other tools for Nigerian universities'],
        ]}
      />
    </PublicPage>
  </>
);
