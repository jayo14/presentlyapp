import React from 'react';
import { Link } from 'react-router-dom';
import { Check, MapPinOff } from 'lucide-react';
import { WideReveal } from './WideReveal';
import { DEMO, display, ink, quiet } from './ui';

const floating = 'rounded-[20px] bg-white text-[#1B1811] shadow-[0_16px_40px_rgba(27,24,17,0.22)]';

function Notice({ ok, title, text }: { ok?: boolean; title: string; text: string }) {
  return (
    <div className={`${floating} flex w-[min(296px,calc(100vw-4.5rem))] items-center gap-3 p-3`}>
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${ok ? 'bg-[#15803D]' : 'bg-[#B91C1C]'} text-white`}>
        {ok ? <Check size={20} /> : <MapPinOff size={20} />}
      </span>
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs leading-snug text-[#4A4637]">{text}</p>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section id="top" className="scroll-mt-28 pt-9 sm:pt-14 md:pt-20">
      <div className="px-4 text-center sm:px-6">
        <h1 className={`${display} mx-auto max-w-[1100px] text-[clamp(2.75rem,14.2vw,4.25rem)] leading-[0.96] md:text-[clamp(72px,7.6vw,112px)]`}>Know who is in the hall.</h1>
        <p className="mx-auto mt-4 max-w-[640px] sm:mt-5 text-lg leading-relaxed text-[#4A4637] md:text-xl">
          Lecture attendance for Nigerian universities. Students check in on their phones, and Presently checks each one against your venue.
        </p>
        <div className="mx-auto mt-6 flex max-w-[420px] flex-col justify-center gap-3 sm:max-w-none sm:flex-row">
          <Link to="/register" className={ink}>Start free as a lecturer</Link>
          <a href={DEMO} className={quiet}>Request a campus demo</a>
        </div>
        <p className="mx-auto mt-4 max-w-[300px] text-balance text-[15px] font-medium text-[#4A4637] sm:max-w-none">One course free. Students never pay. No app to install.</p>
      </div>

      <WideReveal
        className="mt-8 md:mt-12"
        overlay={(
        <div role="img" aria-label="Example screens: one student checked in at LT-02, another turned away for being 212 metres from the venue, and a live count of 86 of 142 students." className="pointer-events-none absolute inset-0">
          <div className="absolute -bottom-10 left-1/2 flex -translate-x-1/2 flex-col gap-3 md:hidden">
            <Notice ok title="Checked in" text="CSC 301 at LT-02, 10:14 AM" />
            <Notice title="Not checked in" text="You are 212m away from the venue." />
          </div>
          <div className="absolute left-[40%] top-7 hidden md:block">
            <Notice ok title="Checked in" text="CSC 301 at LT-02, 10:14 AM" />
          </div>
          <div className="absolute bottom-10 right-[8%] hidden flex-col items-end gap-3 md:flex">
            <Notice title="Not checked in" text="You are 212m away from the venue." />
            <div className={`${floating} w-[296px] p-5`}>
              <p className="text-sm text-[#6B6657]">CSC 301, live now</p>
              <p className={`${display} mt-1 text-5xl`}>86 <span className="text-lg font-medium tracking-normal text-[#6B6657]">of 142</span></p>
              <div className="mt-3 h-2 rounded-full bg-[#EFEADD]"><div className="h-full w-[61%] rounded-full bg-[#F9C406]" /></div>
            </div>
          </div>
        </div>
        )}
      >
          <picture>
            <source media="(max-width: 767px)" srcSet="/images/landing/student-phone-small.webp" />
            <img
              src="/images/landing/student-phone-1800.webp"
              srcSet="/images/landing/student-phone-1100.webp 1100w, /images/landing/student-phone-1800.webp 1800w"
              sizes="100vw"
              width={1800}
              height={1200}
              fetchPriority="high"
              alt="A smiling student checks his phone on a university staircase while two classmates talk behind him."
              className="h-[clamp(360px,62svh,540px)] w-full object-cover object-top md:h-auto md:max-h-[92vh] md:min-h-[600px] md:object-[50%_18%]"
            />
          </picture>
      </WideReveal>
      <p className="mt-14 px-4 text-center text-sm text-[#6B6657] md:mt-4">Screens on this page use example data.</p>
    </section>
  );
}
