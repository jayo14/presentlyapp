import React, { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Check, Eye, EyeOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { getGoogleAuthRedirectUri } from '../../utils/authRedirect';
import { Wordmark, display, gold, ink, quiet } from '../LandingPage/ui';

const PHOTOS = {
  room: {
    src: '/images/landing/lecture-room-1920.webp',
    alt: 'Students seated close together in a full lecture room at a Nigerian college.',
    position: 'object-[72%_50%]',
    credit: 'Kambai Akau, CC BY-SA 4.0',
    source: 'https://commons.wikimedia.org/wiki/File:A_classroom_with_students_at_the_College_of_Medicine,_FUASK.jpg',
  },
  lecturer: {
    src: '/images/landing/lecturer-laptop-1200.webp',
    alt: 'A man typing on a laptop at the front desk of a full room at Lagos State University.',
    position: 'object-[32%_50%]',
    credit: 'Macdanpets, CC0',
    source: 'https://commons.wikimedia.org/wiki/File:Yoruba_wikimedians_user_group_training_of_lecturers_and_students_at_Lasu_3.jpg',
  },
};

export const textLink = 'inline-flex items-center rounded font-semibold text-[#1B1811] underline decoration-[#F9C406] decoration-2 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B1811]';
export const primary = `${gold} w-full gap-2 disabled:cursor-wait`;
export const secondary = `${quiet} w-full gap-2 disabled:cursor-not-allowed`;
export const dark = `${ink} w-full`;

interface AuthShellProps {
  title: string;
  intro?: React.ReactNode;
  aside?: React.ReactNode;
  photo?: keyof typeof PHOTOS;
  overlay?: React.ReactNode;
  children?: React.ReactNode;
}

export const AuthShell: React.FC<AuthShellProps> = ({ title, intro, aside, photo = 'room', overlay, children }) => {
  const image = PHOTOS[photo];
  return (
    <div className="grid min-h-screen bg-[#FBF9F4] font-['DM_Sans'] text-[#1B1811] [color-scheme:light] lg:grid-cols-[1fr_1.05fr]">
      <div className="flex min-h-screen flex-col px-5 py-5 sm:px-8 lg:px-10">
        <div className="flex min-h-11 items-center justify-between gap-4">
          <Link to="/" aria-label="Presently home" className="flex h-11 items-center"><Wordmark /></Link>
          {aside && <div className="text-right text-sm text-[#4A4637] sm:text-[15px]">{aside}</div>}
        </div>
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-10">
          <h1 className={`${display} text-[44px] leading-none sm:text-[56px]`}>{title}</h1>
          {intro && <p className="mt-4 text-lg leading-relaxed text-[#4A4637]">{intro}</p>}
          {children && <div className="mt-8">{children}</div>}
        </div>
      </div>
      <div className="relative m-3 ml-0 hidden lg:block">
        <div className="sticky top-3 h-[calc(100vh-1.5rem)] overflow-hidden rounded-[2rem] bg-[#EFEADD]">
          <img src={image.src} alt={image.alt} className={`h-full w-full object-cover motion-safe:animate-auth-photo ${image.position}`} />
          <a href={image.source} className="absolute right-4 top-4 inline-flex !min-h-0 items-center rounded-full bg-[#1B1811]/80 px-3 py-1.5 text-xs text-[#FBF9F4]">Photo: {image.credit}</a>
          {overlay && <div aria-hidden="true" className="absolute bottom-8 left-8">{overlay}</div>}
        </div>
      </div>
    </div>
  );
};

export const OverlayCard: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="w-[290px] rounded-[20px] bg-white p-5 shadow-[0_16px_40px_rgba(27,24,17,0.22)]">
    {children}
    <p className="mt-3 text-xs text-[#6B6657]">Example data</p>
  </div>
);

interface FieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string;
  hint?: React.ReactNode;
  error?: string;
  action?: React.ReactNode;
  trailing?: React.ReactNode;
}

export const Field: React.FC<FieldProps> = ({ label, hint, error, action, trailing, ...input }) => {
  const id = useId();
  const note = error || hint;
  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <label htmlFor={id} className="pb-2 text-[15px] font-semibold">{label}</label>
        {action}
      </div>
      <div className="relative">
        <input
          {...input}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={note ? `${id}-note` : undefined}
          className={`h-14 w-full rounded-2xl border bg-white px-4 text-base text-[#1B1811] outline-none transition-shadow placeholder:text-[#7A7463] focus:ring-4 ${trailing ? 'pr-14' : ''} ${error ? 'border-[#B91C1C] focus:ring-[#B91C1C]/15' : 'border-[#8C8570] focus:border-[#1B1811] focus:ring-[#F9C406]/40'}`}
        />
        {trailing && <div className="absolute right-1.5 top-1.5">{trailing}</div>}
      </div>
      {note && <div id={`${id}-note`} className={`mt-2 text-sm leading-relaxed ${error ? 'text-[#B91C1C]' : 'text-[#6B6657]'}`}>{note}</div>}
    </div>
  );
};

export const PasswordField: React.FC<Omit<FieldProps, 'type' | 'trailing'>> = (props) => {
  const [visible, setVisible] = useState(false);
  return (
    <Field
      {...props}
      type={visible ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="flex h-11 w-11 items-center justify-center rounded-xl text-[#4A4637] hover:bg-[#F5F2EB]"
        >
          {visible ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      }
    />
  );
};

export const Requirements: React.FC<{ items: Array<{ label: string; met: boolean }> }> = ({ items }) => (
  <ul className="grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
    {items.map(({ label, met }) => (
      <li key={label} className={`flex items-center gap-2 ${met ? 'text-[#166534]' : 'text-[#6B6657]'}`}>
        <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${met ? 'bg-[#15803D] text-white' : 'border border-[#8C8570]'}`}>
          {met && <Check size={11} strokeWidth={3} />}
        </span>
        {label}
        <span className="sr-only">{met ? ', done' : ', still needed'}</span>
      </li>
    ))}
  </ul>
);

export const Notice: React.FC<{ tone?: 'error' | 'info'; children: React.ReactNode }> = ({ tone = 'error', children }) => (
  <div
    role={tone === 'error' ? 'alert' : 'status'}
    className={`mb-6 flex gap-3 rounded-2xl p-4 text-[15px] leading-relaxed ${tone === 'error' ? 'bg-[#FEE2E2] text-[#7F1D1D]' : 'bg-[#FFF4CC] text-[#4A3A00]'}`}
  >
    <AlertCircle size={20} className="mt-0.5 shrink-0" />
    <p className="min-w-0 break-words">{children}</p>
  </div>
);

export const Waiting: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p role="status" className="flex items-center gap-3 text-lg text-[#4A4637]">
    <Loader2 size={24} className="shrink-0 animate-spin text-[#8A6A00]" />
    {children}
  </p>
);

export const Divider: React.FC = () => (
  <div className="my-6 flex items-center gap-4 text-sm text-[#6B6657]">
    <span className="h-px flex-1 bg-[#DDD6C4]" />or<span className="h-px flex-1 bg-[#DDD6C4]" />
  </div>
);

export const GoogleButton: React.FC = () => {
  const handleClick = () => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    if (!clientId) {
      toast.error('Google Auth Error', { description: 'Google Client ID is not configured.' });
      return;
    }
    const redirectUri = getGoogleAuthRedirectUri();
    window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=code&scope=${encodeURIComponent('email profile')}&access_type=offline&prompt=consent`;
  };

  return (
    <button type="button" onClick={handleClick} className={secondary}>
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
      </svg>
      Continue with Google
    </button>
  );
};
