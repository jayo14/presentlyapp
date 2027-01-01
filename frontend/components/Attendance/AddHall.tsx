import React, { useId, useState } from 'react';
import { toast } from 'sonner';
import { MapPin } from 'lucide-react';
import { venueApi } from '../../services/api/venues';
import { getCurrentPosition } from '../../services/geolocation';
import type { Venue } from '../../types';

const MAX_ACCURACY_METRES = 50;

export const AddHall: React.FC<{ onAdded: (venue: Venue) => void }> = ({ onAdded }) => {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    if (!name.trim()) {
      setError('Enter the name of the hall.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const position = await getCurrentPosition(20000).catch(() => null);
      if (!position) {
        setError('We could not read your location. Allow location access and try again.');
        return;
      }
      if (position.accuracy > MAX_ACCURACY_METRES) {
        setError(`Your phone is only sure to within ${Math.round(position.accuracy)} metres. Move near a window or door and try again.`);
        return;
      }
      const venue = await venueApi.create({
        name: name.trim(),
        latitude: Number(position.latitude.toFixed(6)),
        longitude: Number(position.longitude.toFixed(6)),
      });
      toast.success(`${venue.name} added`);
      setOpen(false);
      setName('');
      onAdded(venue);
    } catch (err: any) {
      const message = err?.response?.data?.error;
      setError((Array.isArray(message) ? message[0] : message) || 'Could not add the hall. Try again.');
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-2 inline-flex items-center text-sm font-semibold text-text underline decoration-sungold decoration-2 underline-offset-4">
        Hall not listed? Add it
      </button>
    );
  }

  return (
    <div className="mt-3 rounded-2xl border border-outline p-4">
      <label htmlFor={id} className="block text-sm font-semibold text-text">Name of the hall</label>
      <input
        id={id}
        value={name}
        maxLength={200}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void save(); } }}
        placeholder="LT-02"
        aria-describedby={`${id}-help`}
        className="mt-1.5 h-11 w-full rounded-xl border border-outline bg-background px-3 text-base text-text"
      />
      <p id={`${id}-help`} className="mt-2 text-sm text-textMuted">Stand in the hall when you save. Students within 80 metres of you can check in. Lecturers at your university will see it too.</p>
      {error && <p role="alert" className="mt-2 text-sm font-medium text-red-700 dark:text-red-400">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={save} disabled={saving} className="inline-flex h-11 items-center gap-2 rounded-full bg-sungold px-5 text-sm font-semibold text-presently-black disabled:opacity-60">
          <MapPin size={16} aria-hidden="true" />{saving ? 'Finding you...' : 'Save this spot'}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="h-11 rounded-full px-4 text-sm font-semibold text-text">Cancel</button>
      </div>
    </div>
  );
};
