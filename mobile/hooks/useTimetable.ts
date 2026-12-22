import { useQuery } from '@tanstack/react-query';
import { api } from '@/services/api';
import { useAuth } from '@/contexts/AuthContext';
import { mapTimetable, toRows } from '@/utils/schedule';

export function useTimetable() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['timetable', user?.id],
    queryFn: async () => toRows(await api.timetables.list()).map(mapTimetable),
    enabled: !!user,
  });
}
