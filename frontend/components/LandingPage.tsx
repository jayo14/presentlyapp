import React from 'react';
import { Helmet } from 'react-helmet-async';
import { SEO } from './SEO';
import { Closing } from './LandingPage/Closing';
import { Difference, Story } from './LandingPage/Difference';
import { Coverage } from './LandingPage/Coverage';
import { FAQS, Faq } from './LandingPage/Faq';
import { Hero } from './LandingPage/Hero';
import { HowItWorks } from './LandingPage/HowItWorks';
import { Nav } from './LandingPage/Nav';
import { Pricing } from './LandingPage/Pricing';
import { TimeCost } from './LandingPage/TimeCost';
import { Worry } from './LandingPage/Worry';

const LANDING_FAQ = FAQS.map(([q, a]) => ({ q, a }));

const LandingPage: React.FC = () => (
  <div className="min-h-screen overflow-x-clip bg-[#FBF9F4] pt-3 font-['DM_Sans'] text-[#1B1811] md:pt-5">
    <SEO
      canonicalPath="/"
      software
      faq={LANDING_FAQ}
    />
    <Helmet>
      <link rel="preload" as="image" href="/images/landing/student-phone-small.webp" media="(max-width: 767px)" />
      <link rel="preload" as="image" href="/images/landing/student-phone-1800.webp" imageSrcSet="/images/landing/student-phone-1100.webp 1100w, /images/landing/student-phone-1800.webp 1800w" imageSizes="100vw" media="(min-width: 768px)" />
    </Helmet>
    <Nav />
    <Hero />
    <Worry />
    <TimeCost />
    <HowItWorks />
    <Coverage />
    <Difference />
    <Pricing />
    <Faq />
    <Story />
    <Closing />
  </div>
);

export default LandingPage;
