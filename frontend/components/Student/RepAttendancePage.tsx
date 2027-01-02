import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useCurrentUser } from '../../hooks/useAuth';
import { sessionApi } from '../../services/api/attendance';
import { dashboardApi } from '../../services/api/dashboard';
import { SEO } from '../SEO';

const field = 'mt-2 h-14 w-full rounded-2xl border border-outline bg-background px-4 text-lg text-text focus:outline focus:outline-2 focus:outline-text';
const button = 'inline-flex min-h-14 items-center justify-center rounded-full px-7 text-lg font-semibold disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text';

const MarkForm: React.FC<{ session: number }> = ({ session }) => {
  const [matric, setMatric] = useState('');
  const [name, setName] = useState('');
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const mark = async (status: 'PRESENT' | 'LATE') => {
    if (!matric.trim()) {
      setNote({ ok: false, text: 'Enter the matric number.' });
      return;
    }
    setSaving(true);
    try {
      const { data } = await dashboardApi.manualMark(session, matric, status, name);
      setNote({ ok: true, text: `${data.full_name} is marked ${status === 'LATE' ? 'late' : 'present'}.` });
      setMatric('');
      setName('');
    } catch (err: any) {
      setNote({ ok: false, text: err?.response?.data?.error || 'This was not saved. Check your internet connection and try again.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(event) => { event.preventDefault(); void mark('PRESENT'); }} noValidate className="mt-5 space-y-5">
      <div>
        <label htmlFor={`matric-${session}`} className="text-lg font-semibold">Matric number</label>
        <input id={`matric-${session}`} value={matric} onChange={(event) => setMatric(event.target.value)} autoCapitalize="characters" autoComplete="off" className={field} />
      </div>
      <div>
        <label htmlFor={`name-${session}`} className="text-lg font-semibold">Full name (optional)</label>
        <input id={`name-${session}`} value={name} onChange={(event) => setName(event.target.value)} autoComplete="off" className={field} />
      </div>
      <p role="status" className={`text-lg font-semibold empty:hidden ${note?.ok ? 'text-text' : 'text-red-700 dark:text-red-300'}`}>{note?.text}</p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="submit" disabled={saving} className={`${button} bg-sungold text-[#1B1811]`}>Mark present</button>
        <button type="button" disabled={saving} onClick={() => mark('LATE')} className={`${button} border border-outline text-text`}>Mark late</button>
      </div>
    </form>
  );
};

export const RepAttendancePage: React.FC = () => {
  const { data: user } = useCurrentUser();
  const courses = user?.rep_courses ?? [];
  const sessions = useQuery({
    queryKey: ['rep-sessions'],
    queryFn: () => sessionApi.getAll({ active: true }),
    enabled: courses.length > 0,
    refetchInterval: 15000,
    refetchOnMount: 'always',
  });
  const open = (sessions.data ?? []).filter(({ course, end_time }) => courses.some(({ id }) => id === course) && new Date(end_time).getTime() > Date.now());

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <SEO title="Mark attendance | Presently" description="Add students by hand as a class rep." noIndex />
      <div>
        <h1 className="font-headline text-3xl font-bold text-text">Mark attendance</h1>
        <p className="mt-2 text-lg leading-relaxed text-textMuted">
          {courses.length ? `You are class rep for ${courses.map(({ code }) => code).join(', ')}. Add a student only if you can see them in the hall.` : 'Only class reps can use this page. Ask your lecturer to choose you from their course page.'}
        </p>
      </div>
      {courses.length > 0 && (sessions.isPending ? <p role="status" className="text-lg text-textMuted">Looking for open classes...</p> : sessions.isError ? (
        <div role="alert" className="rounded-3xl border border-outline bg-surface p-6 text-lg text-text">We could not load your classes. <button type="button" onClick={() => sessions.refetch()} className="font-semibold underline">Try again</button></div>
      ) : open.length === 0 ? (
        <p className="rounded-3xl border border-outline bg-surface p-6 text-lg text-text">No class is open now. This page updates when your lecturer opens attendance.</p>
      ) : open.map((session) => (
        <section key={session.id} aria-label={session.course_code} className="rounded-3xl border border-outline bg-surface p-6 text-text">
          <h2 className="font-headline text-2xl font-bold">{session.course_code}</h2>
          <p className="text-lg text-textMuted">{session.venue_name && `${session.venue_name}, `}open until {new Date(session.end_time).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true })}</p>
          <MarkForm session={session.id} />
        </section>
      )))}
    </div>
  );
};
