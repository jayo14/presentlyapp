import React from 'react';
import { Helmet } from 'react-helmet-async';
import { SEO } from './SEO';
import { Closing } from './LandingPage/Closing';
import { Coverage } from './LandingPage/Coverage';
import { FAQS, Faq } from './LandingPage/Faq';
import { Hero } from './LandingPage/Hero';
import { HowItWorks } from './LandingPage/HowItWorks';
import { Nav } from './LandingPage/Nav';
import { Pricing } from './LandingPage/Pricing';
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
      <link rel="preload" as="image" href="/images/landing/lecture-room-phone.webp" media="(max-width: 767px)" />
      <link rel="preload" as="image" href="/images/landing/lecture-room-1920.webp" imageSrcSet="/images/landing/lecture-room-960.webp 960w, /images/landing/lecture-room-1920.webp 1920w" imageSizes="100vw" media="(min-width: 768px)" />
    </Helmet>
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
