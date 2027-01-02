import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { DEMO, display, gold } from './ui';

const link = 'flex min-h-11 items-center text-[#D9D2BD] transition-colors hover:text-white';
const credit = 'inline !min-h-0 !min-w-0 underline underline-offset-2 hover:text-white';

export interface ClosingCopy {
  title: string;
  text: string;
  actions?: React.ReactNode;
}

const HOME_COPY: ClosingCopy = {
  title: 'Try it in your next lecture.',
  text: 'One course is free. If it works for your class, bring the department along. Presently was first built and tried out at LASUSTECH, Lagos.',
};

export const closingLink = 'inline-flex h-14 items-center justify-center rounded-full bg-[#363223] px-7 text-center font-semibold transition-colors hover:bg-[#4A4637]';

export function Closing({ copy = HOME_COPY }: { copy?: ClosingCopy | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], ['-6%', '6%']);

  return (
    <footer className="mx-3 mb-3 overflow-hidden rounded-[2rem] bg-[#1B1811] text-[#FBF9F4] md:mx-5 md:mb-5">
      {copy && <div className="grid gap-10 p-5 md:p-8 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col justify-center px-1 pt-8 lg:py-16 lg:pl-8">
          <h2 className={`${display} text-[48px] leading-[0.98] md:text-[76px]`}>{copy.title}</h2>
          <p className="mt-5 max-w-[440px] text-lg leading-relaxed text-[#D9D2BD]">{copy.text}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            {copy.actions ?? (
              <>
                <Link to="/register" className={`${gold} focus-visible:outline-white`}>Start free as a lecturer</Link>
                <a href={DEMO} className={closingLink}>Request a campus demo</a>
              </>
            )}
          </div>
        </div>
        <div>
          <div ref={ref} className="h-[300px] overflow-hidden rounded-[1.5rem] md:h-[520px]">
            <motion.img
              style={{ y: reduce ? 0 : y, scale: 1.14 }}
              src="/images/landing/students-outside-1800.webp"
              srcSet="/images/landing/students-outside-900.webp 900w, /images/landing/students-outside-1800.webp 1800w"
              sizes="(max-width: 1023px) 130vw, 925px"
              width={1800}
              height={1200}
              loading="lazy"
              alt="Three students laughing together as they leave a campus building."
              className="h-full w-full object-cover object-[44%_50%]"
            />
          </div>
        </div>
      </div>}

      <div className="grid grid-cols-2 gap-x-8 gap-y-6 px-6 pt-10 md:flex md:gap-20 md:px-16">
        <nav aria-label="Product">
          <Link to="/features" className={link}>Attendance features</Link>
          <Link to="/how-it-works" className={link}>How GPS attendance works</Link>
          <Link to="/pricing" className={link}>Plans and prices</Link>
        </nav>
        <nav aria-label="Who it is for">
          <Link to="/for-lecturers" className={link}>For lecturers</Link>
          <Link to="/for-departments" className={link}>For departments</Link>
          <Link to="/for-class-reps" className={link}>For class reps</Link>
          <Link to="/compare/lecture-attendance-nigeria" className={link}>Compare tools</Link>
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
          Photos from Pexels, including work by <a className={credit} href="https://www.pexels.com/@yankrukov/">Yan Krukov</a>.
        </p>
      </div>
    </footer>
  );
}
