import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import apiClient from '../../services/api/client';
import { analyticsApi } from '../../services/api/analytics';
import { sessionApi, type Attendance, type AttendanceSession } from '../../services/api/attendance';
import { coursesApi } from '../../services/api/courses';
import { getAllPages } from '../../services/api/institutions';
import { studentApi } from '../../services/api/student';
import { venueApi } from '../../services/api/venues';
import type { Course } from '../../types';
import type { Mark } from './ui';

export type LecturerCourse = Course & { total_sessions?: number };

export interface RosterStudent {
  id: string;
  name: string;
  matric_number: string | null;
}

export interface RegisterRow {
  id: string;
  name: string;
  matric: string;
  mark: Mark;
  time?: string;
}

export const keys = {
  all: ['lecturer'] as const,
  courses: ['lecturer', 'courses'] as const,
  sessions: ['lecturer', 'sessions'] as const,
  flagged: ['lecturer', 'flagged'] as const,
  session: (id: number) => ['lecturer', 'session', id] as const,
  register: (id: number) => ['lecturer', 'register', id] as const,
  report: (id: number) => ['lecturer', 'report', id] as const,
};

export const isOpen = (session: Pick<AttendanceSession, 'is_active' | 'end_time'>, now = Date.now()) =>
  session.is_active && new Date(session.end_time).getTime() > now;

export const buildRegister = (roster: RosterStudent[], records: Attendance[]): RegisterRow[] => {
  const byStudent = new Map(records.map((record) => [String(record.student), record]));
  const registered = new Set(roster.map(({ id }) => id));
  const row = (id: string, name: string, matric: string, record?: Attendance): RegisterRow => ({
    id, name, matric, mark: record?.status ?? 'ABSENT', time: record && record.status !== 'ABSENT' ? record.checked_in_at : undefined,
  });
  return [
    ...roster.map(({ id, name, matric_number }) => row(id, name, matric_number ?? '', byStudent.get(id))),
    ...records
      .filter((record) => !registered.has(String(record.student)))
      .map((record) => row(String(record.student), record.student_name || 'Unnamed student', record.student_matric ?? '', record)),
  ].sort((a, b) => a.name.localeCompare(b.name));
};

export const useCourses = () =>
  useQuery({ queryKey: keys.courses, queryFn: () => coursesApi.getAllCourses() as Promise<LecturerCourse[]>, refetchOnMount: 'always' });

interface SessionPage { results: AttendanceSession[]; next: string | null }

export const useSessions = (course?: number) =>
  useInfiniteQuery({
    queryKey: [...keys.sessions, course ?? 'all'],
    initialPageParam: 1,
    queryFn: async ({ pageParam }): Promise<SessionPage> => {
      const { data } = await apiClient.get('/sessions/', { params: { page: pageParam, ...(course ? { course } : {}) } });
      return Array.isArray(data) ? { results: data, next: null } : data;
    },
    getNextPageParam: (last, pages) => (last.next ? pages.length + 1 : undefined),
    refetchOnMount: 'always',
  });

export const useFlagged = () =>
  useQuery({
    queryKey: keys.flagged,
    queryFn: async () => {
      const items: Attendance[] = [];
      for (let page = 1; ; page += 1) {
        const { data } = await apiClient.get('/attendances/', { params: { status: 'FLAGGED', page } });
        if (Array.isArray(data)) return data as Attendance[];
        items.push(...data.results);
        if (!data.next) return items;
      }
    },
    refetchOnMount: 'always',
  });

export const useSession = (id: number) =>
  useQuery({
    queryKey: keys.session(id),
    queryFn: () => sessionApi.getById(id),
    refetchOnMount: 'always',
    refetchInterval: ({ state }) => (state.data && isOpen(state.data) ? 8000 : false),
  });

export const useRecords = (id: number, count?: number) =>
  useQuery({
    queryKey: [...keys.register(id), count],
    queryFn: () => getAllPages<Attendance>('/attendances/', { session: id }),
    enabled: count !== undefined,
    placeholderData: keepPreviousData,
    refetchOnMount: 'always',
  });

export const useRoster = (course?: number) =>
  useQuery({
    queryKey: ['lecturer', 'roster', course],
    queryFn: async (): Promise<RosterStudent[]> => (await apiClient.get(`/courses/${course}/enrolled_students/`)).data.students,
    enabled: course !== undefined,
    refetchOnMount: 'always',
  });

export const useReport = (course: number) =>
  useQuery({ queryKey: keys.report(course), queryFn: () => analyticsApi.getCourseAttendance(course), refetchOnMount: 'always' });

export const useVenues = () => useQuery({ queryKey: ['venues'], queryFn: () => venueApi.getAll() });

export const useTimetable = () => useQuery({ queryKey: ['lecturer', 'timetable'], queryFn: studentApi.getTimetable });
