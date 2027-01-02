import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { h2, wrap } from './ui';

export const FAQS = [
  ['What is Presently?', 'Presently is lecture attendance software for Nigerian universities. A lecturer opens a session for a course and venue, and students check in from their own phones. The server compares each phone’s location with the venue before adding the student to the register. It needs no fingerprint scanner, and one course is free.'],
  ['Can a student still cheat it?', 'It is much harder, but not impossible. Presently checks location, looks for faked GPS and flags one phone used for two students. Someone with a modified phone may still get through, so treat the register as strong evidence, not proof.'],
  ['Does GPS work inside a concrete hall?', 'Usually, but it can drift. Presently takes several readings and your venue boundary can be set wider. If a student still cannot get through, mark them by hand.'],
  ['Do students need to install an app?', 'No. The check-in link opens in the phone’s browser. Students do need a Presently account and must be registered for the course.'],
  ['Who pays for it?', 'You or your school. One course is free, unlimited courses cost ₦3,000 a month, and departments start at ₦200,000 a year. Students are never charged.'],
  ['What if my hall is not listed?', 'Stand in the hall and add it from the new session screen. It takes the name of the hall and your location.'],
  ['What if there is no internet in the hall?', 'A student with Presently already open can still scan the code. The phone saves the check-in and sends it when the signal returns, up to 24 hours after the session. You approve it before it counts.'],
  ['What if a student has no phone with them?', 'You or the class rep can mark them by hand with their name and matric number.'],
  ['Who can see the records?', 'Students see their own attendance. Lecturers see the courses they teach. Authorised administrators see records for their institution.'],
] as const;

export type FaqPair = readonly [string, string];

export function Faq({ items = FAQS, title = 'Fair questions.', className = 'py-20 md:py-40' }: { items?: ReadonlyArray<FaqPair>; title?: string; className?: string }) {
  const [open, setOpen] = useState(0);

  return (
    <section id="faq" className={`${wrap} grid scroll-mt-24 gap-8 ${className} lg:grid-cols-[1fr_1.4fr] lg:gap-20`}>
      <h2 className={`${h2} lg:sticky lg:top-28 lg:self-start`}>{title}</h2>
      <div className="space-y-3">
        {items.map(([q, a], i) => {
          const on = open === i;
          return (
            <div key={q} className={`rounded-[1.75rem] transition-colors duration-300 ${on ? 'bg-white' : 'bg-[#EFEADD]'}`}>
              <h3>
                <button
                  type="button"
                  id={`faq-q-${i}`}
                  className="flex min-h-[68px] w-full items-center justify-between gap-4 rounded-[1.75rem] px-5 sm:px-6 py-4 text-left text-lg font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8A6A00] md:px-7 md:text-xl"
                  aria-expanded={on}
                  aria-controls={`faq-a-${i}`}
                  onClick={() => setOpen(on ? -1 : i)}
                >
                  {q}
                  <Plus size={24} className={`shrink-0 transition-transform duration-300 motion-reduce:transition-none ${on ? 'rotate-45' : ''}`} />
                </button>
              </h3>
              <div
                id={`faq-a-${i}`}
                role="region"
                aria-labelledby={`faq-q-${i}`}
                inert={!on}
                className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${on ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
              >
                <div className="overflow-hidden">
                  <p className="max-w-[620px] px-5 pb-6 text-lg sm:px-6 leading-relaxed text-[#4A4637] md:px-7">{a}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
