import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { sessionApi } from '../../services/api/attendance';
import type { Venue } from '../../types';
import { AddHall } from '../Attendance/AddHall';
import { isOpen, keys, useCourses, useSessions, useVenues } from './data';
import { LoadError, Loading, Page, card, clock, field, heading, link, primary, useNow } from './ui';

const LENGTHS = [
  { minutes: 30, label: '30 minutes' },
  { minutes: 60, label: '1 hour' },
  { minutes: 120, label: '2 hours' },
  { minutes: 180, label: '3 hours' },
];
const CHECK_IN_RADIUS = 250;

const Choice: React.FC<{ name: string; checked: boolean; onChoose: () => void; children: React.ReactNode }> = ({ name, checked, onChoose, children }) => (
  <label className={`flex min-h-16 cursor-pointer items-center gap-4 rounded-2xl border-2 px-5 py-3 text-lg leading-snug transition-colors focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-text ${checked ? 'border-[#1B1811] bg-sungold text-[#1B1811]' : 'border-[var(--line-strong)] bg-surface hover:bg-[var(--sand)]'}`}>
    <input type="radio" name={name} checked={checked} onChange={onChoose} className="h-6 !min-h-0 w-6 !min-w-0 shrink-0 accent-[#1B1811] outline-none" />
    <span className="min-w-0">{children}</span>
  </label>
);

const Question: React.FC<{ id: string; number: number; title: string; error?: string; children: React.ReactNode }> = ({ id, number, title, error, children }) => (
  <fieldset id={id} tabIndex={-1} aria-describedby={error ? `${id}-error` : undefined} className={`${card} min-w-0 outline-none`}>
    <legend className="float-left mb-5 flex w-full items-center gap-3">
      <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-text text-xl font-bold text-background">{number}</span>
      <span className={heading}>{title}</span>
    </legend>
    <div className="clear-both">{children}</div>
    {error && <p id={`${id}-error`} className="mt-4 text-lg font-semibold text-[var(--bad)]">{error}</p>}
  </fieldset>
);

export const TakeAttendancePage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params] = useSearchParams();
  const now = useNow(15000);
  const courses = useCourses();
  const sessions = useSessions();
  const venues = useVenues();

  const [course, setCourse] = useState<number | null>(Number(params.get('course')) || null);
  const [hall, setHall] = useState<number | null>(null);
  const [minutes, setMinutes] = useState(60);
  const [errors, setErrors] = useState<{ course?: string; hall?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);
  const chosen = useRef(false);

  const active = useMemo(() => (courses.data ?? []).filter(({ is_active }) => is_active), [courses.data]);
  const halls = venues.data ?? [];
  const recent = sessions.data?.pages[0].results ?? [];

  const usedHalls = useMemo(() => {
    const ordered = [...recent.filter((session) => session.course === course), ...recent];
    return [...new Set(ordered.map(({ venue }) => venue))]
      .map((id) => halls.find((item) => item.id === id))
      .filter((item): item is Venue => Boolean(item))
      .slice(0, 3);
  }, [recent, halls, course]);

  useEffect(() => {
    if (course === null && active.length === 1) setCourse(active[0].id);
  }, [active, course]);

  const lastHall = recent.find((session) => session.course === course)?.venue;
  useEffect(() => {
    if (!chosen.current && lastHall && halls.some(({ id }) => id === lastHall)) setHall(lastHall);
  }, [lastHall, halls]);

  const pickHall = (id: number | null) => {
    chosen.current = true;
    setHall(id);
    setErrors((prev) => ({ ...prev, hall: undefined }));
  };

  const addHall = (venue: Venue) => {
    queryClient.setQueryData<Venue[]>(['venues'], (list = []) => [...list, venue]);
    pickHall(venue.id);
  };

  const courseName = active.find(({ id }) => id === course)?.code;
  const hallName = halls.find(({ id }) => id === hall)?.name;
  const alreadyOpen = recent.find((session) => session.course === course && isOpen(session, now));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const missing = { course: course ? undefined : 'Choose a course first.', hall: hall ? undefined : 'Choose the hall you are in.' };
    setErrors(missing);
    if (!course || !hall) {
      const first = document.getElementById(course ? 'hall' : 'course');
      first?.scrollIntoView({ block: 'center' });
      first?.focus({ preventScroll: true });
      return;
    }
    setSaving(true);
    try {
      const start = Date.now();
      const session = await sessionApi.create({
        course,
        venue: hall,
        start_time: new Date(start).toISOString(),
        end_time: new Date(start + minutes * 60000).toISOString(),
        is_active: true,
        location_radius: CHECK_IN_RADIUS,
      });
      void queryClient.invalidateQueries({ queryKey: keys.sessions });
      navigate(`/dashboard/sessions/${session.id}`, { replace: true });
    } catch {
      setErrors({ form: 'Attendance did not open. Check your internet connection and press the button again.' });
      setSaving(false);
    }
  };

  if (courses.isPending || venues.isPending || sessions.isPending) {
    return <Page title="Take attendance"><Loading label="Getting your courses and halls..." /></Page>;
  }
  if (courses.isError || venues.isError) {
    return <Page title="Take attendance"><LoadError what="your courses and halls" onRetry={() => { void courses.refetch(); void venues.refetch(); }} /></Page>;
  }
  if (active.length === 0) {
    return (
      <Page title="Take attendance">
        <div className={card}>
          <h2 className={heading}>Add your course first</h2>
          <p className="mt-2 text-lg text-textMuted">You need one course before you can take attendance.</p>
          <Link to="/dashboard/courses/new" className={`${primary} mt-6`}>Add my course</Link>
        </div>
      </Page>
    );
  }

  return (
    <Page title="Take attendance" intro="Answer three questions. You then get a code to show your class.">
      <form onSubmit={submit} noValidate className="max-w-3xl space-y-5">
        <Question id="course" number={1} title="Which course?" error={course ? undefined : errors.course}>
          {active.length <= 8 ? (
            <div className="grid gap-3">
              {active.map(({ id, code, title }) => (
                <Choice key={id} name="course" checked={course === id} onChoose={() => { setCourse(id); setErrors((prev) => ({ ...prev, course: undefined })); }}>
                  <span className="block text-xl font-bold">{code}</span>{title}
                </Choice>
              ))}
            </div>
          ) : (
            <select aria-label="Course" value={course ?? ''} onChange={(event) => setCourse(Number(event.target.value) || null)} className={field}>
              <option value="">Choose a course</option>
              {active.map(({ id, code, title }) => <option key={id} value={id}>{code}, {title}</option>)}
            </select>
          )}
          {alreadyOpen && (
            <p role="status" className="mt-4 rounded-2xl bg-[var(--warn-soft)] p-4 text-lg">
              Attendance is already open for {alreadyOpen.course_code} until {clock(alreadyOpen.end_time)}. <Link to={`/dashboard/sessions/${alreadyOpen.id}`} className={link}>Go to it</Link>
            </p>
          )}
        </Question>

        <Question id="hall" number={2} title="Which hall are you in?" error={hall ? undefined : errors.hall}>
          {usedHalls.length > 0 && (
            <div className="mb-5 grid gap-3">
              {usedHalls.map(({ id, name }) => <Choice key={id} name="hall" checked={hall === id} onChoose={() => pickHall(id)}><span className="text-xl font-bold">{name}</span></Choice>)}
            </div>
          )}
          {halls.length > usedHalls.length && (
            <>
              <label htmlFor="other-hall" className="mb-2 block text-lg font-semibold">{usedHalls.length ? 'Or choose another hall' : 'Choose your hall'}</label>
              <select id="other-hall" value={hall && !usedHalls.some(({ id }) => id === hall) ? hall : ''} onChange={(event) => pickHall(Number(event.target.value) || null)} className={field}>
                <option value="">Choose from the list</option>
                {[...halls].filter(({ id }) => !usedHalls.some((used) => used.id === id)).sort((a, b) => a.name.localeCompare(b.name)).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
            </>
          )}
          <AddHall onAdded={addHall} />
        </Question>

        <Question id="length" number={3} title="How long can students sign in?">
          <div className="grid gap-3 sm:grid-cols-2">
            {LENGTHS.map((option) => <Choice key={option.minutes} name="length" checked={minutes === option.minutes} onChoose={() => setMinutes(option.minutes)}><span className="text-xl font-bold">{option.label}</span></Choice>)}
          </div>
          <p className="mt-4 text-lg leading-relaxed text-textMuted">You can add more time or close it early. Students who sign in more than 15 minutes after you open are marked late.</p>
        </Question>

        <div className={`${card} border-2 border-text`}>
          <p aria-live="polite" className="text-xl leading-relaxed">
            {courseName && hallName ? <><strong>{courseName}</strong> in <strong>{hallName}</strong>, open until <strong>{clock(now + minutes * 60000)}</strong>.</> : 'Choose your course and hall above.'}
          </p>
          {errors.form && <p role="alert" className="mt-3 text-lg font-semibold text-[var(--bad)]">{errors.form}</p>}
          <button type="submit" disabled={saving} className={`${primary} mt-5 w-full sm:w-auto sm:px-10`}>{saving ? 'Opening...' : 'Open attendance'}</button>
        </div>
      </form>
    </Page>
  );
};
