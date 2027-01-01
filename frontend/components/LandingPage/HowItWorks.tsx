import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import { Check, MapPin } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Row, display, h2, wrap } from './ui';

const field = 'mt-1.5 rounded-xl bg-white px-3.5 py-3 text-sm font-semibold';

function StartScreen() {
  return (
    <>
      <p className={`${display} text-2xl`}>New session</p>
      {[['Course', 'CSC 301, Operating Systems'], ['Venue', 'LT-02']].map(([k, v]) => (
        <div key={k} className="mt-4"><p className="text-xs text-[#6B6657]">{k}</p><p className={field}>{v}</p></div>
      ))}
      <p className="mt-4 text-xs text-[#6B6657]">Duration</p>
      <div className="mt-1.5 flex gap-1.5">
        {['30m', '60m', '90m'].map((d) => (
          <span key={d} className={`flex-1 rounded-full py-2 text-center text-xs font-semibold ${d === '60m' ? 'bg-[#1B1811] text-white' : 'bg-white'}`}>{d}</span>
        ))}
      </div>
      <span className="mt-auto flex h-12 items-center justify-center rounded-full bg-[#F9C406] text-sm font-semibold">Create session</span>
    </>
  );
}

function CodeScreen() {
  return (
    <>
      <p className={`${display} text-2xl`}>CSC 301</p>
      <p className="text-xs text-[#6B6657]">LT-02, 58 minutes left</p>
      <div className="mt-5 flex justify-center rounded-2xl bg-white p-5">
        <QRCodeSVG value="https://getpresently.com.ng" size={168} fgColor="#1B1811" bgColor="#FFFFFF" />
      </div>
      <p className="mt-5 text-center text-xs text-[#6B6657]">Or type this code</p>
      <p className={`${display} mt-1 text-center text-[32px] !tracking-[0.04em]`}>K7M2 QX9P</p>
      <span className="mt-auto flex h-12 items-center justify-center rounded-full bg-white text-sm font-semibold">Share link</span>
    </>
  );
}

function CheckScreen() {
  return (
    <>
      <span className="mt-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#F9C406]"><MapPin size={28} /></span>
      <p className={`${display} mt-5 text-[28px] leading-[1.05]`}>Checking you are at LT-02</p>
      <div className="mt-6 space-y-2">
        {['Enrolled in CSC 301', 'Session is open', 'Inside the venue boundary', 'Location looks genuine'].map((s) => (
          <p key={s} className="flex items-center gap-2.5 rounded-xl bg-white px-3.5 py-3 text-sm font-medium">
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
      <p className={`${display} text-2xl`}>Register</p>
      <div className="mt-4 grid grid-cols-3 gap-1.5 text-center">
        {[['86', 'Present'], ['56', 'Absent'], ['3', 'Flagged']].map(([v, k]) => (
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
  ['Open a session', 'Pick the course, the venue and how long check-in stays open.', StartScreen],
  ['Put the code on the board', 'Show the QR code, read out the code or share the link with the class.', CodeScreen],
  ['Students check in', 'Each phone takes several location readings. Presently compares them with your venue and looks for faked locations.', CheckScreen],
  ['The register is ready', 'See who is present, who is missing and who was flagged.', RegisterScreen],
] as const;

function Phone({ children }: { children: React.ReactNode }) {
  return (
    <div aria-hidden="true" className="h-[540px] w-[292px] rounded-[42px] bg-[#1B1811] p-2">
      <div className="flex h-full flex-col rounded-[34px] bg-[#F5F2EB] px-4 pb-4 pt-8 text-[#1B1811]">{children}</div>
    </div>
  );
}

function Step({ index, active, onActive }: { index: number; active: boolean; onActive: (i: number) => void }) {
  const ref = useRef<HTMLLIElement>(null);
  const inView = useInView(ref, { margin: '-50% 0px -50% 0px' });
  const [title, text, Screen] = STEPS[index];
  useEffect(() => { if (inView) onActive(index); }, [inView, index, onActive]);

  return (
    <li ref={ref} className="lg:flex lg:min-h-[74vh] lg:flex-col lg:justify-center">
      <span className={`flex h-11 w-11 items-center justify-center rounded-full text-lg font-bold transition-colors ${active ? 'lg:bg-[#F9C406]' : 'lg:bg-[#EFEADD]'} bg-[#F9C406]`}>{index + 1}</span>
      <h3 className={`${display} mt-5 text-[32px] leading-[1.05] md:text-[44px]`}>{title}</h3>
      <p className="mt-3 max-w-[440px] text-lg leading-relaxed text-[#4A4637]">{text}</p>
      <div className="mt-7 flex justify-center rounded-[2rem] bg-[#F9C406] py-8 lg:hidden"><Phone><Screen /></Phone></div>
    </li>
  );
}

export function HowItWorks() {
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();
  const Screen = STEPS[active][2];

  return (
    <section id="how" className={`${wrap} scroll-mt-24`}>
      <h2 className={`${h2} max-w-[760px]`}>From code to register in four steps.</h2>
      <div className="mt-12 grid gap-20 lg:mt-4 lg:grid-cols-2">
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
        <ol className="space-y-16 lg:space-y-0">
          {STEPS.map((s, i) => <Step key={s[0]} index={i} active={active === i} onActive={setActive} />)}
        </ol>
      </div>
    </section>
  );
}
