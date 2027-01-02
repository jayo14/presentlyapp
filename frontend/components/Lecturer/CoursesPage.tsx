import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Plus } from 'lucide-react';
import { useCanCreateCourse } from '../../hooks/useBilling';
import { useCourses } from './data';
import { LoadError, Loading, Page, card, focusRing, heading, plural, primary } from './ui';

export const CoursesPage: React.FC = () => {
  const { data: courses, isPending, isError, refetch } = useCourses();
  const activeCount = courses?.filter(({ is_active }) => is_active).length ?? 0;
  const { allowed, reason } = useCanCreateCourse(activeCount);

  return (
    <Page
      title="My courses"
      intro="Open a course to see each student’s attendance or download the register."
      actions={courses && courses.length > 0 && allowed && <Link to="/dashboard/courses/new" className={primary}><Plus size={22} aria-hidden="true" />Add a course</Link>}
    >
      {isPending ? <Loading label="Loading your courses..." /> : isError ? <LoadError what="your courses" onRetry={() => refetch()} /> : courses.length === 0 ? (
        <div className={card}>
          <h2 className={heading}>Add your first course</h2>
          <p className="mt-2 text-lg text-textMuted">Students can then register for it and sign in to your classes.</p>
          <Link to="/dashboard/courses/new" className={`${primary} mt-6`}>Add my course</Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {courses.map((course) => (
            <li key={course.id}>
              <Link to={`/dashboard/courses/${course.id}`} className={`flex min-h-24 items-center gap-4 rounded-3xl bg-surface px-5 py-5 transition-colors hover:bg-[var(--sand)] sm:px-7 ${focusRing}`}>
                <span className="min-w-0 flex-1">
                  <span className="block font-headline text-2xl font-bold">{course.code}</span>
                  <span className="block text-lg leading-snug">{course.title}</span>
                  <span className="mt-1 block text-lg text-textMuted">{plural(course.enrolled_students_count ?? 0, 'student')}, {plural(course.total_sessions ?? 0, 'class', 'classes')} held{!course.is_active && '. Not teaching now'}</span>
                </span>
                <ChevronRight size={28} aria-hidden="true" className="shrink-0" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {courses && courses.length > 0 && !allowed && (
        <div className={card}>
          <h2 className={heading}>Teaching more than one course?</h2>
          <p className="mt-2 text-lg text-textMuted">{reason}</p>
          <Link to="/dashboard/billing" className={`${primary} mt-5`}>See Lecturer Pro</Link>
        </div>
      )}
    </Page>
  );
};
