import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ChevronRight, ClipboardCheck } from 'lucide-react';
import type { AttendanceSession } from '../../services/api/attendance';
import { isOpen, useCourses, useFlagged, useSessions, useTimetable } from './data';
import { LoadError, Loading, Page, card, clock, focusRing, heading, link, longDay, plural, primary, useNow } from './ui';

const DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

const greeting = (hour: number) => (hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening');

export const RegisterLink: React.FC<{ session: AttendanceSession; flagged?: number; open?: boolean }> = ({ session, flagged = 0, open }) => (
  <Link to={`/dashboard/sessions/${session.id}`} className={`flex min-h-20 items-center gap-4 rounded-3xl bg-surface px-5 py-4 transition-colors hover:bg-[var(--sand)] sm:px-6 ${focusRing}`}>
    <span className="min-w-0 flex-1">
      <span className="block text-xl font-bold">{session.course_code}</span>
      <span className="mt-0.5 block text-lg leading-snug text-textMuted">{longDay(session.start_time)}, {clock(session.start_time)}{session.venue_name && `, ${session.venue_name}`}</span>
      {open && <span className="mt-1.5 inline-block rounded-full bg-sungold px-3 py-1 text-base font-semibold text-[#1B1811]">Open now</span>}
      {flagged > 0 && (
        <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-[var(--warn-soft)] px-3 py-1 text-base font-semibold text-[var(--warn)]">
          <AlertTriangle size={18} aria-hidden="true" />{flagged} to check
        </span>
      )}
    </span>
    <span className="shrink-0 text-right text-base text-textMuted"><span className="block font-headline text-3xl font-bold leading-none text-text">{session.attendee_count ?? 0}</span>signed in</span>
    <ChevronRight size={26} aria-hidden="true" className="hidden shrink-0 sm:block" />
  </Link>
);

export const HomePage: React.FC<{ userName: string }> = ({ userName }) => {
  const now = useNow(30000);
  const courses = useCourses();
  const sessions = useSessions();
  const flagged = useFlagged();
  const timetable = useTimetable();

  const recent = sessions.data?.pages[0].results ?? [];
  const open = recent.filter((session) => isOpen(session, now));
  const past = recent.filter((session) => !isOpen(session, now)).slice(0, 4);
  const today = (Array.isArray(timetable.data) ? timetable.data : [])
    .filter((entry) => entry.is_active && entry.day_of_week === DAYS[new Date(now).getDay()])
    .sort((a, b) => a.start_time.localeCompare(b.start_time));

  const toCheck = useMemo(() => {
    const groups = new Map<number, { code: string; when: string; count: number }>();
    for (const record of flagged.data ?? []) {
      const group = groups.get(record.session);
      if (group) group.count += 1;
      else groups.set(record.session, { code: record.course_code || 'Class', when: record.checked_in_at, count: 1 });
    }
    return [...groups];
  }, [flagged.data]);

  const firstCourse = courses.data?.length === 0;

  return (
    <Page title={`${greeting(new Date(now).getHours())}, ${userName}.`} seoTitle="Home" intro={longDay(new Date(now))}>
      {open.map((session) => (
        <section key={session.id} aria-label={`${session.course_code} is open`} className="rounded-[1.75rem] bg-sungold p-6 text-[#1B1811] sm:p-9">
          <p className="text-lg font-semibold">Attendance is open now</p>
          <h2 className="mt-1 font-headline text-3xl font-bold leading-tight sm:text-4xl">{session.course_code}{session.venue_name && `, ${session.venue_name}`}</h2>
          <p className="mt-2 text-lg">{plural(session.attendee_count ?? 0, 'student')} signed in. Closes at {clock(session.end_time)}.</p>
          <Link to={`/dashboard/sessions/${session.id}`} className={`mt-6 inline-flex min-h-14 items-center justify-center rounded-full bg-[#1B1811] px-7 py-3 text-lg font-semibold text-[#FBF9F4] hover:bg-[#363223] ${focusRing}`}>Show the code</Link>
        </section>
      ))}

      {firstCourse ? (
        <section className={card}>
          <h2 className={heading}>Start by adding your course</h2>
          <p className="mt-2 max-w-xl text-lg leading-relaxed text-textMuted">You need one course before you can take attendance. It takes about a minute.</p>
          <Link to="/dashboard/courses/new" className={`${primary} mt-6`}>Add my course</Link>
        </section>
      ) : open.length === 0 && (
        <section className={`${card} sm:!p-9`}>
          <h2 className={heading}>Ready for your next class?</h2>
          <p className="mt-2 max-w-xl text-lg leading-relaxed text-textMuted">Choose the course and the hall. Students then sign in on their own phones.</p>
          <Link to="/dashboard/sessions/new" className={`${primary} mt-6 w-full sm:w-auto sm:px-9`}><ClipboardCheck size={24} aria-hidden="true" />Take attendance</Link>
        </section>
      )}

      {toCheck.length > 0 && (
        <section aria-labelledby="check-heading">
          <h2 id="check-heading" className={heading}>Needs your decision</h2>
          <p className="mt-1 text-lg text-textMuted">Something looked unusual when these students signed in. They count as absent until you decide.</p>
          <ul className="mt-4 space-y-3">
            {toCheck.map(([id, { code, when, count }]) => (
              <li key={id}>
                <Link to={`/dashboard/sessions/${id}`} className={`flex min-h-20 items-center gap-4 rounded-3xl bg-[var(--warn-soft)] px-5 py-4 sm:px-6 ${focusRing}`}>
                  <AlertTriangle size={28} aria-hidden="true" className="shrink-0 text-[var(--warn)]" />
                  <span className="min-w-0 flex-1"><span className="block text-xl font-bold">{plural(count, 'student')} to check</span><span className="block text-lg text-textMuted">{code}, {longDay(when)}</span></span>
                  <ChevronRight size={26} aria-hidden="true" className="shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {today.length > 0 && (
        <section aria-labelledby="today-heading">
          <div className="flex flex-wrap items-center justify-between gap-x-6">
            <h2 id="today-heading" className={heading}>Your classes today</h2>
            <Link to="/dashboard/timetable" className={link}>See the whole week</Link>
          </div>
          <ul className={`${card} mt-3 divide-y divide-outline !py-2`}>
            {today.map((entry) => (
              <li key={entry.id} className="py-4 text-lg"><span className="font-bold">{entry.start_time.slice(0, 5)}</span> {entry.course_code}{entry.venue_name && `, ${entry.venue_name}`}</li>
            ))}
          </ul>
        </section>
      )}

      {sessions.isPending ? <Loading label="Loading your classes..." /> : sessions.isError ? <LoadError what="your classes" onRetry={() => sessions.refetch()} /> : past.length > 0 && (
        <section aria-labelledby="recent-heading">
          <div className="flex flex-wrap items-center justify-between gap-x-6">
            <h2 id="recent-heading" className={heading}>Your last classes</h2>
            <Link to="/dashboard/sessions" className={link}>See all registers</Link>
          </div>
          <ul className="mt-3 space-y-3">{past.map((session) => <li key={session.id}><RegisterLink session={session} /></li>)}</ul>
        </section>
      )}
    </Page>
  );
};
