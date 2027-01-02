import React from 'react';
import { useTimetable } from './data';
import { LoadError, Loading, Page, card, heading } from './ui';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const TimetablePage: React.FC = () => {
  const { data, isPending, isError, refetch } = useTimetable();
  const entries = (Array.isArray(data) ? data : []).filter(({ is_active }) => is_active);

  return (
    <Page title="My week" back={{ to: '/dashboard', label: 'Home' }} intro="Your classes as your university set them up.">
      {isPending ? <Loading label="Loading your week..." /> : isError ? <LoadError what="your week" onRetry={() => refetch()} /> : entries.length === 0 ? (
        <p className={`${card} text-lg`}>Your university has not added a timetable yet. You can still take attendance at any time.</p>
      ) : DAYS.map((day) => {
        const classes = entries.filter(({ day_of_week }) => day_of_week === day.toUpperCase()).sort((a, b) => a.start_time.localeCompare(b.start_time));
        return classes.length > 0 && (
          <section key={day} className={card}>
            <h2 className={heading}>{day}</h2>
            <ul className="mt-2 divide-y divide-outline">
              {classes.map((entry) => (
                <li key={entry.id} className="py-4 text-lg leading-relaxed"><span className="font-bold">{entry.start_time.slice(0, 5)} to {entry.end_time.slice(0, 5)}</span><br />{entry.course_code}, {entry.course_name}{entry.venue_name && <><br /><span className="text-textMuted">{entry.venue_name}</span></>}</li>
              ))}
            </ul>
          </section>
        );
      })}
    </Page>
  );
};
