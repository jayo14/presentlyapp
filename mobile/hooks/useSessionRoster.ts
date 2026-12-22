import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { toRows } from '@/utils/schedule';

export function useSessionRoster(sessionId: string, refetchInterval = 10000) {
  const session = useQuery({
    queryKey: ['session', sessionId],
    queryFn: () => api.sessions.get(sessionId) as Promise<any>,
    refetchInterval: (query) => (query.state.data?.is_active ? refetchInterval : false),
  });
  const active = !!session.data?.is_active;
  const checkIns = useQuery({
    queryKey: ['lecturer', 'checkins', sessionId],
    queryFn: async () => toRows(await api.attendances.list({ session: sessionId })),
    refetchInterval: active ? refetchInterval : false,
  });
  const courseId = session.data?.course;
  const students = useQuery({
    queryKey: ['lecturer', 'students', String(courseId)],
    queryFn: async () => ((await api.courses.getEnrolledStudents(String(courseId))) as any)?.students ?? [],
    enabled: !!courseId,
  });
  const present = new Set((checkIns.data ?? []).map((c: any) => String(c.student)));
  const absent = (students.data ?? []).filter((s: any) => !present.has(String(s.id)));
  return {
    session,
    checkIns,
    students,
    absent,
    presentCount: session.data?.attendee_count ?? 0,
    totalCount: students.data?.length ?? 0,
  };
}
