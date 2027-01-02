import React, { useId, useState } from 'react';
import { MapPin } from 'lucide-react';
import { venueApi } from '../../services/api/venues';
import { getCurrentPosition } from '../../services/geolocation';
import type { Venue } from '../../types';
import { field, link, strong, tell } from '../Lecturer/ui';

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
      tell(`${venue.name} is added.`);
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
    return <button type="button" onClick={() => setOpen(true)} className={`${link} mt-4`}>My hall is not listed. Add a hall</button>;
  }

  return (
    <div className="mt-5 rounded-3xl bg-[var(--sand)] p-5">
      <label htmlFor={id} className="mb-2 block text-lg font-semibold">Name of the hall</label>
      <input
        id={id}
        value={name}
        maxLength={200}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void save(); } }}
        placeholder="LT-02"
        aria-describedby={`${id}-help`}
        className={field}
      />
      <p id={`${id}-help`} className="mt-3 text-lg leading-relaxed">Stand inside the hall, then press the button. Your phone saves where the hall is, and other lecturers at your university can use it too.</p>
      {error && <p role="alert" className="mt-3 text-lg font-semibold text-[var(--bad)]">{error}</p>}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <button type="button" onClick={save} disabled={saving} className={strong}><MapPin size={22} aria-hidden="true" />{saving ? 'Finding you...' : 'I am in the hall, save it'}</button>
        <button type="button" onClick={() => setOpen(false)} className={`${link} justify-center px-4`}>Cancel</button>
      </div>
    </div>
  );
};
