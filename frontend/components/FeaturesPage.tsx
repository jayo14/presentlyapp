import React from 'react';
import { Link } from 'react-router-dom';
import { DataTable, PublicPage, Section, mainAction, textLink } from './PublicPage';
import { SEO } from './SEO';

export const FeaturesPage: React.FC = () => (
  <>
    <SEO
      title="University Attendance Software Features"
      description="GPS check-in, QR codes, manual marking, 75% attendance tracking and PDF, Excel or CSV export. See what Presently does for lecturers in Nigeria."
      canonicalPath="/features"
      software
    />
    <PublicPage
      name="Features"
      title="Attendance software features for Nigerian universities"
      intro="Presently records lecture attendance from students’ own phones. It compares each phone’s location with the lecture venue, flags check-ins that look doubtful, and keeps a register you can export. No fingerprint scanner or other classroom hardware is needed."
    >
      <Section title="At a glance">
        <DataTable
          caption="Presently features and who uses them"
          head={['Feature', 'What it does', 'Who uses it']}
          rows={[
            ['GPS check-in', 'Takes several location readings and compares them with the venue boundary', 'Students'],
            ['QR code, code or link', 'Three ways to join the same session', 'Lecturers and students'],
            ['Flagged check-ins', 'Gives a reason for each unusual check-in, for you to accept or reject', 'Lecturers'],
            ['Manual marking', 'Records a student by name and matric number', 'Lecturers and class reps'],
            ['75% attendance tracking', 'Shows which students are below the usual exam minimum', 'Lecturers and students'],
            ['Exports', 'Downloads course attendance as PDF, Excel or CSV', 'Lecturers and administrators'],
          ]}
        />
      </Section>

      <Section
        id="proxy-attendance"
        title="How does Presently reduce proxy attendance?"
        answer="A student has to check in from their own account, be registered for the course, and be near the venue while the session is open. Presently then looks at the whole check-in, not only the distance. A faked location is refused, and a weak or unusual check-in can be flagged for the lecturer."
      >
        <ul className="mt-6 max-w-3xl list-disc space-y-2 pl-5 text-textMuted">
          <li>Location accuracy and distance from the venue</li>
          <li>Sudden jumps between location readings</li>
          <li>Signs of a fake GPS app or an emulator</li>
          <li>Whether the student has used that device before</li>
          <li>One phone used to check in two students</li>
          <li>Network changes since the last successful check-in</li>
        </ul>
        <p className="mt-6 max-w-3xl leading-relaxed text-textMuted">
          This makes cheating harder, not impossible. Some signals come from the student’s phone, and a modified phone can lie. Treat the register as strong evidence, not proof.
        </p>
      </Section>

      <Section
        id="exam-clearance"
        title="How is the 75% attendance rule worked out?"
        answer="For exam clearance, Presently divides the sessions a student was marked present for by all the sessions held for that course, then compares the result with 75%. Lecturers can filter their attendance report for students below 75%, and students can see their own standing. Your department still makes the final decision."
      />

      <Section
        id="manual-attendance"
        title="What if a student’s phone is dead?"
        answer="A lecturer can mark any student by name and matric number. A class rep can also mark registered students present or late while the session is open, but cannot mark themselves. Manual entries are stored as manual, so they can be told apart from phone check-ins."
      />

      <Section
        id="exports"
        title="Which report formats can I download?"
        answer="Course attendance downloads as PDF, Excel or CSV, and you can limit it to a date range. Only people who manage the course can export it."
      />

      <div className="mt-16 flex flex-wrap items-center gap-6">
        <Link to="/register" className={mainAction}>Start free with one course</Link>
        <Link to="/how-it-works" className={textLink}>See how a check-in works</Link>
        <Link to="/pricing" className={textLink}>Compare plans and prices</Link>
        <Link to="/compare/lecture-attendance-nigeria" className={textLink}>Compare attendance tools</Link>
      </div>
    </PublicPage>
  </>
);
