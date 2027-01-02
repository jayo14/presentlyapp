import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCurrentUser } from '../../hooks/useAuth';
import { coursesApi } from '../../services/api/courses';
import { institutionsApi } from '../../services/api/institutions';
import { keys, useCourses } from './data';
import { LoadError, Loading, Page, card, field, focusRing, primary, quiet, tell } from './ui';

const LEVELS = ['100', '200', '300', '400', '500'];

const Label: React.FC<{ htmlFor: string; children: React.ReactNode }> = ({ htmlFor, children }) => <label htmlFor={htmlFor} className="mb-2 block text-lg font-semibold">{children}</label>;
const Problem: React.FC<{ id: string; text?: string }> = ({ id, text }) => (text ? <p id={id} className="mt-2 text-lg font-semibold text-[var(--bad)]">{text}</p> : null);

export const CourseFormPage: React.FC = () => {
  const { courseId } = useParams();
  const id = courseId ? Number(courseId) : null;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: user } = useCurrentUser();
  const courses = useCourses();
  const course = courses.data?.find((item) => item.id === id);
  const institution = user?.institution;
  const departments = useQuery({
    queryKey: ['departments', { institution }],
    queryFn: () => institutionsApi.getDepartmentsByInstitution(institution!),
    enabled: Boolean(institution),
  });

  const [form, setForm] = useState({ code: '', title: '', level: '', semester: '', credit_units: 3, is_active: true, department: [] as number[] });
  const [filled, setFilled] = useState(false);
  const [search, setSearch] = useState('');
  const [errors, setErrors] = useState<{ code?: string; title?: string; department?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (filled) return;
    if (id && course) {
      setForm({
        code: course.code, title: course.title, level: course.level ?? '', semester: course.semester ?? '',
        credit_units: course.credit_units, is_active: course.is_active, department: course.department ?? [],
      });
      setFilled(true);
    } else if (!id && user) {
      const own = Number(user.department);
      if (user.department && Number.isFinite(own)) setForm((prev) => ({ ...prev, department: [own] }));
      setFilled(true);
    }
  }, [id, course, user, filled]);

  const set = (change: Partial<typeof form>) => setForm((prev) => ({ ...prev, ...change }));
  const list = Array.isArray(departments.data) ? departments.data : [];
  const term = search.trim().toLowerCase();
  const visible = list.filter((item) => form.department.includes(item.id) || (term ? `${item.name} ${item.code}`.toLowerCase().includes(term) : list.length <= 8));
  const back = id ? { to: `/dashboard/courses/${id}`, label: course?.code ?? 'Course' } : { to: '/dashboard/courses', label: 'My courses' };
  const title = id ? 'Change course details' : 'Add a course';

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const found = {
      code: form.code.trim() ? undefined : 'Enter the course code.',
      title: form.title.trim() ? undefined : 'Enter the course title.',
      department: form.department.length ? undefined : 'Choose at least one department.',
    };
    setErrors(found);
    const first = (['code', 'title', 'department'] as const).find((key) => found[key]);
    if (first) {
      document.getElementById(`course-${first}`)?.focus();
      return;
    }
    setSaving(true);
    try {
      const body = { ...form, code: form.code.trim().toUpperCase(), title: form.title.trim() };
      const saved = id ? await coursesApi.updateCourse(id, body) : await coursesApi.createCourse(body);
      await queryClient.invalidateQueries({ queryKey: keys.courses });
      tell(id ? `${saved.code} is updated.` : `${saved.code} is added. Ask your students to register for it on Presently.`);
      navigate(`/dashboard/courses/${saved.id}`, { replace: true });
    } catch (err: any) {
      const reply = err?.response?.data;
      const reason = reply?.error ?? reply?.code ?? reply?.detail;
      setErrors({ form: (Array.isArray(reason) ? reason[0] : reason) || 'The course was not saved. Check your internet connection and try again.' });
      setSaving(false);
    }
  };

  if (!filled || (institution && departments.isPending)) {
    return <Page title={title} back={back}>{courses.isError ? <LoadError what="this course" onRetry={() => courses.refetch()} /> : <Loading label="Loading..." />}</Page>;
  }

  return (
    <Page title={title} back={back}>
      <form onSubmit={submit} noValidate className={`${card} max-w-3xl space-y-7`}>
        <div>
          <Label htmlFor="course-code">Course code</Label>
          <input id="course-code" value={form.code} onChange={(event) => set({ code: event.target.value })} autoCapitalize="characters" autoComplete="off" placeholder="CSC 301" aria-invalid={Boolean(errors.code)} aria-describedby={errors.code ? 'code-problem' : undefined} className={field} />
          <Problem id="code-problem" text={errors.code} />
        </div>
        <div>
          <Label htmlFor="course-title">Course title</Label>
          <input id="course-title" value={form.title} onChange={(event) => set({ title: event.target.value })} autoComplete="off" placeholder="Operating Systems" aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? 'title-problem' : undefined} className={field} />
          <Problem id="title-problem" text={errors.title} />
        </div>

        <fieldset id="course-department" tabIndex={-1} aria-describedby={errors.department ? 'department-problem' : undefined} className="outline-none">
          <legend className="mb-2 text-lg font-semibold">Which departments take it?</legend>
          {list.length > 8 && <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Find a department" placeholder="Type a department name to add it" className={`${field} mb-3`} />}
          <div className="grid gap-2 sm:grid-cols-2">
            {visible.map((item) => {
              const on = form.department.includes(item.id);
              return (
                <label key={item.id} className={`flex min-h-14 cursor-pointer items-center gap-4 rounded-2xl border-2 px-4 py-2 text-lg leading-snug focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-text ${on ? 'border-[#1B1811] bg-sungold text-[#1B1811]' : 'border-[var(--line-strong)]'}`}>
                  <input type="checkbox" checked={on} onChange={() => set({ department: on ? form.department.filter((value) => value !== item.id) : [...form.department, item.id] })} className="h-6 !min-h-0 w-6 !min-w-0 shrink-0 accent-[#1B1811] outline-none" />
                  {item.name}
                </label>
              );
            })}
          </div>
          {list.length === 0 && <p className="text-lg text-textMuted">We could not find your university’s departments. Email support@getpresently.com.ng for help.</p>}
          {term && visible.length === form.department.length && <p role="status" className="mt-3 text-lg text-textMuted">No other department matches that name.</p>}
          <Problem id="department-problem" text={errors.department} />
        </fieldset>

        <div className="grid gap-6 sm:grid-cols-3">
          <div>
            <Label htmlFor="course-level">Level</Label>
            <select id="course-level" value={form.level} onChange={(event) => set({ level: event.target.value })} className={field}>
              <option value="">Any level</option>
              {[...new Set([...LEVELS, ...(form.level ? [form.level] : [])])].map((level) => <option key={level} value={level}>{level} level</option>)}
            </select>
          </div>
          <div>
            <Label htmlFor="course-semester">Semester</Label>
            <select id="course-semester" value={form.semester} onChange={(event) => set({ semester: event.target.value })} className={field}>
              <option value="">Not set</option><option value="FIRST">First</option><option value="SECOND">Second</option>
            </select>
          </div>
          <div>
            <Label htmlFor="course-units">Units</Label>
            <select id="course-units" value={form.credit_units} onChange={(event) => set({ credit_units: Number(event.target.value) })} className={field}>
              {[...new Set([1, 2, 3, 4, 5, 6, form.credit_units])].sort((a, b) => a - b).map((units) => <option key={units} value={units}>{units}</option>)}
            </select>
          </div>
        </div>

        {id && (
          <label className={`flex min-h-14 cursor-pointer items-center gap-4 rounded-2xl bg-[var(--sand)] px-4 py-3 text-lg ${focusRing}`}>
            <input type="checkbox" checked={form.is_active} onChange={(event) => set({ is_active: event.target.checked })} className="h-6 !min-h-0 w-6 !min-w-0 shrink-0 accent-[#1B1811]" />
            <span><span className="block font-semibold">I am teaching this course now</span>Untick it to hide the course from students. Old registers stay.</span>
          </label>
        )}

        {errors.form && <p role="alert" className="text-lg font-semibold text-[var(--bad)]">{errors.form}</p>}
        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="submit" disabled={saving} className={primary}>{saving ? 'Saving...' : id ? 'Save changes' : 'Add course'}</button>
          <Link to={back.to} className={quiet}>Cancel</Link>
        </div>
      </form>
    </Page>
  );
};
