import React from 'react';
import { Link } from 'react-router-dom';
import { ink, quiet } from './LandingPage/ui';
import { Photo, RelatedLinks, Steps } from './marketing/blocks';
import { DataTable, PublicPage, Section } from './PublicPage';
import { SEO } from './SEO';

const STEPS: Array<[string, string]> = [
  ['The lecturer opens a session', 'Choose the course, the venue and how long check-in stays open. Location checking is on by default, using the boundary saved for that hall. If the hall is missing, stand in it and add it.'],
  ['The class gets a code', 'Show the QR code, read out the 8-character code or share the link. Students can also get a notification when the session opens.'],
  ['Each student checks in', 'The student signs in on their phone and allows location access. Presently takes several readings and sends them to the server.'],
  ['The server decides', 'It confirms that the session is open and the student is registered for the course, then scores the location, device and network signals.'],
  ['The register fills up', 'The lecturer sees who is present and who was flagged, marks anyone with a phone problem by hand, and exports the record.'],
];

export const HowItWorksPage: React.FC = () => (
  <>
    <SEO
      title="How GPS Attendance Works for Lectures"
      description="See how GPS lecture attendance works, from opening a session to the finished register, and what happens when GPS is weak or a phone is dead."
      canonicalPath="/how-it-works"
    />
    {/* Photo from Pexels (Pexels licence), the same file as the landing page. */}
    <PublicPage
      name="How it works"
      title="From your phone to a finished register."
      visual={<Photo src="/images/landing/student-phone-1800.webp" srcSet="/images/landing/student-phone-1100.webp 1100w, /images/landing/student-phone-1800.webp 1800w" width={1800} height={1200} position="object-[50%_22%]" alt="A smiling student checks his phone on a university staircase while two classmates talk behind him." />}
      actions={<><Link to="/register" className={ink}>Start free as a lecturer</Link><Link to="/features" className={quiet}>See the features</Link></>}
      intro="GPS attendance for lectures: you open a session, students check in on their phones, and the server compares each location with the hall."
    >
      <Section title="What are the steps?">
        <Steps items={STEPS} />
      </Section>

      <Section
        wide
        title="What can happen to a check-in?"
        answer="Every check-in ends in one of four ways. The server makes the decision, not the phone."
      >
        <DataTable
          caption="Possible check-in results"
          head={['Result', 'When it happens', 'What to do']}
          rows={[
            ['Accepted', 'The location and other signals look right', 'Nothing. The student is on the register'],
            ['Late', 'The check-in is good but comes more than 15 minutes after the session opens', 'Nothing. It is recorded as late'],
            ['Flagged', 'Something is weak or unusual, such as poor accuracy', 'Ask the student, or check that they are in the hall'],
            ['Refused', 'The location is faked, or too many signals look wrong', 'Mark the student by hand if they are really there'],
          ]}
        />
      </Section>

      <Section
        title="Does GPS work inside a concrete hall?"
        answer="Usually, but thick walls can make it drift. Presently takes several readings instead of trusting one, and an administrator can widen the boundary of a difficult hall. If a student still cannot get through, a lecturer or class rep can mark them by hand."
      />

      <Section
        title="Is a student’s location tracked all day?"
        answer="No. Presently reads the location when a student tries to check in, and compares it with the lecture venue. It does not follow students between lectures."
      />

      <RelatedLinks
        links={[
          ['/features', 'See all attendance features', 'Flags, marking by hand, the 75% rule and exports'],
          ['/documentation', 'Read the setup guides', 'For lecturers, students and administrators'],
          ['/blog/gps-attendance-in-concrete-lecture-halls', 'GPS inside concrete halls', 'Why it drifts, and what to do about it'],
        ]}
      />
    </PublicPage>
  </>
);
