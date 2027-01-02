import React, { useState } from 'react';
import { attendanceApi, type Attendance } from '../../services/api/attendance';
import { heading, plural, primary, quiet, tell } from '../Lecturer/ui';

const REASONS: Array<[RegExp, string]> = [
  [/same phone/i, 'Another student already used this phone for this session.'],
  [/^low accuracy/i, 'The phone was not sure where it was. Common inside thick walls.'],
  [/^outside area/i, 'The phone was outside the hall boundary.'],
  [/jump|unrealistic|drift/i, 'The location moved faster than a person can walk.'],
  [/static gps/i, 'The location never moved at all, which is unusual.'],
  [/venue coordinates/i, 'This hall has no location saved, so distance was not checked.'],
  [/emulator/i, 'This looks like a computer pretending to be a phone.'],
  [/new device/i, 'First check-in from this phone.'],
];

export const flagReasons = (flags: string[] = []): string[] => {
  const reasons = flags.flatMap((flag) => {
    if (/^saved offline/i.test(flag)) return [`${flag}. The time comes from the phone.`];
    const match = REASONS.find(([pattern]) => pattern.test(flag));
    return match ? [match[1]] : [];
  });
  return reasons.length ? [...new Set(reasons)] : ['Several small signals were weak.'];
};

interface FlaggedCheckInsProps {
  records: Attendance[];
  onSettled: (record: Attendance) => void;
}

export const FlaggedCheckIns: React.FC<FlaggedCheckInsProps> = ({ records, onSettled }) => {
  const [saving, setSaving] = useState<number | null>(null);
  const flagged = records.filter((record) => record.status === 'FLAGGED');
  if (!flagged.length) return null;

  const settle = async (record: Attendance, decision: 'accept' | 'reject') => {
    setSaving(record.id);
    try {
      onSettled(await attendanceApi.review(record.id, decision));
      tell(`${record.student_name || 'Student'} marked ${decision === 'accept' ? 'present' : 'absent'}`);
    } catch {
      // the API client already shows the error
    } finally {
      setSaving(null);
    }
  };

  return (
    <section aria-labelledby="flagged-heading" className="rounded-[1.75rem] bg-[var(--warn-soft)] p-5 text-text sm:p-7">
      <h2 id="flagged-heading" className={heading}>{plural(flagged.length, 'student')} to check</h2>
      <p className="mt-2 text-lg leading-relaxed">Were these students in the hall? They count as absent until you decide.</p>
      <ul className="mt-5 space-y-3">
        {flagged.map((record) => (
          <li key={record.id} className="flex flex-col gap-4 rounded-3xl bg-surface p-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <p className="break-words text-xl font-semibold leading-snug">{record.student_name}</p>
              <p className="text-lg text-textMuted">{record.student_matric}</p>
              {flagReasons(record.verification_metadata?.flags).map((reason) => <p key={reason} className="mt-1 text-lg leading-snug">{reason}</p>)}
            </div>
            <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
              <button type="button" disabled={saving === record.id} aria-label={`Yes, mark ${record.student_name} present`} onClick={() => settle(record, 'accept')} className={primary}>Yes, present</button>
              <button type="button" disabled={saving === record.id} aria-label={`No, mark ${record.student_name} absent`} onClick={() => settle(record, 'reject')} className={quiet}>No, absent</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};
