export const WEEKDAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'] as const;

export type TimetableEntry = {
  id: string;
  day: string;
  start: string;
  end: string;
  courseId: string;
  code: string;
  title: string;
  venue: string;
};

export type ClassStatus = 'Attended' | 'Live' | 'Next' | null;

export const toRows = (data: any): any[] => data?.results ?? (Array.isArray(data) ? data : []);

export const mapTimetable = (item: any): TimetableEntry => ({
  id: String(item.id),
  day: String(item.day_of_week || '').toUpperCase(),
  start: String(item.start_time || '').slice(0, 5),
  end: String(item.end_time || '').slice(0, 5),
  courseId: String(item.course_details?.id ?? item.course ?? ''),
  code: item.course_details?.code || '',
  title: item.course_details?.title || '',
  venue: item.venue_details?.name || '',
});

export const dayKey = (date: Date) => WEEKDAYS[date.getDay()];

export const clockOf = (date: Date) =>
  `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

export const classesOn = (entries: TimetableEntry[], date: Date) =>
  entries.filter((e) => e.day === dayKey(date)).sort((a, b) => a.start.localeCompare(b.start));

export function nextClass(entries: TimetableEntry[], now: Date): { entry: TimetableEntry; daysAway: number } | null {
  for (let daysAway = 0; daysAway <= 7; daysAway++) {
    const date = new Date(now);
    date.setDate(date.getDate() + daysAway);
    const entry = classesOn(entries, date).find((e) => daysAway > 0 || e.start > clockOf(now));
    if (entry) return { entry, daysAway };
  }
  return null;
}

export function classStatuses(
  entries: TimetableEntry[],
  now: Date,
  liveCodes: string[],
  attended: { courseCode: string; timestamp: string }[]
): ClassStatus[] {
  const today = now.toDateString();
  const done = new Set(
    attended.filter((a) => new Date(a.timestamp).toDateString() === today).map((a) => a.courseCode)
  );
  let nextTaken = false;
  return entries.map((e) => {
    if (done.has(e.code)) return 'Attended';
    if (liveCodes.includes(e.code) && e.start <= clockOf(now) && e.end >= clockOf(now)) return 'Live';
    if (!nextTaken && e.start > clockOf(now)) {
      nextTaken = true;
      return 'Next';
    }
    return null;
  });
}

export const maskEmail = (email: string) => {
  const [name, domain] = email.split('@');
  return domain ? `${name.slice(0, 2)}***@${domain}` : email;
};
