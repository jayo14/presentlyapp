import React, { useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Bell, Camera, LogOut, Upload } from 'lucide-react';
import { useCurrentUser } from '../../hooks/useAuth';
import { useAvatarUpload } from '../../hooks/useAvatarUpload';
import { usePushNotifications } from '../../hooks/usePushNotifications';
import { authApi } from '../../services/api/auth';
import { dashboardApi } from '../../services/api/dashboard';
import { queryKeys } from '../../services/api/queryClient';
import { isFirebaseConfigured } from '../../services/firebase/config';
import { Loading, Page, card, danger, field, heading, link, quiet, strong, tell, tellProblem } from './ui';

const PasswordForm: React.FC = () => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const problem = !current ? 'Enter the password you use now.' : next.length < 8 ? 'The new password needs at least 8 characters.' : next === current ? 'The new password must be different from the old one.' : '';
    setError(problem);
    if (problem) return;
    setSaving(true);
    try {
      await authApi.changePassword(current, next);
      setCurrent('');
      setNext('');
      tell('Your password is changed.');
    } catch (err: any) {
      const reply = err?.response?.data;
      const reason = reply?.old_password ?? reply?.new_password ?? reply?.errors?.old_password ?? reply?.errors?.new_password ?? reply?.error ?? reply?.message;
      const text = Array.isArray(reason) ? reason[0] : reason;
      setError(typeof text === 'string' ? text : 'Your password was not changed. Check the password you use now and try again.');
    } finally {
      setSaving(false);
    }
  };

  const type = visible ? 'text' : 'password';
  return (
    <form onSubmit={save} noValidate className="mt-5 max-w-xl space-y-5">
      <div>
        <label htmlFor="password-now" className="mb-2 block text-lg font-semibold">Password you use now</label>
        <input id="password-now" type={type} value={current} onChange={(event) => setCurrent(event.target.value)} autoComplete="current-password" className={field} />
      </div>
      <div>
        <label htmlFor="password-new" className="mb-2 block text-lg font-semibold">New password</label>
        <input id="password-new" type={type} value={next} onChange={(event) => setNext(event.target.value)} autoComplete="new-password" aria-describedby="password-help" className={field} />
        <p id="password-help" className="mt-2 text-lg text-textMuted">At least 8 characters.</p>
      </div>
      <label className="flex min-h-12 w-fit cursor-pointer items-center gap-4 text-lg">
        <input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} className="h-6 !min-h-0 w-6 !min-w-0 accent-[#1B1811]" />Show what I type
      </label>
      {error && <p role="alert" className="text-lg font-semibold text-[var(--bad)]">{error}</p>}
      <button type="submit" disabled={saving} className={strong}>{saving ? 'Saving...' : 'Change password'}</button>
    </form>
  );
};

const Alerts: React.FC = () => {
  const { permission, isSupported, isLoading, error, token, requestPermission, subscribe } = usePushNotifications();
  if (!isSupported || !isFirebaseConfigured()) return null;

  return (
    <section aria-labelledby="alerts-heading" className={card}>
      <h2 id="alerts-heading" className={heading}>Alerts on this device</h2>
      <p className="mt-2 text-lg text-textMuted">
        {permission === 'denied' ? 'Alerts are blocked. To get them, allow notifications for this site in your browser settings.' : token ? 'Alerts are on for this device.' : 'See new messages even when Presently is closed.'}
      </p>
      {permission !== 'denied' && !token && (
        <button type="button" disabled={isLoading} onClick={() => void (permission === 'granted' ? subscribe() : requestPermission())} className={`${quiet} mt-5`}><Bell size={22} aria-hidden="true" />{isLoading ? 'Please wait...' : 'Turn on alerts'}</button>
      )}
      {error && <p role="alert" className="mt-3 text-lg font-semibold text-[var(--bad)]">{error}</p>}
    </section>
  );
};

export const AccountPage: React.FC = () => {
  const { data: user } = useCurrentUser();
  const { onLogout } = useOutletContext<{ onLogout: () => void }>();
  const { uploadAvatar, isUploading } = useAvatarUpload();
  const queryClient = useQueryClient();
  const signature = useRef<HTMLInputElement>(null);
  const [signing, setSigning] = useState(false);

  if (!user) return <Page title="My account"><Loading label="Loading your account..." /></Page>;

  const details: Array<[string, string | undefined | null]> = [
    ['Name', user.full_name], ['Email', user.email], ['University', user.institution_name], ['Department', user.department_name], ['Staff ID', user.staff_id],
  ];

  const sendSignature = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setSigning(true);
    try {
      await dashboardApi.uploadSignature(file);
      await queryClient.invalidateQueries({ queryKey: queryKeys.currentUser });
      tell('Your signature is saved.');
    } catch {
      tellProblem('Your signature was not saved. Please try again.');
    } finally {
      setSigning(false);
    }
  };

  return (
    <Page title="My account">
      <section aria-labelledby="details-heading" className={card}>
        <div className="flex flex-wrap items-center gap-5">
          {user.avatar_url && <img src={user.avatar_url} alt="Your photo" className="h-24 w-24 rounded-full object-cover" />}
          <button type="button" disabled={isUploading} onClick={() => void uploadAvatar()} className={quiet}><Camera size={22} aria-hidden="true" />{isUploading ? 'Saving...' : user.avatar_url ? 'Change my photo' : 'Add my photo'}</button>
        </div>
        <h2 id="details-heading" className={`${heading} mt-7`}>My details</h2>
        <dl className="mt-3 divide-y divide-outline">
          {details.filter(([, value]) => value).map(([label, value]) => (
            <div key={label} className="py-3 sm:flex sm:gap-6"><dt className="text-lg text-textMuted sm:w-40 sm:shrink-0">{label}</dt><dd className="break-words text-lg font-semibold">{value}</dd></div>
          ))}
        </dl>
        <p className="mt-3 text-lg leading-relaxed text-textMuted">Is something wrong? Email <a href="mailto:support@getpresently.com.ng" className="font-semibold text-text underline decoration-sungold decoration-[3px] underline-offset-4">support@getpresently.com.ng</a> and we will correct it.</p>
      </section>

      <section aria-labelledby="password-heading" className={card}>
        <h2 id="password-heading" className={heading}>Change my password</h2>
        <PasswordForm />
      </section>

      <section aria-labelledby="signature-heading" className={card}>
        <h2 id="signature-heading" className={heading}>My signature</h2>
        <p className="mt-2 text-lg text-textMuted">A photo or scan of your signature, kept with your account.</p>
        {user.signature_url && <img src={user.signature_url} alt="Your signature" className="mt-4 max-h-28 rounded-2xl bg-white p-3" />}
        <input ref={signature} type="file" accept="image/*" onChange={sendSignature} aria-label="Signature picture" tabIndex={-1} className="hidden" />
        <button type="button" disabled={signing} onClick={() => signature.current?.click()} className={`${quiet} mt-5`}><Upload size={22} aria-hidden="true" />{signing ? 'Saving...' : user.signature_url ? 'Change my signature' : 'Add my signature'}</button>
      </section>

      <Alerts />

      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <Link to="/dashboard/security" className={link}>See devices that use my account</Link>
        <button type="button" onClick={onLogout} className={danger}><LogOut size={22} aria-hidden="true" />Sign out</button>
      </div>
    </Page>
  );
};
