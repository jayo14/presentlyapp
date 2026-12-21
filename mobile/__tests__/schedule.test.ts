import { classStatuses, classesOn, mapTimetable, nextClass } from '../utils/schedule';

const entry = (code: string, day: string, start: string, end: string) =>
  mapTimetable({
    id: code,
    day_of_week: day,
    start_time: `${start}:00`,
    end_time: `${end}:00`,
    course_details: { id: 1, code, title: code },
  });

const friday = (clock: string) => new Date(`2026-12-11T${clock}:00`);

const week = [
  entry('MTH 201', 'FRIDAY', '12:00', '13:30'),
  entry('GST 212', 'FRIDAY', '08:00', '09:30'),
  entry('CSC 301', 'FRIDAY', '10:00', '11:30'),
  entry('PHY 101', 'MONDAY', '09:00', '10:00'),
];

describe('schedule', () => {
  it('lists a day in start order', () => {
    expect(classesOn(week, friday('07:00')).map((e) => e.code)).toEqual(['GST 212', 'CSC 301', 'MTH 201']);
  });

  it('finds the next class today, then on a later day', () => {
    expect(nextClass(week, friday('10:15'))?.entry.code).toBe('MTH 201');
    expect(nextClass(week, friday('14:00'))).toMatchObject({ daysAway: 3, entry: { code: 'PHY 101' } });
    expect(nextClass([], friday('14:00'))).toBeNull();
  });

  it('marks attended, live and next classes', () => {
    const today = classesOn(week, friday('10:15'));
    expect(
      classStatuses(today, friday('10:15'), ['CSC 301'], [{ courseCode: 'GST 212', timestamp: '2026-12-11T08:05:00' }])
    ).toEqual(['Attended', 'Live', 'Next']);
  });
});
