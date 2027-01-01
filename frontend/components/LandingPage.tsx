import React from 'react';
import { SEO } from './SEO';
import { Closing } from './LandingPage/Closing';
import { Coverage } from './LandingPage/Coverage';
import { Faq } from './LandingPage/Faq';
import { Hero } from './LandingPage/Hero';
import { HowItWorks } from './LandingPage/HowItWorks';
import { Nav } from './LandingPage/Nav';
import { Pricing } from './LandingPage/Pricing';
import { Worry } from './LandingPage/Worry';

const LandingPage: React.FC = () => (
  <div className="min-h-screen overflow-x-clip bg-[#FBF9F4] pt-3 font-['DM_Sans'] text-[#1B1811] md:pt-5">
    <SEO
      title="Presently | GPS-Verified Attendance for Nigerian Universities"
      description="Location-aware lecture attendance management built for Nigerian universities. Reduce proxy signing and streamline exam clearance without expensive hardware."
      keywords="university attendance management system, lecture attendance software, student attendance tracking Nigeria, location verified attendance, anti proxy attendance"
      canonicalPath="/"
    />
    <Nav />
    <Hero />
    <Worry />
    <HowItWorks />
    <Coverage />
    <Pricing />
    <Faq />
    <Closing />
  </div>
);

export default LandingPage;
