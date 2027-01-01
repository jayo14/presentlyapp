import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { DEMO, display, gold } from './ui';

const link = 'flex min-h-11 items-center text-[#D9D2BD] transition-colors hover:text-white';
const credit = 'inline !min-h-0 !min-w-0 underline underline-offset-2 hover:text-white';
const COMMONS = 'https://commons.wikimedia.org/wiki/File:';
const BY_SA = 'https://creativecommons.org/licenses/by-sa/4.0/';

export function Closing() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], ['-6%', '6%']);

  return (
    <footer className="mx-3 mb-3 overflow-hidden rounded-[2rem] bg-[#1B1811] text-[#FBF9F4] md:mx-5 md:mb-5">
      <div className="grid gap-10 p-5 md:p-8 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col justify-center px-1 pt-8 lg:py-16 lg:pl-8">
          <h2 className={`${display} text-[48px] leading-[0.98] md:text-[76px]`}>Try it in your next lecture.</h2>
          <p className="mt-5 max-w-[440px] text-lg leading-relaxed text-[#D9D2BD]">One course is free. If it works for your class, bring the department along.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to="/register" className={`${gold} focus-visible:outline-white`}>Start free as a lecturer</Link>
            <a href={DEMO} className="inline-flex h-14 items-center justify-center whitespace-nowrap rounded-full bg-[#363223] px-7 font-semibold transition-colors hover:bg-[#4A4637]">Request a campus demo</a>
          </div>
        </div>
        <figure>
          <div ref={ref} className="h-[300px] overflow-hidden rounded-[1.5rem] md:h-[520px]">
            <motion.img
              style={{ y: reduce ? 0 : y, scale: 1.14 }}
              src="/images/landing/lasustech-gate-1600.webp"
              srcSet="/images/landing/lasustech-gate-900.webp 900w, /images/landing/lasustech-gate-1600.webp 1600w"
              sizes="(max-width: 1023px) 130vw, 925px"
              width={1600}
              height={900}
              loading="lazy"
              alt="Students walking through the main gate of Lagos State University of Science and Technology."
              className="h-full w-full object-cover object-[46%_50%]"
            />
          </div>
          <figcaption className="mt-3 text-sm text-[#D9D2BD]">Presently was first built and tried out at LASUSTECH, Lagos.</figcaption>
        </figure>
      </div>

      <div className="grid grid-cols-2 gap-x-8 gap-y-6 px-6 pt-10 md:flex md:gap-20 md:px-16">
        <nav aria-label="Product">
          <Link to="/features" className={link}>Attendance features</Link>
          <Link to="/how-it-works" className={link}>How GPS attendance works</Link>
          <Link to="/pricing" className={link}>Plans and prices</Link>
        </nav>
        <nav aria-label="Resources">
          <Link to="/documentation" className={link}>Documentation</Link>
          <Link to="/blog" className={link}>Blog</Link>
          <Link to="/volunteers" className={link}>Volunteers</Link>
        </nav>
        <nav aria-label="Company">
          <Link to="/about" className={link}>About</Link>
          <a href="mailto:support@getpresently.com.ng" className={link}>Contact</a>
          <Link to="/privacy" className={link}>Privacy</Link>
          <Link to="/terms" className={link}>Terms</Link>
        </nav>
      </div>

      <p aria-hidden="true" className="mt-10 select-none text-center font-['Bricolage_Grotesque'] text-[22.5vw] font-extrabold leading-[0.95] tracking-[-0.055em] text-[#F9C406]">Presently</p>

      <div className="flex flex-col gap-2 px-6 pb-6 pt-4 text-xs leading-relaxed text-[#B5AE9B] md:flex-row md:justify-between md:px-16">
        <p>© {new Date().getFullYear()} Presently, Lagos, Nigeria</p>
        <p className="md:max-w-[640px] md:text-right">
          Photos, cropped: <a className={credit} href={`${COMMONS}A_classroom_with_students_at_the_College_of_Medicine,_FUASK.jpg`}>Kambai Akau</a> and{' '}
          <a className={credit} href={`${COMMONS}Lagos_State_University_of_Science_and_Technology_(Lasutech).jpg`}>Ei’eke</a>,{' '}
          <a className={credit} href={BY_SA}>CC BY-SA 4.0</a>; <a className={credit} href={`${COMMONS}Yoruba_wikimedians_user_group_training_of_lecturers_and_students_at_Lasu_3.jpg`}>Macdanpets</a>, CC0.
        </p>
      </div>
    </footer>
  );
}
