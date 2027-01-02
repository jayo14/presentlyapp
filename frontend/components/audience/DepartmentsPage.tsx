import React from 'react';
import { Link } from 'react-router-dom';
import { DEPARTMENT_PLANS } from '../../data/plans';
import { closingLink } from '../LandingPage/Closing';
import { ink, quiet } from '../LandingPage/ui';
import { DataTable, PublicPage, Section, inlineLink } from '../PublicPage';
import { SEO } from '../SEO';
import { CAMPUS_DEMO, DemoButton, FaqSection, RelatedLinks, SampleRegister, Steps, type FaqItem } from '../marketing/blocks';

const STEPS: Array<[string, string]> = [
  ['Set up the halls', 'An administrator adds each lecture venue and draws its boundary on the map.'],
  ['Give lecturers their seats', 'Each seat covers one lecturer, with no limit on their courses or students.'],
  ['Lecturers run their sessions', 'They open a session, put the code on the board and review flagged check-ins.'],
  ['Collect the records', 'Every course has the same kind of register, ready to export as PDF, Excel or CSV.'],
];

const FAQ: FaqItem[] = [
  { q: 'Who pays, the department or the students?', a: 'The department or school pays for lecturer seats. Students are never charged.' },
  { q: 'How do we pay for a department plan?', a: 'Email support@getpresently.com.ng for a demo and we will set the plan up with you. Department plans are not sold through the public checkout.' },
  { q: 'Is Presently a school portal?', a: 'No. It records lecture attendance. It does not handle fees, results or course registration for your university.' },
  { q: 'Who can see the records?', a: 'Students see their own attendance. Lecturers see the courses they teach. Authorised administrators see records for their institution.' },
  { q: 'Can we try it before paying?', a: 'Yes. Each lecturer can run one course free with unlimited students, so two or three colleagues can test it in your most difficult halls first.' },
];

export const DepartmentsPage: React.FC = () => (
  <>
    <SEO
      title="Attendance System for University Departments"
      description="One attendance record for every course in the department, from ₦200,000 a year for 10 lecturers. The school pays and students are never charged."
      canonicalPath="/for-departments"
      faq={FAQ}
      software
    />
    <PublicPage
      closing={{
        title: 'Test it in your hardest hall first.',
        text: 'Ask for a demo, or let one lecturer run a free course and report back to the department.',
        actions: (
          <>
            <DemoButton />
            <Link to="/register" className={closingLink}>Start free with one course</Link>
          </>
        ),
      }}
      name="For departments"
      title="One kind of register for every course."
      actions={<><a href={CAMPUS_DEMO} className={ink}>Request a campus demo</a><Link to="/register" className={quiet}>Try one course free</Link></>}
      intro="Each lecturer keeps attendance their own way, and the department has to make sense of it before exams. Presently gives every course the same location-checked record."
      visual={<SampleRegister />}
    >
      <Section
        title="The week before exams"
        answer="One lecturer sends a spreadsheet. Another sends photos of signed sheets. A third says the class rep has the book. Then a student disputes their percentage, and nobody can show which lectures they attended."
      />

      <Section title="How a department runs it">
        <Steps items={STEPS} />
      </Section>

      <Section
        title="When a student disputes a record"
        answer="Each phone check-in has a time, a result and the reasons it was flagged. Entries made by hand are stored as manual, so you can tell them apart. That gives you something to discuss, but it is strong evidence, not proof. Your department still decides who may sit an exam."
      />

      <Section wide id="pricing" title="Department prices.">
        <DataTable
          caption="Presently department plans"
          head={['Plan', 'Price', 'Lecturer seats']}
          rows={DEPARTMENT_PLANS.map(({ name, price, seats }) => [name, price, seats])}
        />
        <p className="mt-6 max-w-[720px] text-lg leading-relaxed text-textMuted">
          Every plan has unlimited courses and students. The school pays, never the students. Just one lecturer? <Link className={inlineLink} to="/for-lecturers">Start with the free plan</Link>.
        </p>
      </Section>

      <FaqSection items={FAQ} />


      <RelatedLinks
        links={[
          ['/blog/75-percent-attendance-rule-records', 'The 75% rule and records that hold up', 'What to keep so a dispute is easy to settle'],
          ['/compare/lecture-attendance-nigeria', 'Compare attendance tools', 'Other options for Nigerian universities, and who pays for each'],
          ['/privacy', 'Privacy policy', 'What Presently collects at check-in'],
        ]}
      />
    </PublicPage>
  </>
);
