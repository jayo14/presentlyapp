import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { display, wrap } from './ui';

const TOOLS = ['Any phone browser', 'QR code', '8-character code', 'Shared link', 'PDF', 'Excel', 'CSV'];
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
      <div className={`${wrap} pt-16 md:pt-20`}>
        <h2 className="text-center text-base text-[#6B6657]">Works with what the hall already has</h2>
        <ul className="mt-5 flex flex-wrap justify-center gap-x-8 gap-y-3 text-lg font-semibold md:justify-between md:text-xl">
          {TOOLS.map((t) => <li key={t}>{t}</li>)}
        </ul>
      </div>
      <section className={`${wrap} py-28 md:py-48`}>
        <p ref={ref} className={`${display} mx-auto max-w-[1080px] text-[44px] leading-[1.04] md:text-[84px]`}>
          {WORDS.map((w, i) => <Word key={i} text={w} index={i} progress={scrollYProgress} still={!!reduce} />)}
        </p>
      </section>
    </>
  );
}
