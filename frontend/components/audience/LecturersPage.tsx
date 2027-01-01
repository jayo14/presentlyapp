import React from 'react';
import { Link } from 'react-router-dom';
import { LECTURER_PLANS } from '../../data/plans';
import { ink, quiet } from '../LandingPage/ui';
import { DataTable, PublicPage, Section, inlineLink } from '../PublicPage';
import { SEO } from '../SEO';
import { FaqSection, Photo, RelatedLinks, StartFreeButton, Steps, type FaqItem } from '../marketing/blocks';

const STEPS: Array<[string, string]> = [
  ['Open a session', 'Pick the course, the lecture hall and how long the session lasts.'],
  ['Put the code on the board', 'Show the QR code, write up the 8-character code or share the link in the class group.'],
  ['Students check in', 'They do it at their seats while you begin. The server compares each phone’s location with the hall.'],
  ['Read the register', 'You see who is present, who is missing and who was flagged. Ask about the flagged names and mark dead phones by hand.'],
];

const FAQ: FaqItem[] = [
  { q: 'Do I need permission from my university?', a: 'You do not need approval to open a lecturer account. Your university must be on Presently, so email support@getpresently.com.ng if it is missing. If your hall is missing, stand in it and add it yourself. Also check whether your department has its own rule on attendance records.' },
  { q: 'Do my students have to pay?', a: 'No. Students are never charged. You or your school pay, and one course is free.' },
  { q: 'Do my students need to install anything?', a: 'No. The link opens in the phone’s browser. They do need a Presently account and must be registered for your course.' },
  { q: 'What happens when I have a second course?', a: 'The free plan is for one course. Lecturer Pro is ₦3,000 a month and covers unlimited courses, with analytics and exports.' },
];

export const LecturersPage: React.FC = () => (
  <>
    <SEO
      title="Attendance for University Lecturers in Nigeria"
      description="Open a session, put a code on the board and get a location-checked register. One course is free with unlimited students. Students never pay."
      canonicalPath="/for-lecturers"
      faq={FAQ}
      software
    />
    {/* Photo from Pexels (Pexels licence), the same file as the landing page. */}
    <PublicPage
      closing={{ title: 'Try it in your next lecture.', text: 'One course is free, with no end date and no limit on students.', actions: <StartFreeButton /> }}
      name="For lecturers"
      title="Start teaching while the register fills itself."
      actions={<><Link to="/register" className={ink}>Start free as a lecturer</Link><Link to="/how-it-works" className={quiet}>See how it works</Link></>}
      intro="Put a code on the board. Students check in from their seats, and you finish with a list of who is present, who is missing and who to ask about."
      visual={<Photo src="/images/landing/student-hall-1100.webp" width={1100} height={1650} position="object-[50%_45%]" alt="A student takes notes beside his laptop in a tiered lecture hall." />}
    >
      <Section
        title="What taking attendance costs you now"
        answer="You have two hours and 300 students. Calling every name at three seconds each takes 15 minutes. Passing a sheet round is quicker, but the names on it may belong to people who are still in the hostel. Either way, somebody has to add it all up before exams."
      />

      <Section title="What happens in your next lecture">
        <Steps items={STEPS} />
        <p className="mt-6 max-w-[720px] text-lg leading-relaxed text-textMuted">
          A good check-in more than 15 minutes after the start is recorded as late. See <Link className={inlineLink} to="/how-it-works">every possible result</Link>.
        </p>
      </Section>

      <Section
        title="When it is time for exams"
        answer="Presently adds up each student’s attendance through the semester and shows who is below 75%. With Lecturer Pro you can export the course as PDF, Excel or CSV for the department. Late and flagged check-ins do not count as present in the export, so settle the flagged list first. Each flag comes with a reason."
      />

      <Section
        title="Keep your own judgement"
        answer="The register is strong evidence, not proof. GPS can drift in a concrete hall, and Presently cannot see who is holding a phone. Flagged students are for you to ask about, not to punish automatically."
      />

      <Section wide id="pricing" title="What it costs a lecturer.">
        <DataTable
          caption="Presently plans for lecturers"
          head={['Plan', 'Price', 'Courses', 'Includes']}
          rows={LECTURER_PLANS.map(({ name, price, courses, includes }) => [name, price, courses, includes])}
        />
        <p className="mt-6 text-lg leading-relaxed text-textMuted">Students are never charged. Several lecturers in one department? See <Link className={inlineLink} to="/for-departments">department prices</Link>.</p>
      </Section>

      <FaqSection items={FAQ} />


      <RelatedLinks
        links={[
          ['/blog/attendance-for-300-student-classes', 'Attendance for 300-student classes', 'How to stop roll call from eating your lecture'],
          ['/alternatives/paper-register', 'Presently or the paper register', 'What changes, and when paper is still better'],
          ['/for-class-reps', 'Share this with your class rep', 'What a rep can do, and what they cannot'],
        ]}
      />
    </PublicPage>
  </>
);
