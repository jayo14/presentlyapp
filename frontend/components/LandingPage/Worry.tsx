import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { display, wrap } from './ui';

const WORDS = 'When one student signs for five friends, the paper register still looks perfect.'.split(' ');

function Word({ text, index, progress, still }: { text: string; index: number; progress: MotionValue<number>; still: boolean }) {
  const opacity = useTransform(progress, [index / WORDS.length, (index + 1) / WORDS.length], [0.28, 1]);
  return <motion.span style={{ opacity: still ? 1 : opacity }}>{text} </motion.span>;
}

export function Worry() {
  const ref = useRef<HTMLParagraphElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.5'] });

  return (
    <>
      <section aria-labelledby="schools" className={`${wrap} pt-14 text-center md:pt-20`}>
        <h2 id="schools" className="text-lg text-[#4A4637]">Used in classes at</h2>
        <div className="mt-5 flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-6 sm:text-left">
          <img src="/images/landing/lasustech.webp" width={320} height={353} loading="lazy" alt="LASUSTECH crest" className="h-24 w-auto md:h-28" />
          <div>
            <p className={`${display} text-[26px] leading-[1.08] md:text-[34px]`}>Lagos State University of<br className="hidden sm:block" /> Science and Technology</p>
            <p className="mt-2 text-[15px] text-[#6B6657]">Presently is independent and not an official university product.</p>
          </div>
        </div>
      </section>
      <section className={`${wrap} py-20 md:py-48`}>
        <p ref={ref} className={`${display} mx-auto max-w-[1080px] text-[clamp(2.125rem,10.5vw,3.5rem)] leading-[1.05] md:text-[84px]`}>
          {WORDS.map((w, i) => <Word key={i} text={w} index={i} progress={scrollYProgress} still={!!reduce} />)}
        </p>
      </section>
    </>
  );
}
