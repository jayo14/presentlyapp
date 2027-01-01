import React, { useState } from 'react';
import { display, h2, wrap } from './ui';

const SECONDS_PER_NAME = 3;
const LECTURES = 24;

export function TimeCost() {
  const [students, setStudents] = useState(300);
  const minutes = Math.round((students * SECONDS_PER_NAME) / 60);
  const hours = Math.round(((students * SECONDS_PER_NAME * LECTURES) / 3600) * 10) / 10;

  return (
    <section className={`${wrap} pb-28 md:pb-40`}>
      <div className="grid gap-10 rounded-[2rem] bg-[#F9C406] p-6 md:p-12 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col justify-between gap-10">
          <h2 className={h2}>What does roll call cost you?</h2>
          <div>
            <label htmlFor="class-size" className="flex items-baseline justify-between gap-4 text-lg font-semibold">
              Students in your class <span className={`${display} text-4xl`}>{students}</span>
            </label>
            <input
              id="class-size"
              type="range"
              min={30}
              max={600}
              step={10}
              value={students}
              onChange={(event) => setStudents(Number(event.target.value))}
              className="mt-3 h-11 w-full cursor-pointer accent-[#1B1811]"
            />
          </div>
        </div>
        <div className="rounded-[1.5rem] bg-[#1B1811] p-6 text-[#FBF9F4] md:p-9" aria-live="polite">
          <p className={`${display} text-[72px] leading-none md:text-[112px]`}>{minutes}<span className="ml-3 text-2xl tracking-normal md:text-3xl">minutes</span></p>
          <p className="mt-2 text-lg text-[#D9D2BD]">gone from each lecture</p>
          <p className={`${display} mt-8 text-[40px] leading-none text-[#F9C406] md:text-[56px]`}>{hours} hours</p>
          <p className="mt-2 text-lg text-[#D9D2BD]">gone by the end of the course</p>
          <p className="mt-8 text-sm leading-relaxed text-[#B5AE9B]">Based on {SECONDS_PER_NAME} seconds a name and {LECTURES} lectures. With Presently, students check in together while you teach.</p>
        </div>
      </div>
    </section>
  );
}
