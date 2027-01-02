import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, MapPin } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Row, display, h2, wrap } from './ui';

const arrow = 'flex h-14 w-14 items-center justify-center rounded-full bg-[#1B1811] text-[#FBF9F4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B1811]';
const field = 'mt-1.5 rounded-xl bg-white px-3.5 py-3 text-sm font-semibold';

function StartScreen() {
  return (
    <>
      <p className={`${display} text-2xl`}>Take attendance</p>
      {[['Course', 'CSC 301, Operating Systems'], ['Hall', 'LT-02']].map(([k, v]) => (
        <div key={k} className="mt-4"><p className="text-xs text-[#6B6657]">{k}</p><p className={field}>{v}</p></div>
      ))}
      <p className="mt-4 text-xs text-[#6B6657]">Open for</p>
      <div className="mt-1.5 flex gap-1.5">
        {['30 min', '1 hour', '2 hours'].map((d) => (
          <span key={d} className={`flex-1 rounded-full py-2 text-center text-xs font-semibold ${d === '1 hour' ? 'bg-[#1B1811] text-white' : 'bg-white'}`}>{d}</span>
        ))}
      </div>
      <span className="mt-auto flex h-12 items-center justify-center rounded-full bg-[#F9C406] text-sm font-semibold">Open attendance</span>
    </>
  );
}

function CodeScreen() {
  return (
    <>
      <p className={`${display} text-2xl`}>CSC 301</p>
      <p className="text-xs text-[#6B6657]">LT-02, 58 minutes left</p>
      <div className="mt-4 flex justify-center rounded-2xl bg-white p-4 lg:mt-5 lg:p-5">
        <QRCodeSVG value="https://getpresently.com.ng" size={168} className="h-[140px] w-[140px] lg:h-[168px] lg:w-[168px]" fgColor="#1B1811" bgColor="#FFFFFF" />
      </div>
      <p className="mt-4 text-center text-xs text-[#6B6657] lg:mt-5">Or type this code</p>
      <p className={`${display} mt-1 text-center text-[28px] !tracking-[0.04em]`}>K7M2 QX9P</p>
      <span className="mt-auto flex h-12 items-center justify-center rounded-full bg-white text-sm font-semibold">Send the link to my class</span>
    </>
  );
}

function CheckScreen() {
  return (
    <>
      <span className="mt-1 flex h-14 w-14 shrink-0 lg:mt-6 lg:h-16 lg:w-16 items-center justify-center rounded-full bg-[#F9C406]"><MapPin size={28} /></span>
      <p className={`${display} mt-4 text-[24px] leading-[1.05] lg:mt-5 lg:text-[28px]`}>Checking you are at LT-02</p>
      <div className="mt-6 space-y-2">
        {['Enrolled in CSC 301', 'Session is open', 'Inside the venue boundary', 'Location looks genuine'].map((s) => (
          <p key={s} className="flex items-center gap-2.5 rounded-xl bg-white px-3.5 py-3 text-sm font-medium max-[359px]:py-2 max-[359px]:text-xs">
            <Check size={16} className="shrink-0 text-[#15803D]" />{s}
          </p>
        ))}
      </div>
    </>
  );
}

function RegisterScreen() {
  return (
    <>
      <p className={`${display} text-2xl`}>CSC 301</p>
      <div className="mt-4 grid grid-cols-3 gap-1.5 text-center">
        {[['86', 'Present'], ['56', 'Absent'], ['3', 'To check']].map(([v, k]) => (
          <div key={k} className="rounded-xl bg-white py-3"><p className={`${display} text-2xl`}>{v}</p><p className="text-[11px] text-[#6B6657]">{k}</p></div>
        ))}
      </div>
      <div className="mt-3 divide-y divide-[#EFEADD] rounded-2xl bg-white px-3.5">
        <Row name="Amaka Obi" meta="10:02 AM" tag="Present" />
        <Row name="Tunde Bello" meta="10:04 AM" tag="Flagged" tone="warn" />
        <Row name="Zainab Musa" meta="10:05 AM" tag="Present" />
        <Row name="Ife Adeyemi" meta="Marked by hand" tag="Present" />
      </div>
    </>
  );
}

const STEPS = [
  ['Open attendance', 'Pick the course, the hall and how long students can sign in.', StartScreen],
  ['Put the code on the board', 'Show the QR code, read out the code or share the link with the class.', CodeScreen],
  ['Students check in', 'Each phone takes several location readings. Presently compares them with your venue and looks for faked locations.', CheckScreen],
  ['The register is ready', 'See who is present, who is missing and who to check.', RegisterScreen],
] as const;

function Phone({ children }: { children: React.ReactNode }) {
  return (
    <div aria-hidden="true" className="h-[452px] w-full max-w-[292px] rounded-[38px] bg-[#1B1811] p-2 lg:h-[540px] lg:w-[292px] lg:rounded-[42px]">
      <div className="flex h-full flex-col rounded-[30px] bg-[#F5F2EB] px-4 pb-4 pt-6 lg:rounded-[34px] lg:pt-8 text-[#1B1811]">{children}</div>
    </div>
  );
}

function Step({ index, active, onActive }: { index: number; active: boolean; onActive: (i: number) => void }) {
  const ref = useRef<HTMLLIElement>(null);
  const inView = useInView(ref, { margin: '-50% 0px -50% 0px' });
  const [title, text, Screen] = STEPS[index];
  useEffect(() => { if (inView) onActive(index); }, [inView, index, onActive]);

  return (
    <li ref={ref} className="flex w-[min(84vw,350px)] shrink-0 snap-start flex-col rounded-[2rem] bg-[#EFEADD] p-5 sm:p-6 lg:w-auto lg:min-h-[74vh] lg:justify-center lg:bg-transparent lg:p-0">
      <span className={`flex h-11 w-11 items-center justify-center rounded-full text-lg font-bold transition-colors ${active ? 'lg:bg-[#F9C406]' : 'lg:bg-[#EFEADD]'} bg-[#F9C406]`}>{index + 1}</span>
      <h3 className={`${display} mt-4 text-[28px] leading-[1.05] lg:mt-5 lg:text-[44px]`}>{title}</h3>
      <p className="mb-5 mt-2 max-w-[440px] text-lg leading-snug text-[#4A4637] lg:mb-0 lg:mt-3 lg:leading-relaxed">{text}</p>
      <div className="mt-auto flex justify-center lg:hidden"><Phone><Screen /></Phone></div>
    </li>
  );
}

export function HowItWorks() {
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  const Screen = STEPS[active][2];
  const list = useRef<HTMLOListElement>(null);
  const move = (way: 1 | -1) => list.current?.scrollBy({ left: way * ((list.current.firstElementChild as HTMLElement).offsetWidth + 12), behavior: reduce ? 'auto' : 'smooth' });

  return (
    <section id="how" className={`${wrap} scroll-mt-24`}>
      <h2 className={`${h2} max-w-[760px]`}>From code to register in four steps.</h2>
      <div className="mt-7 grid gap-20 lg:mt-4 lg:grid-cols-2">
        <div className="hidden lg:block">
          <div className="sticky top-[calc(50vh-300px)] flex h-[640px] items-center justify-center overflow-hidden rounded-[2rem] bg-[#F9C406]">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={active}
                initial={reduce ? false : { y: 60, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { y: -60, opacity: 0 }}
                transition={{ duration: reduce ? 0 : 0.4, ease: [0.16, 1, 0.3, 1] }}
              >
                <Phone><Screen /></Phone>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        <div className="min-w-0">
          <ol ref={list} tabIndex={0} aria-label="The four steps" className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 md:-mx-8 md:scroll-px-8 md:px-8 lg:mx-0 lg:block lg:overflow-visible lg:px-0">
            {STEPS.map((s, i) => <Step key={s[0]} index={i} active={active === i} onActive={setActive} />)}
          </ol>
          <div className="mt-4 flex justify-end gap-2 lg:hidden">
            <button type="button" onClick={() => move(-1)} aria-label="Previous step" className={arrow}><ArrowLeft size={24} /></button>
            <button type="button" onClick={() => move(1)} aria-label="Next step" className={arrow}><ArrowRight size={24} /></button>
          </div>
        </div>
      </div>
    </section>
  );
}
