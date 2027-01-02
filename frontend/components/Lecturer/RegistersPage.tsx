import React, { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Dropdown } from '../Dropdown';
import { isOpen, useCourses, useFlagged, useSessions } from './data';
import { RegisterLink } from './HomePage';
import { LoadError, Loading, Page, card, heading, primary, quiet, useNow } from './ui';

export const RegistersPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const course = Number(params.get('course')) || undefined;
  const now = useNow(30000);
  const courses = useCourses();
  const sessions = useSessions(course);
  const flagged = useFlagged();
  const list = sessions.data?.pages.flatMap(({ results }) => results) ?? [];

  const counts = useMemo(() => {
    const map = new Map<number, number>();
    for (const { session } of flagged.data ?? []) map.set(session, (map.get(session) ?? 0) + 1);
    return map;
  }, [flagged.data]);

  return (
    <Page title="Registers" intro="Every class you have taken attendance for, newest first.">
      {(courses.data?.length ?? 0) > 1 && (
        <div className="max-w-md">
          <label htmlFor="register-course" className="mb-2 block text-lg font-semibold">Show</label>
          <Dropdown
            id="register-course"
            value={course ? String(course) : ''}
            onChange={(value) => setParams(value ? { course: value } : {})}
            options={[{ value: '', label: 'All my courses' }, ...(courses.data ?? []).map(({ id, code, title }) => ({ value: String(id), label: `${code}, ${title}` }))]}
          />
        </div>
      )}

      {sessions.isPending ? <Loading label="Loading your registers..." /> : sessions.isError ? <LoadError what="your registers" onRetry={() => sessions.refetch()} /> : list.length === 0 ? (
        <div className={card}>
          <h2 className={heading}>No registers yet</h2>
          <p className="mt-2 text-lg text-textMuted">A register appears here after you take attendance.</p>
          <Link to="/dashboard/sessions/new" className={`${primary} mt-6`}>Take attendance</Link>
        </div>
      ) : (
        <>
          <ul className="space-y-3">
            {list.map((session) => <li key={session.id}><RegisterLink session={session} flagged={counts.get(session.id)} open={isOpen(session, now)} /></li>)}
          </ul>
          {sessions.hasNextPage && (
            <button type="button" disabled={sessions.isFetchingNextPage} onClick={() => sessions.fetchNextPage()} className={`${quiet} w-full sm:w-auto`}>
              {sessions.isFetchingNextPage ? 'Loading...' : 'Show older registers'}
            </button>
          )}
        </>
      )}
    </Page>
  );
};
