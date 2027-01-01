import React from 'react';
import { PublicPage, Section } from '../PublicPage';
import { SEO } from '../SEO';

const SECTIONS = [
  ['Acceptance of Terms', 'By accessing and using Presently, you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our services.'],
  ['Description of Service', 'Presently is an automated attendance management system designed for educational institutions. It uses GPS geofencing and QR code technology to verify student presence in classes.'],
  ['User Accounts', 'You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. You must provide accurate and complete information when creating an account.'],
  ['User Conduct', 'Users agree not to attempt to circumvent the attendance verification system through the use of location spoofing, account sharing, or any other fraudulent means. Such actions may result in immediate account termination and academic disciplinary action by your institution.'],
  ['Privacy', 'Your use of Presently is also governed by our Privacy Policy. Please review it to understand our practices regarding your personal information and location data.'],
] as const;

const TermsOfService: React.FC = () => (
  <>
    <SEO
      title="Terms of Service"
      description="The rules for using Presently, including account responsibility, honest check-ins and what can happen if someone fakes their location."
      canonicalPath="/terms"
    />
    <PublicPage name="Terms of service" title="Terms of service." intro="Last updated May 2024." closing={null}>
      {SECTIONS.map(([title, text]) => <Section key={title} title={title} answer={text} />)}
    </PublicPage>
  </>
);

export default TermsOfService;
