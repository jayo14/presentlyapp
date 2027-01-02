import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BarChart3, Check, Download, Lock, Search, TrendingDown } from 'lucide-react';
import { useCurrentPlan } from '../../hooks/useBilling';
import { dashboardApi } from '../../services/api/dashboard';
import { Dropdown } from '../Dropdown';
import { ClassRepSection } from './ClassRepSection';
import { sortStudents, useCourses, useReport, useSessions, type StudentOrder } from './data';
import { LoadError, Loading, Page, card, field, focusRing, heading, link, longDay, plural, primary, quiet, tell, tellProblem, useShortList } from './ui';

const FORMATS = [
  { id: 'excel', label: 'Excel', file: 'xlsx' },
  { id: 'pdf', label: 'PDF, for printing', file: 'pdf' },
  { id: 'csv', label: 'CSV', file: 'csv' },
] as const;

const DownloadRegister: React.FC<{ course: number; code: string }> = ({ course, code }) => {
  const [busy, setBusy] = useState<string | null>(null);

  const download = async ({ id, file }: (typeof FORMATS)[number]) => {
    setBusy(id);
    try {
      const url = URL.createObjectURL(await dashboardApi.exportAttendance(id, course));
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${code.replace(/\s+/g, '-')}-register.${file}`;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
      tell('The register is in your downloads.');
    } catch {
      tellProblem('The register did not download. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <section aria-labelledby="download-heading" className={card}>
      <h2 id="download-heading" className={heading}>Download the register</h2>
      <p className="mt-2 text-lg leading-relaxed text-textMuted">Late students and students you have not checked yet count as absent in the file.</p>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {FORMATS.map((format) => (
          <button key={format.id} type="button" disabled={busy !== null} onClick={() => download(format)} className={quiet}><Download size={22} aria-hidden="true" />{busy === format.id ? 'Preparing...' : format.label}</button>
        ))}
      </div>
    </section>
  );
};

const ORDERS: Array<[StudentOrder, string]> = [
  ['low', 'Lowest attendance first'],
  ['high', 'Highest attendance first'],
  ['name', 'Name, A to Z'],
  ['matric', 'Matric number'],
];

const Turnout: React.FC<{ course: number; registered: number; average: number }> = ({ course, registered, average }) => {
  const sessions = useSessions(course);
  const recent = (sessions.data?.pages[0].results ?? []).slice(0, 6);
  if (recent.length === 0) return null;

  return (
    <section aria-labelledby="turnout-heading" className={card}>
      <h2 id="turnout-heading" className={heading}>How full were your classes?</h2>
      <p className="mt-2 text-lg text-textMuted">On average, each student was present for {Number(average.toFixed(1))}% of classes. These are your latest {recent.length === 1 ? 'class' : `${recent.length} classes`}.</p>
      <ul className="mt-5 space-y-4">
        {recent.map((session) => {
          const count = session.attendee_count ?? 0;
          const share = registered ? Math.min(100, Math.round((count / registered) * 100)) : 0;
          return (
            <li key={session.id}>
              <Link to={`/dashboard/sessions/${session.id}`} className={`block rounded-2xl p-2 hover:bg-[var(--sand)] ${focusRing}`}>
                <span className="flex flex-wrap items-baseline justify-between gap-x-4 text-lg"><span className="font-semibold">{longDay(session.start_time)}</span><span>{count} of {registered} signed in</span></span>
                <span aria-hidden="true" className="mt-2 block h-4 overflow-hidden rounded-full bg-[var(--sand-deep)]"><span className="block h-full rounded-full bg-text" style={{ width: `${share}%` }} /></span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

const ProFeatures: React.FC = () => (
  <section aria-labelledby="pro-features" className={`${card} border-2 border-dashed border-[var(--line-strong)]`}>
    <h2 id="pro-features" className={`${heading} flex items-center gap-3`}><Lock size={26} aria-hidden="true" className="shrink-0" />With Lecturer Pro</h2>
    <ul className="mt-4 space-y-3 text-lg leading-snug">
      <li className="flex gap-3"><Download size={24} aria-hidden="true" className="shrink-0" />Download this register as Excel, PDF or CSV</li>
      <li className="flex gap-3"><BarChart3 size={24} aria-hidden="true" className="shrink-0" />See how full each class was, and the average attendance</li>
    </ul>
    <Link to="/dashboard/billing" className={`${quiet} mt-6`}>See Lecturer Pro</Link>
  </section>
);

export const CoursePage: React.FC = () => {
  const id = Number(useParams().courseId);
  const courses = useCourses();
  const report = useReport(id);
  const plan = useCurrentPlan();
  const paid = Boolean(report.data?.paid_features || plan.data?.plan);
  const [order, setOrder] = useState<StudentOrder>('low');
  const [belowOnly, setBelowOnly] = useState(false);
  const [search, setSearch] = useState('');
  const limit = report.data?.benchmark ?? 75;
  const students = report.data?.students ?? [];
  const below = students.filter(({ attendance_rate }) => attendance_rate < limit);
  const term = search.trim().toLowerCase();
  const list = useShortList(sortStudents(belowOnly ? below : students, order).filter(({ full_name, matric_number }) => !term || full_name.toLowerCase().includes(term) || matric_number.toLowerCase().includes(term)));
  const course = courses.data?.find((item) => item.id === id);
  const back = { to: '/dashboard/courses', label: 'My courses' };

  if (courses.isPending) return <Page title="Course" back={back}><Loading label="Opening the course..." /></Page>;
  if (courses.isError) return <Page title="Course" back={back}><LoadError what="this course" onRetry={() => courses.refetch()} /></Page>;
  if (!course) return <Page title="We could not find that course" back={back}><p className="text-lg">Go back to your courses and choose one from the list.</p></Page>;

  const held = report.data?.total_sessions ?? 0;

  return (
    <Page
      back={back}
      title={course.code}
      intro={<>{course.title}. {plural(course.enrolled_students_count ?? 0, 'student')}, {plural(course.total_sessions ?? 0, 'class', 'classes')} held.</>}
      actions={course.is_active && <Link to={`/dashboard/sessions/new?course=${id}`} className={primary}>Take attendance</Link>}
    >
      <div className="flex flex-wrap gap-x-8 gap-y-1">
        <Link to={`/dashboard/sessions?course=${id}`} className={link}>See each class</Link>
        <Link to={`/dashboard/courses/${id}/edit`} className={link}>Change course details</Link>
      </div>

      {report.isPending ? <Loading label="Adding up attendance..." /> : report.isError ? <LoadError what="the students" onRetry={() => report.refetch()} /> : held === 0 ? (
        <div className={card}>
          <h2 className={heading}>No classes yet</h2>
          <p className="mt-2 text-lg text-textMuted">Take attendance once, and each student’s percentage appears here.</p>
        </div>
      ) : (
        <>
          <section aria-labelledby="students-heading" className={card}>
            <h2 id="students-heading" className={heading}>{below.length === 0 ? `Everyone is at ${limit}% or above` : `${plural(below.length, 'student')} below ${limit}%`}</h2>
            <p className="mt-2 text-lg text-textMuted">Only classes marked present count. Your department decides who may sit the exam.</p>
            <div role="group" aria-label="Which students to show" className="mt-5 flex flex-wrap gap-2">
              {([[false, `Everyone (${students.length})`], [true, `Below ${limit}% (${below.length})`]] as const).map(([value, label]) => (
                <button key={label} type="button" aria-pressed={belowOnly === value} onClick={() => setBelowOnly(value)} className={`min-h-12 rounded-full px-5 text-lg font-semibold ${focusRing} ${belowOnly === value ? 'bg-text text-background' : 'bg-[var(--sand)] hover:bg-[var(--sand-deep)]'}`}>{label}</button>
              ))}
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="student-search" className="mb-2 block text-lg font-semibold">Find a student</label>
                <div className="relative">
                  <Search size={22} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-textMuted" />
                  <input id="student-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name or matric number" className={`${field} !pl-12`} />
                </div>
              </div>
              <div>
                <label htmlFor="student-order" className="mb-2 block text-lg font-semibold">Order</label>
                <Dropdown id="student-order" value={order} onChange={(value) => setOrder(value as StudentOrder)} options={ORDERS.map(([value, label]) => ({ value, label }))} />
              </div>
            </div>
            {list.shown.length === 0 ? <p role="status" className="mt-6 text-lg text-textMuted">No students to show here.</p> : (
              <ul className="mt-4 divide-y divide-outline">
                {list.shown.map((student) => {
                  const ok = student.attendance_rate >= limit;
                  return (
                    <li key={student.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-4">
                      <div className="min-w-[min(11rem,100%)] flex-1">
                        <p className="break-words text-xl font-semibold leading-snug">{student.full_name}</p>
                        <p className="text-lg text-textMuted">{student.matric_number}</p>
                        <p className="text-lg text-textMuted">Present in {student.sessions_attended} of {student.total_sessions}</p>
                      </div>
                      <p className={`flex shrink-0 items-center gap-2 rounded-2xl px-4 py-2 font-headline text-2xl font-bold ${ok ? 'bg-[var(--good-soft)] text-[var(--good)]' : 'bg-[var(--bad-soft)] text-[var(--bad)]'}`}>
                        {ok ? <Check size={22} aria-hidden="true" /> : <TrendingDown size={22} aria-hidden="true" />}{Number(student.attendance_rate.toFixed(1))}%<span className="sr-only">{ok ? 'high enough' : 'too low'}</span>
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
            {list.more}
          </section>
          {paid ? (
            <>
              <DownloadRegister course={id} code={course.code} />
              <Turnout course={id} registered={course.enrolled_students_count ?? 0} average={report.data?.avg_attendance ?? 0} />
            </>
          ) : !plan.isPending && <ProFeatures />}
        </>
      )}
      <ClassRepSection course={id} code={course.code} />
    </Page>
  );
};
