import React from 'react';
import { display, h2, wrap } from './ui';

const SETTLE_SECONDS = 81;
const CALL_SECONDS = 260 / 102;
const WEEKS = 15;
const SIZES = [100, 200, 300, 500];

const seconds = (students: number) => SETTLE_SECONDS + CALL_SECONDS * students;
const minutes = (students: number) => Math.round(seconds(students) / 60);
const longest = seconds(SIZES[SIZES.length - 1]);
const semesterHours = Math.round(((seconds(300) * WEEKS) / 3600) * 2) / 2;

export function TimeCost() {
  return (
    <section aria-labelledby="roll-call" className={`${wrap} pb-20 md:pb-40`}>
      <div className="grid gap-8 rounded-[2rem] bg-[#F9C406] p-5 sm:p-8 md:p-12 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
        <div className="flex flex-col justify-between gap-8">
          <div>
            <h2 id="roll-call" className={h2}>How long roll call takes.</h2>
            <p className="mt-4 max-w-[460px] text-lg leading-relaxed md:text-xl md:leading-relaxed">Every name you call is time you are not teaching.</p>
          </div>
          <p className={`${display} max-w-[460px] text-[28px] leading-[1.1] md:text-[36px]`}>With 300 students and one class a week, that is about {String(semesterHours).replace('.5', '½')} hours a semester.</p>
        </div>

        <div className="rounded-[1.5rem] bg-[#1B1811] p-5 text-[#FBF9F4] sm:p-7 md:p-9">
          <ul className="space-y-5">
            {SIZES.map((students) => (
              <li key={students}>
                <p className="flex items-baseline justify-between gap-2">
                  <span className="whitespace-nowrap text-lg">{students} students</span>
                  <span className={`${display} whitespace-nowrap text-[26px] leading-none md:text-[36px]`}>{minutes(students)} min</span>
                </p>
                <div aria-hidden="true" className="mt-2 h-3 rounded-full bg-[#363223]"><div className="h-full rounded-full bg-[#F9C406]" style={{ width: `${(seconds(students) / longest) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
          <p className="mt-7 rounded-2xl bg-[#363223] p-4 text-lg leading-snug">With Presently, students check in at the same time, while you teach.</p>
          <p className="mt-5 text-sm leading-relaxed text-[#B5AE9B]">
            Our estimate, from <a href="https://doi.org/10.36347/sjams.2013.v01i04.027" target="_blank" rel="noopener noreferrer" className="inline underline underline-offset-2 hover:text-white">a 2013 study that timed 54 lectures</a> of about 100 students: 2.5 seconds a student, plus 81 seconds to settle the class. Larger classes are scaled up. A semester is {WEEKS} weeks.
          </p>
        </div>
      </div>
    </section>
  );
}
