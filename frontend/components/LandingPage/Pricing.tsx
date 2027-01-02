import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Check } from 'lucide-react';
import { Action, DEMO, display, gold, h2, quiet, wrap } from './ui';

const PLANS = [
  { name: 'Free', price: '₦0', period: 'to start, no end date', items: ['1 course', 'Unlimited students and sessions', 'Registers and the 75% list'], cta: 'Start free', to: '/register' },
  { name: 'Lecturer Pro', price: '₦3,000', period: 'a month', dark: true, items: ['Unlimited courses', 'Course analytics', 'PDF, Excel and CSV export'], cta: 'See Lecturer Pro', to: '/pricing' },
  { name: 'Campus', price: '₦200,000', period: 'a year, for a department of 10 lecturers', items: ['₦450,000 for 25 lecturers', '₦800,000 for 50 lecturers', 'Unlimited courses and students'], cta: 'Request a demo', href: DEMO },
];

export function Pricing() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [sideBySide, setSideBySide] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px)');
    const update = () => setSideBySide(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'start 0.35'] });
  const near = useTransform(scrollYProgress, [0, 1], [40, 0]);
  const far = useTransform(scrollYProgress, [0, 1], [90, 0]);

  return (
    <section id="pricing" className={`${wrap} scroll-mt-24 pt-20 md:pt-40`}>
      <h2 className={h2}>Start with one course.</h2>
      <div ref={ref} className="mt-7 grid gap-4 md:mt-14 md:grid-cols-2 lg:grid-cols-3">
        {PLANS.map((p, i) => (
          <motion.div
            key={p.name}
            style={{ y: reduce || !sideBySide ? 0 : i === 1 ? near : far }}
            className={`flex flex-col rounded-[2rem] p-6 sm:p-8 md:last:col-span-2 lg:min-h-[480px] lg:p-9 lg:last:col-span-1 ${p.dark ? 'bg-[#1B1811] text-[#FBF9F4]' : 'bg-white'}`}
          >
            <h3 className="text-xl font-semibold">{p.name}</h3>
            <p className={`${display} mt-4 text-[clamp(2.75rem,14vw,3.5rem)] leading-none lg:mt-6`}>{p.price}</p>
            <p className={`mt-2 ${p.dark ? 'text-[#D9D2BD]' : 'text-[#6B6657]'}`}>{p.period}</p>
            <ul className="mb-7 mt-6 space-y-3 lg:mb-10 lg:mt-8 lg:space-y-3.5">
              {p.items.map((item) => (
                <li key={item} className="flex gap-3 text-[17px]"><Check size={20} className={`mt-0.5 shrink-0 ${p.dark ? 'text-[#F9C406]' : 'text-[#8A6A00]'}`} />{item}</li>
              ))}
            </ul>
            <Action to={p.to} href={p.href} className={`${p.dark ? gold : quiet} mt-auto`}>{p.cta}</Action>
          </motion.div>
        ))}
      </div>
      <p className="mt-6 text-center text-lg text-[#4A4637]">Students are never charged, on any plan.</p>
    </section>
  );
}
