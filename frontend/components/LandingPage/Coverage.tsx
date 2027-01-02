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
    text: 'A weak signal, a strange jump in location or one phone used for two students is flagged with the reason. You mark the student present or absent. Faked locations are refused.',
    ui: (
      <div className={`${panel} divide-y divide-[#EFEADD] !py-2`}>
        <Row name="Amaka Obi" meta="10:02 AM" tag="Present" />
        <Row name="Tunde Bello" meta="Same phone as Amaka" tag="Flagged" tone="warn" />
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
    id: 'offline',
    label: 'No signal',
    title: 'The network drops. The check-in stays.',
    text: 'A student with Presently already open can scan without signal. The phone saves the check-in and sends it later, up to 24 hours after class, for you to approve.',
    ui: (
      <div className={`${panel} divide-y divide-[#EFEADD] !py-2`}>
        <Row name="Zainab Musa" meta="Saved 10:05, sent 12:40" tag="To approve" tone="warn" />
        <Row name="Ife Adeyemi" meta="Saved 10:06, sent 12:41" tag="Approved" />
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
    text: 'Download the attendance for a course whenever the department asks for it. Part of Lecturer Pro and department plans.',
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
    <section id="features" className={`${wrap} scroll-mt-24 pt-20 md:pt-40`}>
      <h2 className={`${h2} max-w-[820px]`}>For the lecture that does not go to plan.</h2>
      <Tabs.Root defaultValue={TABS[0].id} className="mt-7 md:mt-14">
        <Tabs.List aria-label="What Presently covers" className="flex flex-wrap gap-2 pb-4">
          {TABS.map((t) => (
            <Tabs.Trigger key={t.id} value={t.id} className="h-12 shrink-0 rounded-full bg-[#EFEADD] px-4 sm:px-5 text-[15px] font-semibold text-[#4A4637] transition-colors hover:bg-[#E5DECC] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#8A6A00] data-[state=active]:bg-[#1B1811] data-[state=active]:text-[#FBF9F4]">
              {t.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <div className="grid gap-4 lg:grid-cols-[1.55fr_1fr]">
          <div className="rounded-[2rem] bg-[#EFEADD]">
            {TABS.map((t) => (
              <Tabs.Content key={t.id} value={t.id} className="grid items-center gap-6 rounded-[2rem] p-5 sm:p-7 data-[state=inactive]:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8A6A00] md:min-h-[520px] md:grid-cols-2 md:p-10">
                <div className="md:self-end">
                  <h3 className={`${display} text-[clamp(1.75rem,8vw,2.125rem)] leading-[1.05] md:text-[42px]`}>{t.title}</h3>
                  <p className="mt-4 text-lg leading-relaxed text-[#4A4637]">{t.text}</p>
                </div>
                <div>{t.ui}</div>
              </Tabs.Content>
            ))}
          </div>
          <div ref={ref} className="relative h-[240px] overflow-hidden sm:h-[340px] rounded-[2rem] lg:h-auto">
            <motion.img
              style={{ scale: reduce ? 1 : scale }}
              src="/images/landing/student-hall-1100.webp"
              width={1100}
              height={1650}
              loading="lazy"
              alt="A student takes notes beside his laptop in a tiered lecture hall."
              className="absolute inset-0 h-full w-full object-cover object-[50%_48%]"
            />
          </div>
        </div>
      </Tabs.Root>
    </section>
  );
}
