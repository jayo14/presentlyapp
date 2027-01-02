import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Maximize2, Plus, Search, Share2, UserPlus, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { dashboardApi } from '../../services/api/dashboard';
import { sessionApi, type AttendanceSession } from '../../services/api/attendance';
import { FlaggedCheckIns } from '../Attendance/FlaggedCheckIns';
import { buildRegister, isOpen, keys, useRecords, useRoster, useSession, type RegisterRow } from './data';
import {
  Confirm, LoadError, Loading, MarkTag, Page, card, clock, danger, field, focusRing, heading, link, longDay, plural, primary, quiet, strong, tell, tellProblem, useNow, useShortList,
} from './ui';

const EXTRA_MINUTES = 15;

const spaced = (code: string) => (code.length === 8 ? `${code.slice(0, 4)} ${code.slice(4)}` : code);

const timeLeft = (ms: number) => {
  const minutes = Math.ceil(ms / 60000);
  if (minutes <= 1) return 'less than a minute left';
  if (minutes < 60) return `${minutes} minutes left`;
  const rest = minutes % 60;
  return `${plural(Math.floor(minutes / 60), 'hour')}${rest ? ` ${plural(rest, 'minute')}` : ''} left`;
};

const SignInCode: React.FC<{ session: AttendanceSession; large?: boolean }> = ({ session, large }) => (
  <div className="text-center">
    <div className={`mx-auto rounded-3xl bg-white p-4 ${large ? 'w-[min(90vw,50vh)]' : 'max-w-[20rem]'}`}>
      <QRCodeSVG value={`${window.location.origin}/check-in/${session.session_code}`} title={`Sign-in code for ${session.course_code}`} level="M" size={320} style={{ width: '100%', height: 'auto' }} />
    </div>
    <p className={`mt-3 font-semibold ${large ? 'text-2xl' : 'text-lg'}`}>or type this code</p>
    <p aria-label={session.session_code.split('').join(' ')} className={`whitespace-nowrap font-headline font-extrabold leading-tight !tracking-[0.04em] ${large ? 'text-[clamp(2.5rem,min(9vw,15vh),7rem)]' : 'text-[clamp(2rem,10vw,3.25rem)]'}`}>{spaced(session.session_code)}</p>
  </div>
);

const AddByHand: React.FC<{ session: number; onSaved: () => void; onClose: () => void }> = ({ session, onSaved, onClose }) => {
  const [name, setName] = useState('');
  const [matric, setMatric] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !matric.trim()) {
      setError('Enter both the name and the matric number.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const { data } = await dashboardApi.manualMark(session, matric, 'PRESENT', name);
      tell(data.linked_to_user
        ? `${data.attendance?.student_name || name.trim()} is marked present.`
        : `Saved. ${name.trim()} has no Presently account yet, so they join this list after they sign up with ${data.matric_number}.`);
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.error || 'This was not saved. Check your internet connection and try again.');
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} noValidate className="space-y-5">
      <div>
        <label htmlFor="hand-matric" className="mb-2 block text-lg font-semibold">Matric number</label>
        <input id="hand-matric" value={matric} onChange={(event) => setMatric(event.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-describedby={error ? 'hand-error' : undefined} className={field} />
      </div>
      <div>
        <label htmlFor="hand-name" className="mb-2 block text-lg font-semibold">Full name</label>
        <input id="hand-name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="off" aria-describedby={error ? 'hand-error' : undefined} className={field} />
      </div>
      {error && <p id="hand-error" role="alert" className="text-lg font-semibold text-[var(--bad)]">{error}</p>}
      <div className="flex flex-col gap-3 sm:flex-row">
        <button type="submit" disabled={saving} className={primary}>{saving ? 'Saving...' : 'Mark present'}</button>
        <button type="button" onClick={onClose} className={quiet}>Cancel</button>
      </div>
    </form>
  );
};

type View = 'all' | 'here' | 'absent';

const StudentList: React.FC<{ rows: RegisterRow[]; open: boolean; onMark: (row: RegisterRow, mark: 'PRESENT' | 'ABSENT') => Promise<void> }> = ({ rows, open, onMark }) => {
  const [view, setView] = useState<View>('all');
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState<string | null>(null);
  const term = search.trim().toLowerCase();
  const here = (row: RegisterRow) => row.mark !== 'ABSENT';
  const shown = rows.filter((row) =>
    (view === 'all' || here(row) === (view === 'here')) && (!term || row.name.toLowerCase().includes(term) || row.matric.toLowerCase().includes(term)));
  const list = useShortList(shown);
  const missing = open ? 'Not yet' : 'Absent';
  const views: Array<[View, string, number]> = [
    ['all', 'Everyone', rows.length],
    ['here', 'Signed in', rows.filter(here).length],
    ['absent', missing, rows.filter((row) => !here(row)).length],
  ];

  const mark = async (row: RegisterRow, next: 'PRESENT' | 'ABSENT') => {
    setSaving(row.id);
    await onMark(row, next);
    setSaving(null);
  };

  return (
    <section aria-labelledby="students-heading" className={card}>
      <h2 id="students-heading" className={heading}>Students</h2>
      <div role="group" aria-label="Which students to show" className="mt-4 flex flex-wrap gap-2">
        {views.map(([id, label, count]) => (
          <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)} className={`min-h-12 rounded-full px-5 text-lg font-semibold ${focusRing} ${view === id ? 'bg-text text-background' : 'bg-[var(--sand)] hover:bg-[var(--sand-deep)]'}`}>{label} ({count})</button>
        ))}
      </div>
      <div className="relative mt-4 max-w-lg">
        <Search size={22} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-textMuted" />
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Find a student by name or matric number" placeholder="Name or matric number" className={`${field} !pl-12`} />
      </div>
      {shown.length === 0 ? (
        <p role="status" className="mt-6 text-lg text-textMuted">{rows.length === 0 ? 'No students have registered for this course yet.' : 'No students to show here.'}</p>
      ) : (
        <ul className="mt-4 divide-y divide-outline">
          {list.shown.map((row) => (
            <li key={row.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="break-words text-xl font-semibold leading-snug">{row.name}</p>
                <p className="text-lg text-textMuted">{row.matric || 'No matric number'}{row.time && `, signed in ${clock(row.time)}`}</p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <MarkTag mark={row.mark} waiting={open && row.mark === 'ABSENT'} />
                {row.matric && row.mark !== 'FLAGGED' && (
                  <button
                    type="button"
                    disabled={saving === row.id}
                    onClick={() => mark(row, row.mark === 'PRESENT' ? 'ABSENT' : 'PRESENT')}
                    aria-label={`Mark ${row.name} ${row.mark === 'PRESENT' ? 'absent' : 'present'}`}
                    className={`min-h-12 min-w-[9.5rem] rounded-full border-2 border-[var(--line-strong)] px-4 text-lg font-semibold hover:bg-[var(--sand)] disabled:opacity-60 ${focusRing}`}
                  >
                    {saving === row.id ? 'Saving...' : row.mark === 'PRESENT' ? 'Mark absent' : 'Mark present'}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {list.more}
    </section>
  );
};

export const RegisterPage: React.FC = () => {
  const id = Number(useParams().sessionId);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const now = useNow();
  const session = useSession(id);
  const records = useRecords(id, session.data?.attendee_count);
  const roster = useRoster(session.data?.course);
  const [dialog, setDialog] = useState<'screen' | 'hand' | 'close' | 'delete' | null>(null);
  const [busy, setBusy] = useState(false);
  const live = session.data ? isOpen(session.data, now) : false;
  const rows = useMemo(() => {
    const list = buildRegister(roster.data ?? [], records.data ?? []);
    return live ? [...list].sort((a, b) => (b.time ?? '').localeCompare(a.time ?? '')) : list;
  }, [roster.data, records.data, live]);

  const back = { to: '/dashboard/sessions', label: 'All registers' };
  if (session.isPending) return <Page title="Register" back={back}><Loading label="Opening the register..." /></Page>;
  if (session.isError || !session.data) return <Page title="Register" back={back}><LoadError what="this register" onRetry={() => session.refetch()} /></Page>;

  const data = session.data;
  const open = live;
  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: keys.session(id) }),
    queryClient.invalidateQueries({ queryKey: keys.register(id) }),
    queryClient.invalidateQueries({ queryKey: keys.sessions }),
    queryClient.invalidateQueries({ queryKey: keys.flagged }),
    queryClient.invalidateQueries({ queryKey: keys.report(data.course) }),
  ]);

  const run = async (action: () => Promise<unknown>, done: string, problem: string) => {
    setBusy(true);
    try {
      await action();
      await refresh();
      tell(done);
      setDialog(null);
    } catch {
      tellProblem(problem);
    } finally {
      setBusy(false);
    }
  };

  const addTime = () => {
    const end = new Date(new Date(data.end_time).getTime() + EXTRA_MINUTES * 60000);
    return run(
      () => sessionApi.update(id, { end_time: end.toISOString(), expiry_time: end.toISOString() } as Partial<AttendanceSession>),
      `Students can now sign in until ${clock(end)}.`,
      'The time was not added. Please try again.',
    );
  };

  const share = async () => {
    const url = `${window.location.origin}/check-in/${data.session_code}`;
    const text = `${data.course_code} attendance is open until ${clock(data.end_time)}. Sign in here, or use the code ${data.session_code}:`;
    try {
      if (navigator.share) await navigator.share({ text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        tell('Link copied. Paste it into your class group.');
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') tellProblem('The link could not be shared. Students can still use the code on this page.');
    }
  };

  const mark = async (row: RegisterRow, next: 'PRESENT' | 'ABSENT') => {
    try {
      await dashboardApi.manualMark(id, row.matric, next, row.name);
      await refresh();
      tell(`${row.name} is marked ${next === 'PRESENT' ? 'present' : 'absent'}.`);
    } catch {
      tellProblem(`${row.name} was not changed. Please try again.`);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await sessionApi.delete(id);
      [keys.sessions, keys.flagged, keys.courses, keys.report(data.course)].forEach((queryKey) => void queryClient.invalidateQueries({ queryKey }));
      tell('The register was deleted.');
      navigate('/dashboard/sessions', { replace: true });
    } catch {
      tellProblem('The register was not deleted. Please try again.');
      setBusy(false);
    }
  };

  const total = (wanted: RegisterRow['mark']) => rows.filter((row) => row.mark === wanted).length;
  const signedIn = rows.filter((row) => row.mark !== 'ABSENT').length;
  const ready = records.data && roster.data;

  return (
    <Page
      back={back}
      title={data.course_code || 'Register'}
      intro={open
        ? <>{data.venue_name && `${data.venue_name}. `}Open until <strong className="text-text">{clock(data.end_time)}</strong>, {timeLeft(new Date(data.end_time).getTime() - now)}.</>
        : <>{longDay(data.start_time)}, {clock(data.start_time)}{data.venue_name && `, ${data.venue_name}`}. Sign-in is closed.</>}
    >
      {open && (
        <div className="grid gap-5 xl:grid-cols-[1.1fr_1fr]">
          <section aria-label="Sign-in code" className="rounded-[1.75rem] bg-sungold p-5 text-[#1B1811] sm:p-8">
            <h2 className={`${heading} text-center`}>Students scan this</h2>
            <div className="mt-5"><SignInCode session={data} /></div>
            <button type="button" onClick={() => setDialog('screen')} className={`mt-5 inline-flex min-h-14 w-full items-center justify-center gap-2.5 rounded-full bg-[#1B1811] px-6 text-lg font-semibold text-[#FBF9F4] hover:bg-[#363223] ${focusRing}`}><Maximize2 size={22} aria-hidden="true" />Fill the screen</button>
          </section>

          <div className="flex flex-col gap-5">
            <section aria-label="Students signed in" className={`${card} flex-1`}>
              <p className="font-headline text-7xl font-extrabold leading-none">{data.attendee_count ?? 0}</p>
              <p aria-live="polite" className="mt-2 text-xl font-semibold">signed in{roster.data && roster.data.length > 0 && ` of ${plural(roster.data.length, 'student')}`}</p>
              <p className="mt-1 text-lg text-textMuted">This number and the list below update by themselves.</p>
            </section>
            <section aria-label="What you can do" className={`${card} grid gap-3`}>
              <button type="button" onClick={share} className={quiet}><Share2 size={22} aria-hidden="true" />Send the link to my class</button>
              <button type="button" onClick={() => setDialog('hand')} className={quiet}><UserPlus size={22} aria-hidden="true" />Add a student by hand</button>
              <button type="button" disabled={busy} onClick={addTime} className={quiet}><Plus size={22} aria-hidden="true" />Add {EXTRA_MINUTES} minutes</button>
              <button type="button" onClick={() => setDialog('close')} className={`${strong} mt-2`}>Close attendance</button>
            </section>
          </div>
        </div>
      )}

      {!open && ready && (
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {([['Present', total('PRESENT')], ['Late', total('LATE')], ['To check', total('FLAGGED')], ['Absent', total('ABSENT')]] as const).map(([label, value]) => (
            <div key={label} className={`${card} flex flex-col-reverse`}><dt className="mt-1 text-lg font-semibold">{label}</dt><dd className="font-headline text-5xl font-extrabold leading-none">{value}</dd></div>
          ))}
        </dl>
      )}

      {records.data && <FlaggedCheckIns records={records.data} onSettled={() => void refresh()} />}

      {!open && (
        <div className="flex flex-col gap-x-6 gap-y-3 sm:flex-row sm:items-center">
          <button type="button" onClick={() => setDialog('hand')} className={quiet}><UserPlus size={22} aria-hidden="true" />Add a student by hand</button>
          <Link to={`/dashboard/courses/${data.course}`} className={link}>See all {data.course_code} percentages</Link>
        </div>
      )}

      {records.isError || roster.isError ? <LoadError what="the students" onRetry={() => { void records.refetch(); void roster.refetch(); }} /> : ready ? <StudentList rows={rows} open={open} onMark={mark} /> : <Loading label="Loading students..." />}

      {!open && <button type="button" onClick={() => setDialog('delete')} className={`${danger} w-full sm:w-auto`}>Delete this register</button>}

      <Dialog open={dialog === 'screen' && open} onOpenChange={(next) => setDialog(next ? 'screen' : null)}>
        <DialogContent className="left-0 top-0 flex h-[100dvh] w-screen max-w-none translate-x-0 translate-y-0 flex-col items-center justify-center gap-4 overflow-y-auto rounded-none border-0 bg-sungold p-6 text-[#1B1811] sm:rounded-none [&>button:last-child]:hidden">
          <DialogTitle className="font-headline text-3xl font-bold sm:text-5xl">{data.course_code} attendance</DialogTitle>
          <DialogDescription className="text-xl text-[#1B1811] sm:text-2xl">{data.attendee_count ?? 0} signed in. Closes at {clock(data.end_time)}.</DialogDescription>
          <SignInCode session={data} large />
          <DialogClose className={`inline-flex min-h-14 items-center gap-2 rounded-full bg-[#1B1811] px-7 text-lg font-semibold text-[#FBF9F4] lg:absolute lg:right-6 lg:top-6 ${focusRing}`}><X size={22} aria-hidden="true" />Go back</DialogClose>
        </DialogContent>
      </Dialog>

      <Dialog open={dialog === 'hand'} onOpenChange={(next) => setDialog(next ? 'hand' : null)}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-lg gap-5 overflow-y-auto rounded-[1.75rem] border-0 bg-surface p-6 text-text sm:rounded-[1.75rem] sm:p-8 [&>button:last-child]:hidden">
          <DialogTitle className={heading}>Add a student by hand</DialogTitle>
          <DialogDescription className="text-lg leading-relaxed text-textMuted">Use this when a phone is dead or missing. First check that the student is in the hall.</DialogDescription>
          <AddByHand session={id} onSaved={() => void refresh()} onClose={() => setDialog(null)} />
        </DialogContent>
      </Dialog>

      <Confirm
        open={dialog === 'close'}
        title="Close attendance now?"
        text={`${plural(signedIn, 'student')} signed in so far. After you close, students can no longer sign in, but you can still add or change students by hand.`}
        action="Yes, close it"
        cancel="Keep it open"
        busy={busy}
        onConfirm={() => run(() => sessionApi.end(id), 'Attendance is closed.', 'Attendance is still open. Please try again.')}
        onClose={() => setDialog(null)}
      />
      <Confirm
        open={dialog === 'delete'}
        destructive
        title="Delete this register?"
        text={`This removes the ${data.course_code} class of ${longDay(data.start_time)} and every mark in it. It cannot be brought back.`}
        action="Yes, delete it"
        cancel="Keep it"
        busy={busy}
        onConfirm={remove}
        onClose={() => setDialog(null)}
      />
    </Page>
  );
};
