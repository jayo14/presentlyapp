import { useQueries, useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { toRows } from '@/utils/schedule';

export const useLecturerCourses = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['lecturer', user?.id, 'courses'],
    queryFn: async () => toRows(await api.courses.list()),
  });
};

export const useLecturerSessions = (refetchInterval?: number) => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['lecturer', user?.id, 'sessions'],
    queryFn: async () => toRows(await api.sessions.list()),
    refetchInterval,
  });
};

export const useVenues = () =>
  useQuery({
    queryKey: ['venues'],
    queryFn: async () => toRows(await api.venues.list()),
  });

export const useCourseReports = (courses: any[]) =>
  useQueries({
    queries: courses.map((c) => ({
      queryKey: ['lecturer', 'report', String(c.id)],
      queryFn: () => api.analytics.getCourseAttendance(String(c.id)) as Promise<any>,
    })),
  });

export const useCheckIns = (sessionId?: string, refetchInterval?: number) =>
  useQuery({
    queryKey: ['lecturer', 'checkins', sessionId],
    queryFn: async () => toRows(await api.attendances.list({ session: sessionId })),
    enabled: !!sessionId,
    refetchInterval,
  });
