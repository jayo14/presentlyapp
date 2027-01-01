import React, { useRef } from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { FileSpreadsheet, FileText, Table } from 'lucide-react';
import { Row, display, h2, wrap } from './ui';

const panel = 'rounded-[1.5rem] bg-white p-5 md:p-6';

const TABS = [
  {
    id: 'doubtful',
    label: 'Doubtful check-ins',
    title: 'The odd ones get flagged.',
    text: 'A weak signal, a strange jump in location or a faked GPS lowers the score. The worst are refused and the rest are marked for you to ask about.',
    ui: (
      <div className={`${panel} divide-y divide-[#EFEADD] !py-2`}>
        <Row name="Amaka Obi" meta="10:02 AM" tag="Present" />
        <Row name="Tunde Bello" meta="10:04 AM" tag="Flagged" tone="warn" />
        <Row name="Zainab Musa" meta="10:05 AM" tag="Present" />
      </div>
    ),
  },
  {
    id: 'manual',
    label: 'Dead phones',
    title: 'Dead phone? Mark them by hand.',
    text: 'All you need is a name and matric number. Class reps can do it too while the session is open, but never for themselves.',
    ui: (
      <div className={panel}>
        <p className="text-xs text-[#6B6657]">Full name</p>
        <p className="mt-1.5 rounded-xl bg-[#F5F2EB] px-4 py-3 text-sm font-semibold">Ife Adeyemi</p>
        <p className="mt-4 text-xs text-[#6B6657]">Matric number</p>
        <p className="mt-1.5 rounded-xl bg-[#F5F2EB] px-4 py-3 text-sm font-semibold">CSC/2023/041</p>
        <span className="mt-5 flex h-11 items-center justify-center rounded-full bg-[#F9C406] text-sm font-semibold">Mark present</span>
      </div>
    ),
  },
  {
    id: 'clearance',
    label: 'The 75% rule',
    title: 'See who is below 75%.',
    text: 'Presently adds up each student’s attendance as the semester goes on, so you can spot who may miss the exam cut-off while there is still time.',
    ui: (
      <div className={`${panel} divide-y divide-[#EFEADD] !py-2`}>
        <Row name="Amaka Obi" meta="92% attendance" tag="Above 75%" />
        <Row name="Zainab Musa" meta="81% attendance" tag="Above 75%" />
        <Row name="Tunde Bello" meta="58% attendance" tag="Below 75%" tone="warn" />
      </div>
    ),
  },
  {
    id: 'exports',
    label: 'Exports',
    title: 'Hand the department a file.',
    text: 'Download the attendance for a course whenever the department asks for it.',
    ui: (
      <div className="grid grid-cols-3 gap-3">
        {([[FileText, 'PDF'], [FileSpreadsheet, 'Excel'], [Table, 'CSV']] as const).map(([Icon, k]) => (
          <div key={k} className={`${panel} flex flex-col items-center gap-3 !px-2 !py-8`}><Icon size={30} strokeWidth={1.6} /><span className="font-semibold">{k}</span></div>
        ))}
      </div>
    ),
  },
];

export function Coverage() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const scale = useTransform(scrollYProgress, [0, 1], [1.14, 1]);

  return (
    <section id="features" className={`${wrap} scroll-mt-24 pt-28 md:pt-40`}>
      <h2 className={`${h2} max-w-[820px]`}>For the lecture that does not go to plan.</h2>
      <Tabs.Root defaultValue={TABS[0].id} className="mt-10 md:mt-14">
        <Tabs.List aria-label="What Presently covers" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-4 [scrollbar-width:none] md:mx-0 md:px-0">
          {TABS.map((t) => (
            <Tabs.Trigger key={t.id} value={t.id} className="h-12 shrink-0 rounded-full bg-[#EFEADD] px-5 text-[15px] font-semibold text-[#4A4637] transition-colors hover:bg-[#E5DECC] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#8A6A00] data-[state=active]:bg-[#1B1811] data-[state=active]:text-[#FBF9F4]">
              {t.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
          <div className="rounded-[2rem] bg-[#EFEADD]">
            {TABS.map((t) => (
              <Tabs.Content key={t.id} value={t.id} className="grid items-center gap-8 rounded-[2rem] p-6 data-[state=inactive]:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8A6A00] md:min-h-[520px] md:grid-cols-2 md:p-10">
                <div className="md:self-end">
                  <h3 className={`${display} text-[34px] leading-[1.03] md:text-[42px]`}>{t.title}</h3>
                  <p className="mt-4 text-lg leading-relaxed text-[#4A4637]">{t.text}</p>
                </div>
                <div>{t.ui}</div>
              </Tabs.Content>
            ))}
          </div>
          <div ref={ref} className="relative h-[340px] overflow-hidden rounded-[2rem] lg:h-auto">
            <motion.img
              style={{ scale: reduce ? 1 : scale }}
              src="/images/landing/lecturer-laptop-1200.webp"
              srcSet="/images/landing/lecturer-laptop-700.webp 700w, /images/landing/lecturer-laptop-1200.webp 1200w"
              sizes="(max-width: 1023px) 100vw, 900px"
              width={1200}
              height={787}
              loading="lazy"
              alt="A man typing on a laptop at the front desk of a full room at Lagos State University."
              className="absolute inset-0 h-full w-full object-cover object-[30%_50%]"
            />
          </div>
        </div>
      </Tabs.Root>
    </section>
  );
}
