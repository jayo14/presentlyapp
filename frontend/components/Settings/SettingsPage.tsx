import React, { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Bell, Camera, LogOut, Moon, Sun } from 'lucide-react';
import { useCurrentUser } from '../../hooks/useAuth';
import { useAvatarUpload } from '../../hooks/useAvatarUpload';
import { useNotificationPreferences, useUpdateNotificationPreferences } from '../../hooks/useNotifications';
import { usePushNotifications } from '../../hooks/usePushNotifications';
import { authApi } from '../../services/api/auth';
import { isFirebaseConfigured } from '../../services/firebase/config';
import { UserRole } from '../../types';
import { useTheme } from '../ThemeProvider';
import { LoadError, Loading, Page, card, danger, field, focusRing, heading, link, quiet, strong, tell, tellProblem } from '../Lecturer/ui';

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
  const { permission, isSupported, isLoading, error, token, subscribe } = usePushNotifications();

  useEffect(() => {
    if (isSupported && permission === 'granted' && isFirebaseConfigured()) void subscribe();
  }, [isSupported, permission, subscribe]);

  if (!isSupported || !isFirebaseConfigured()) return null;

  return (
    <section aria-labelledby="alerts-heading" className={card}>
      <h2 id="alerts-heading" className={heading}>Alerts on this device</h2>
      <p className="mt-2 text-lg text-textMuted">
        {permission === 'denied' ? 'Alerts are blocked. To get them, allow notifications for this site in your browser settings.' : token ? 'Alerts are on for this device.' : 'See new messages even when Presently is closed.'}
      </p>
      {permission !== 'denied' && !token && (
        <button type="button" disabled={isLoading} onClick={() => void subscribe()} className={`${quiet} mt-5`}><Bell size={22} aria-hidden="true" />{isLoading ? 'Please wait...' : 'Turn on alerts'}</button>
      )}
      {error && <p role="alert" className="mt-3 text-lg font-semibold text-[var(--bad)]">{error}</p>}
    </section>
  );
};

const ClassEmails: React.FC = () => {
  const { data, isPending, isError, refetch } = useNotificationPreferences();
  const update = useUpdateNotificationPreferences();
  const on = Boolean(data?.email_notifications);

  const change = async () => {
    try {
      await update.mutateAsync({ email_notifications: !on });
      tell(on ? 'Class emails are off.' : 'Class emails are on.');
    } catch {
      tellProblem('This was not changed. Please try again.');
    }
  };

  return (
    <section aria-labelledby="emails-heading" className={card}>
      <h2 id="emails-heading" className={heading}>Class emails</h2>
      {isPending ? <Loading label="Loading..." /> : isError ? <LoadError what="your email choice" onRetry={() => refetch()} /> : (
        <label className="mt-4 flex min-h-14 cursor-pointer items-center gap-4 text-lg">
          <input type="checkbox" checked={on} disabled={update.isPending} onChange={change} className="h-6 !min-h-0 w-6 !min-w-0 shrink-0 accent-[#1B1811]" />
          <span>Email me when a lecturer opens attendance for my course</span>
        </label>
      )}
    </section>
  );
};

const Colours: React.FC = () => {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <section aria-labelledby="colours-heading" className={card}>
      <h2 id="colours-heading" className={heading}>Colours</h2>
      <div role="group" aria-label="Colours" className="mt-4 flex flex-wrap gap-3">
        {([['light', 'Light', Sun], ['dark', 'Dark', Moon]] as const).map(([value, label, Icon]) => (
          <button key={value} type="button" aria-pressed={resolvedTheme === value} onClick={() => setTheme(value)} className={`inline-flex min-h-14 items-center gap-2.5 rounded-full px-7 text-lg font-semibold ${focusRing} ${resolvedTheme === value ? 'bg-text text-background' : 'bg-[var(--sand)] text-text hover:bg-[var(--sand-deep)]'}`}>
            <Icon size={22} aria-hidden="true" />{label}
          </button>
        ))}
      </div>
    </section>
  );
};

export const SettingsPage: React.FC = () => {
  const { data: user } = useCurrentUser();
  const { onLogout } = useOutletContext<{ onLogout: () => void }>();
  const { uploadAvatar, isUploading } = useAvatarUpload();

  const isLecturer = user?.role === UserRole.LECTURER;
  const isStudent = user?.role === UserRole.STUDENT || user?.role === UserRole.CLASS_REP;
  const title = isLecturer ? 'My account' : 'Settings';

  if (!user) return <Page title={title}><Loading label="Loading your account..." /></Page>;

  const details: Array<[string, string | undefined | null]> = [
    ['Name', user.full_name], ['Email', user.email], ['University', user.institution_name], ['Department', user.department_name],
    ['Matric number', isStudent ? user.matric_number : null], ['Level', isStudent ? user.level : null], ['Staff ID', isStudent ? null : user.staff_id],
  ];

  return (
    <Page title={title}>
      <section aria-labelledby="details-heading" className={card}>
        <div className="flex flex-wrap items-center gap-5">
          {user.avatar_url && <img src={user.avatar_url} alt="Your photo" className="h-24 w-24 rounded-full object-cover" />}
          <button type="button" disabled={isUploading} onClick={() => void uploadAvatar()} className={quiet}><Camera size={22} aria-hidden="true" />{isUploading ? 'Saving...' : user.avatar_url ? 'Change my photo' : 'Add my photo'}</button>
        </div>
        <h2 id="details-heading" className={`${heading} mt-7`}>My details</h2>
        <dl className="mt-3 divide-y divide-outline">
          {details.filter(([, value]) => value).map(([label, value]) => (
            <div key={label} className="py-3 sm:flex sm:gap-6"><dt className="text-lg text-textMuted sm:w-40 sm:shrink-0">{label}</dt><dd className="min-w-0 text-lg [overflow-wrap:anywhere] font-semibold">{value}</dd></div>
          ))}
        </dl>
        <p className="mt-3 text-lg leading-relaxed text-textMuted">Is something wrong? Email <a href="mailto:support@getpresently.com.ng" className="break-all font-semibold text-text underline decoration-sungold decoration-[3px] underline-offset-4">support@getpresently.com.ng</a> and we will correct it.</p>
      </section>

      <section aria-labelledby="password-heading" className={card}>
        <h2 id="password-heading" className={heading}>Change my password</h2>
        <PasswordForm />
      </section>

      {isStudent && <ClassEmails />}
      <Alerts />
      {!isLecturer && <Colours />}

      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <Link to="/dashboard/security" className={link}>See devices that use my account</Link>
        {!isLecturer && <a href="/documentation" target="_blank" rel="noopener" className={link}>Read the help guides<span className="sr-only"> (opens in a new tab)</span></a>}
        <button type="button" onClick={onLogout} className={danger}><LogOut size={22} aria-hidden="true" />Sign out</button>
      </div>
    </Page>
  );
};

export default SettingsPage;
