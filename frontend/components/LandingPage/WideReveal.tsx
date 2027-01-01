import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';

export function WideReveal({ children, overlay, className = '' }: { children: React.ReactNode; overlay?: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.6', 'start 0.05'] });
  const inset = useTransform(scrollYProgress, [0, 1], [7, 0]);
  const clipPath = useTransform(inset, (v) => `inset(0 ${v}% round 2rem)`);

  return (
    <div ref={ref} className={`relative mx-3 md:mx-5 ${className}`}>
      <motion.div style={{ clipPath: reduce ? 'inset(0 0% round 2rem)' : clipPath }}>{children}</motion.div>
      {overlay}
    </div>
  );
}
