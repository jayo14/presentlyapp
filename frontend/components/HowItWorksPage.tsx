import React from 'react';
import { Link } from 'react-router-dom';
import { DataTable, PublicPage, Section, mainAction, textLink } from './PublicPage';
import { SEO } from './SEO';

const STEPS = [
  ['The lecturer opens a session', 'Choose the course, the venue and how long check-in stays open. Location checking is on by default, and you can change the allowed distance for a large hall.'],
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
    <PublicPage
      name="How it works"
      title="How does GPS attendance work in a lecture?"
      intro="The lecturer opens a session for a course and venue. Students scan a QR code, type a code or open a link, and their phones share their location for that check-in. Presently’s server compares it with the venue and adds the student to the register, flags the check-in or refuses it."
    >
      <Section title="What are the steps?">
        <ol className="mt-6 space-y-4">
          {STEPS.map(([title, text], i) => (
            <li key={title} className="flex gap-5 rounded-2xl border border-outline bg-surface p-6">
              <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sungold font-bold text-presently-black">{i + 1}</span>
              <div>
                <h3 className="font-headline text-lg font-semibold">{title}</h3>
                <p className="mt-1 leading-relaxed text-textMuted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section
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
        answer="Usually, but thick walls can make it drift. Presently takes several readings instead of trusting one, and you can allow a wider distance for a difficult hall. If a student still cannot get through, a lecturer or class rep can mark them by hand."
      />

      <Section
        title="Is a student’s location tracked all day?"
        answer="No. Presently reads the location when a student tries to check in, and compares it with the lecture venue. It does not follow students between lectures."
      />

      <div className="mt-16 flex flex-wrap items-center gap-6">
        <Link to="/register" className={mainAction}>Try it with one course</Link>
        <Link to="/features" className={textLink}>See all attendance features</Link>
        <Link to="/documentation" className={textLink}>Read the setup guides</Link>
      </div>
    </PublicPage>
  </>
);
