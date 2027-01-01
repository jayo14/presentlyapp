import React, { useState } from 'react';
import { toast } from 'sonner';
import { attendanceApi, type Attendance } from '../../services/api/attendance';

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
      toast.success(`${record.student_name || 'Student'} marked ${decision === 'accept' ? 'present' : 'absent'}`);
    } catch {
      // the API client already shows the error
    } finally {
      setSaving(null);
    }
  };

  return (
    <section aria-labelledby="flagged-heading" className="rounded-3xl border border-outline bg-surface p-5 text-text sm:p-6">
      <h3 id="flagged-heading" className="font-headline text-lg font-bold">{flagged.length} flagged to settle</h3>
      <p className="mt-1 text-sm text-textMuted">These count as absent until you accept them.</p>
      <ul className="mt-4 divide-y divide-outline">
        {flagged.map((record) => (
          <li key={record.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="font-semibold">{record.student_name} <span className="font-normal text-textMuted">{record.student_matric}</span></p>
              {flagReasons(record.verification_metadata?.flags).map((reason) => (
                <p key={reason} className="mt-0.5 text-sm text-textMuted">{reason}</p>
              ))}
            </div>
            <div className="flex shrink-0 gap-2">
              <button type="button" disabled={saving === record.id} onClick={() => settle(record, 'accept')} className="h-11 rounded-full bg-sungold px-5 text-sm font-semibold text-presently-black disabled:opacity-60">Mark present</button>
              <button type="button" disabled={saving === record.id} onClick={() => settle(record, 'reject')} className="h-11 rounded-full border border-outline px-5 text-sm font-semibold disabled:opacity-60">Mark absent</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};
