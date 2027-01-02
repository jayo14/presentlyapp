import React from 'react';
import { Link } from 'react-router-dom';
import { display, h2, wrap } from './ui';

const POINTS = [
  ['Students never pay', 'You or your school pay, and one course is free. Nobody has to chase 300 people for a fee before the first test.'],
  ['Nothing to install', 'The check-in opens in the phone’s browser, so old phones and full phones can use it too.'],
  ['Start without a meeting', 'Create an account and open a session. If your hall is not listed, stand in it and add it yourself.'],
  ['You have the last word', 'A doubtful check-in comes with a reason. Mark the student present or absent, and the record keeps your decision.'],
] as const;

export function Difference() {
  return (
    <section id="why" className={`${wrap} scroll-mt-24 pt-20 md:pt-40`}>
      <h2 className={`${h2} max-w-[820px]`}>Made for the lecturer, not the procurement office.</h2>
      <dl className="mt-8 grid gap-x-16 md:mt-14 md:grid-cols-2">
        {POINTS.map(([title, text]) => (
          <div key={title} className="border-t border-[#1B1811]/15 py-6 md:py-8">
            <dt className={`${display} text-[28px] leading-[1.05] md:text-[36px]`}>{title}</dt>
            <dd className="mt-3 max-w-[480px] text-lg leading-relaxed text-[#4A4637]">{text}</dd>
          </div>
        ))}
      </dl>
      <Link to="/compare/lecture-attendance-nigeria" className="mt-2 inline-flex items-center text-lg font-semibold underline decoration-[#F9C406] decoration-2 underline-offset-4">Compare Presently with other tools</Link>
    </section>
  );
}

export function Story() {
  return (
    <section className={`${wrap} grid gap-6 pb-20 md:pb-40 lg:grid-cols-[1fr_1.6fr] lg:gap-20`}>
      <h2 className={h2}>It started in a real lecture hall.</h2>
      <div className="text-lg leading-relaxed text-[#4A4637] sm:text-xl md:text-2xl md:leading-relaxed">
        <p>John Samuel, a computer science student at LASUSTECH in Ikorodu, kept seeing paper registers fill up with the names of people who were not there. So he built Presently and tried it out in classes on his own campus.</p>
        <p className="mt-5">It is an independent product, not an official university system. <Link to="/about" className="font-semibold text-[#1B1811] underline decoration-[#F9C406] decoration-2 underline-offset-4">Read the story</Link></p>
      </div>
    </section>
  );
}
