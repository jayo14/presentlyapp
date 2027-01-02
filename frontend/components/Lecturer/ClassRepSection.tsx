import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Search, UserPlus } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import apiClient from '../../services/api/client';
import { keys, useReps, useRoster } from './data';
import { Confirm, LoadError, Loading, card, field, focusRing, heading, quiet, tell, tellProblem } from './ui';

const SHOWN = 30;

export const ClassRepSection: React.FC<{ course: number; code: string }> = ({ course, code }) => {
  const queryClient = useQueryClient();
  const reps = useReps(course);
  const roster = useRoster(course);
  const [choosing, setChoosing] = useState(false);
  const [removing, setRemoving] = useState<{ user: string; user_name: string } | null>(null);
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);

  const term = search.trim().toLowerCase();
  const current = new Set(reps.data?.map(({ user }) => String(user)));
  const students = (roster.data ?? [])
    .filter(({ id, name, matric_number }) => !current.has(id) && (!term || `${name} ${matric_number ?? ''}`.toLowerCase().includes(term)))
    .sort((a, b) => a.name.localeCompare(b.name));

  const run = async (action: () => Promise<unknown>, done: string, problem: string) => {
    setBusy(true);
    try {
      await action();
      await queryClient.invalidateQueries({ queryKey: keys.reps(course) });
      tell(done);
      setChoosing(false);
      setRemoving(null);
    } catch {
      tellProblem(problem);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="rep-heading" className={card}>
      <h2 id="rep-heading" className={heading}>Class rep</h2>
      <p className="mt-2 max-w-2xl text-lg leading-relaxed text-textMuted">A class rep can add students by hand in every {code} class while attendance is open. Only you can open it, close it or change a mark afterwards.</p>
      {reps.isPending ? <Loading label="Loading class reps..." /> : reps.isError ? <LoadError what="the class reps" onRetry={() => reps.refetch()} /> : (
        <>
          {reps.data.length > 0 && (
            <ul className="mt-4 divide-y divide-outline">
              {reps.data.map((rep) => (
                <li key={rep.user} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <span className="text-xl font-semibold">{rep.user_name}</span>
                  <button type="button" onClick={() => setRemoving(rep)} aria-label={`Remove ${rep.user_name} as class rep`} className={`min-h-12 rounded-full border-2 border-[var(--line-strong)] px-5 text-lg font-semibold hover:bg-[var(--sand)] ${focusRing}`}>Remove</button>
                </li>
              ))}
            </ul>
          )}
          <button type="button" onClick={() => { setSearch(''); setChoosing(true); }} className={`${quiet} mt-5`}><UserPlus size={22} aria-hidden="true" />{reps.data.length ? 'Choose another class rep' : 'Choose a class rep'}</button>
        </>
      )}

      <Dialog open={choosing} onOpenChange={setChoosing}>
        <DialogContent className="flex max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-lg flex-col gap-4 rounded-[1.75rem] border-0 bg-surface p-6 text-text sm:rounded-[1.75rem] sm:p-8 [&>button:last-child]:hidden">
          <DialogTitle className={heading}>Choose a class rep</DialogTitle>
          <DialogDescription className="text-lg text-textMuted">Pick a student registered for {code}.</DialogDescription>
          <div className="relative">
            <Search size={22} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-textMuted" />
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Find a student by name or matric number" placeholder="Name or matric number" className={`${field} !pl-12`} />
          </div>
          {roster.isPending ? <Loading label="Loading students..." /> : roster.isError ? <LoadError what="the students" onRetry={() => roster.refetch()} /> : students.length === 0 ? (
            <p role="status" className="py-4 text-lg">{term ? 'No student matches that.' : 'No students have registered for this course yet.'}</p>
          ) : (
            <ul className="-mx-2 min-h-0 flex-1 space-y-1 overflow-y-auto px-2 py-1">
              {students.slice(0, SHOWN).map(({ id, name, matric_number }) => (
                <li key={id}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => run(() => apiClient.post(`/courses/${course}/reps/`, { student_id: id }), `${name} is now a class rep for ${code}.`, `${name} was not added. Please try again.`)}
                    className={`min-h-14 w-full rounded-2xl px-4 py-2 text-left text-lg hover:bg-[var(--sand)] disabled:opacity-60 ${focusRing}`}
                  >
                    <span className="block font-semibold">{name}</span><span className="text-textMuted">{matric_number || 'No matric number'}</span>
                  </button>
                </li>
              ))}
              {students.length > SHOWN && <li className="px-4 py-2 text-lg text-textMuted">Type a name to find more students.</li>}
            </ul>
          )}
          <button type="button" onClick={() => setChoosing(false)} className={quiet}>Cancel</button>
        </DialogContent>
      </Dialog>

      <Confirm
        open={removing !== null}
        title={`Remove ${removing?.user_name ?? ''}?`}
        text={`They will no longer be able to add students by hand in ${code}. Marks they already added stay.`}
        action="Yes, remove"
        cancel="Keep"
        busy={busy}
        onConfirm={() => removing && run(() => apiClient.delete(`/courses/${course}/reps/`, { params: { student_id: removing.user } }), `${removing.user_name} is no longer a class rep.`, 'Nothing was changed. Please try again.')}
        onClose={() => setRemoving(null)}
      />
    </section>
  );
};
