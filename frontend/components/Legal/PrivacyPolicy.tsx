import React from 'react';
import { PublicPage, Section } from '../PublicPage';
import { SEO } from '../SEO';

const SECTIONS = [
  ['Information We Collect', 'We collect information you provide directly to us, such as your name, email address, matriculation number, and institutional affiliation.'],
  ['Location Data', 'To verify attendance, we collect precise GPS location data from your device at the time of check-in. This data is only collected when you explicitly attempt to mark attendance and is compared against the authorized venue coordinates. We also store a random ID in your browser and send it with each check-in, so a lecturer can see when one phone is used for more than one student. If you check in without a connection, your browser keeps the check-in until it can be sent.'],
  ['How We Use Your Information', 'We use the information to manage your attendance records, generate reports for lecturers and administrators, and improve our services. We do not sell your personal information to third parties.'],
  ['Data Security', 'We implement a variety of security measures to maintain the safety of your personal information. Your data is stored on secure servers and transmitted using encrypted connections.'],
  ['Your Rights', 'You have the right to access, correct, or delete your personal data. Please contact us or your institutional administrator to exercise these rights.'],
] as const;

const PrivacyPolicy: React.FC = () => (
  <>
    <SEO
      title="Privacy Policy"
      description="What Presently collects when you sign up and check in, how location is used for attendance, and how to access, correct or delete your data."
      canonicalPath="/privacy"
    />
    <PublicPage name="Privacy policy" title="Privacy policy." intro="Last updated May 2024." closing={null}>
      {SECTIONS.map(([title, text]) => <Section key={title} title={title} answer={text} />)}
    </PublicPage>
  </>
);

export default PrivacyPolicy;
