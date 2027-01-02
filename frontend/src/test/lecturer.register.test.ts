import { describe, expect, it } from 'vitest';
import { buildRegister, isOpen, sortStudents } from '../../components/Lecturer/data';
import type { Attendance } from '../../services/api/attendance';

const record = (student: string, status: Attendance['status'], name = student) =>
  ({ id: 1, session: 1, student, student_name: name, student_matric: `M-${student}`, status, checked_in_at: '2027-01-02T09:00:00Z', location_verified: true }) as Attendance;

describe('register', () => {
  it('lists registered students who have not signed in as absent', () => {
    const rows = buildRegister([{ id: 'a', name: 'Ada', matric_number: 'M-a' }, { id: 'b', name: 'Bola', matric_number: null }], [record('a', 'LATE')]);
    expect(rows.map(({ name, mark, matric }) => [name, mark, matric])).toEqual([['Ada', 'LATE', 'M-a'], ['Bola', 'ABSENT', '']]);
  });

  it('keeps students who signed in but are no longer registered', () => {
    expect(buildRegister([], [record('z', 'PRESENT', 'Zainab')])[0]).toMatchObject({ name: 'Zainab', mark: 'PRESENT' });
  });

  it('hides the sign-in time of students marked absent', () => {
    expect(buildRegister([], [record('z', 'ABSENT')])[0].time).toBeUndefined();
  });
});

describe('isOpen', () => {
  const now = Date.parse('2027-01-02T10:00:00Z');
  it('is closed once the end time passes, even if nobody closed it', () => {
    expect(isOpen({ is_active: true, end_time: '2027-01-02T09:59:00Z' }, now)).toBe(false);
    expect(isOpen({ is_active: true, end_time: '2027-01-02T10:01:00Z' }, now)).toBe(true);
    expect(isOpen({ is_active: false, end_time: '2027-01-02T10:01:00Z' }, now)).toBe(false);
  });
});

describe('student order', () => {
  const people = [['Bola', 'M/10', 80], ['Ada', 'M/2', 40], ['Chidi', 'M/1', 40]].map(([full_name, matric_number, attendance_rate]) => ({ full_name, matric_number, attendance_rate }) as { full_name: string; matric_number: string; attendance_rate: number });
  const names = (order: Parameters<typeof sortStudents>[1]) => sortStudents(people, order).map(({ full_name }) => full_name);
  it('sorts by attendance, name and matric number', () => {
    expect(names('low')).toEqual(['Ada', 'Chidi', 'Bola']);
    expect(names('high')).toEqual(['Bola', 'Ada', 'Chidi']);
    expect(names('name')).toEqual(['Ada', 'Bola', 'Chidi']);
    expect(names('matric')).toEqual(['Chidi', 'Ada', 'Bola']);
  });
});
