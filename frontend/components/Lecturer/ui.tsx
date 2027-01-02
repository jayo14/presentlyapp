import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Check, Clock, Loader2, X, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { SEO } from '../SEO';

const focus = 'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-text';
const button = `inline-flex min-h-14 items-center justify-center gap-2.5 rounded-full px-6 py-3 text-center text-lg font-semibold leading-tight transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${focus}`;
export const primary = `${button} bg-sungold text-[#1B1811] hover:bg-[#E9B600]`;
export const strong = `${button} bg-text text-background hover:opacity-90`;
export const quiet = `${button} bg-[var(--sand)] text-text hover:bg-[var(--sand-deep)]`;
export const danger = `${button} border-2 border-[var(--bad)] text-[var(--bad)] hover:bg-[var(--bad-soft)]`;
export const link = `inline-flex min-h-12 items-center gap-2 rounded text-lg font-semibold text-text underline decoration-sungold decoration-[3px] underline-offset-[6px] ${focus}`;
export const card = 'rounded-[1.75rem] bg-surface p-5 text-text shadow-[0_0_0_1px_var(--card-ring)] sm:p-7';
export const heading = 'font-headline text-2xl font-bold leading-tight sm:text-[1.75rem]';
export const field = 'min-h-14 w-full rounded-2xl border-2 border-[var(--line-strong)] bg-surface px-4 text-lg text-text placeholder:text-textMuted focus:outline focus:outline-[3px] focus:outline-offset-1 focus:outline-text';
export const focusRing = focus;

interface PageProps {
  title: string;
  seoTitle?: string;
  intro?: React.ReactNode;
  back?: { to: string; label: string };
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export const Page: React.FC<PageProps> = ({ title, seoTitle, intro, back, actions, children }) => {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    ref.current?.focus({ preventScroll: true });
  }, []);

  return (
    <>
      <SEO title={`${seoTitle || title} | Presently`} description="Take and manage lecture attendance on Presently." noIndex />
      {back && <Link to={back.to} className={`${link} mb-3`}><ArrowLeft size={22} aria-hidden="true" />{back.label}</Link>}
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div className="min-w-0 max-w-3xl">
          <h1 ref={ref} tabIndex={-1} className="break-words font-headline text-[2.25rem] font-bold leading-[1.05] outline-none sm:text-5xl">{title}</h1>
          {intro && <div className="mt-3 text-lg leading-relaxed text-textMuted sm:text-xl">{intro}</div>}
        </div>
        {actions}
      </div>
      <div className="mt-8 space-y-8 sm:mt-10">{children}</div>
    </>
  );
};

export const Loading: React.FC<{ label: string }> = ({ label }) => (
  <p role="status" className="flex items-center gap-3 py-10 text-lg text-textMuted">
    <Loader2 size={24} aria-hidden="true" className="motion-safe:animate-spin" />{label}
  </p>
);

export const LoadError: React.FC<{ what: string; onRetry: () => void }> = ({ what, onRetry }) => (
  <div role="alert" className={card}>
    <p className="text-lg font-semibold">We could not load {what}.</p>
    <p className="mt-1 text-lg text-textMuted">Check your internet connection, then try again.</p>
    <button type="button" onClick={onRetry} className={`${strong} mt-5`}>Try again</button>
  </div>
);

export type Mark = 'PRESENT' | 'LATE' | 'FLAGGED' | 'ABSENT' | 'EXCUSED';

const MARKS: Record<Mark, { label: string; icon: LucideIcon; tone: string }> = {
  PRESENT: { label: 'Present', icon: Check, tone: 'bg-[var(--good-soft)] text-[var(--good)]' },
  LATE: { label: 'Late', icon: Clock, tone: 'bg-[var(--warn-soft)] text-[var(--warn)]' },
  FLAGGED: { label: 'Please check', icon: AlertTriangle, tone: 'bg-[var(--warn-soft)] text-[var(--warn)]' },
  ABSENT: { label: 'Absent', icon: X, tone: 'bg-[var(--bad-soft)] text-[var(--bad)]' },
  EXCUSED: { label: 'Excused', icon: Check, tone: 'bg-[var(--sand)] text-text' },
};

const WAITING = { label: 'Not yet', icon: Clock, tone: 'bg-[var(--sand)] text-text' };

export const MarkTag: React.FC<{ mark: Mark; waiting?: boolean }> = ({ mark, waiting }) => {
  const { label, icon: Icon, tone } = waiting ? WAITING : MARKS[mark];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-base font-semibold ${tone}`}>
      <Icon size={18} aria-hidden="true" />{label}
    </span>
  );
};

interface ConfirmProps {
  open: boolean;
  title: string;
  text: string;
  action: string;
  cancel: string;
  busy?: boolean;
  destructive?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export const Confirm: React.FC<ConfirmProps> = ({ open, title, text, action, cancel, busy, destructive, onConfirm, onClose }) => (
  <AlertDialog open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
    <AlertDialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-lg gap-6 overflow-y-auto rounded-[1.75rem] border-0 bg-surface p-6 text-text sm:rounded-[1.75rem] sm:p-8">
      <AlertDialogHeader className="text-left">
        <AlertDialogTitle className={heading}>{title}</AlertDialogTitle>
        <AlertDialogDescription className="text-lg leading-relaxed text-textMuted">{text}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter className="flex-col gap-3 sm:flex-row sm:justify-start sm:space-x-0">
        <button type="button" disabled={busy} onClick={onConfirm} className={destructive ? danger : strong}>{busy ? 'Please wait...' : action}</button>
        <AlertDialogCancel className={`${quiet} mt-0 h-auto border-0`}>{cancel}</AlertDialogCancel>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);

const place = () => (window.matchMedia('(min-width: 1024px)').matches ? 'bottom-right' : 'top-center');
export const tell = (message: string) => toast.success(message, { duration: 8000, position: place() });
export const tellProblem = (message: string) => toast.error(message, { duration: 10000, position: place() });

export const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

export const clock = (value: string | number | Date) =>
  new Date(value).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true });

export const longDay = (value: string | Date) =>
  new Date(value).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

export const useNow = (every = 1000) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), every);
    return () => window.clearInterval(timer);
  }, [every]);
  return now;
};

const FIRST_ROWS = 20;

export const useShortList = <T,>(items: T[]) => {
  const [all, setAll] = useState(false);
  const hidden = all ? 0 : Math.max(0, items.length - FIRST_ROWS);
  const more = hidden > 0 && (
    <button type="button" onClick={() => setAll(true)} className={`${quiet} mt-3 w-full sm:w-auto`}>Show all {items.length} students</button>
  );
  return { shown: hidden ? items.slice(0, FIRST_ROWS) : items, more };
};

const SIZE_KEY = 'presently-text-size';
const SIZES = [
  { id: 'normal', label: 'Normal', scale: '100%', sample: 'text-base' },
  { id: 'large', label: 'Large', scale: '112.5%', sample: 'text-xl' },
  { id: 'largest', label: 'Largest', scale: '125%', sample: 'text-2xl' },
] as const;
export type TextSize = (typeof SIZES)[number]['id'];

const savedSize = (): TextSize => {
  try {
    const saved = localStorage.getItem(SIZE_KEY);
    return SIZES.find(({ id }) => id === saved)?.id ?? 'normal';
  } catch {
    return 'normal';
  }
};

export const useTextSize = () => {
  const [size, setSize] = useState<TextSize>(savedSize);
  useEffect(() => {
    document.documentElement.style.fontSize = SIZES.find(({ id }) => id === size)!.scale;
    try {
      localStorage.setItem(SIZE_KEY, size);
    } catch {
      return () => { document.documentElement.style.fontSize = ''; };
    }
    return () => { document.documentElement.style.fontSize = ''; };
  }, [size]);
  return [size, setSize] as const;
};

export const TextSizeControl: React.FC<{ size: TextSize; onChange: (size: TextSize) => void }> = ({ size, onChange }) => (
  <div role="group" aria-label="Text size">
    <p aria-hidden="true" className="text-base font-semibold text-textMuted">Text size</p>
    <div className="mt-2 flex gap-2">
      {SIZES.map(({ id, label, sample }) => (
        <button
          key={id}
          type="button"
          aria-label={`${label} text`}
          aria-pressed={size === id}
          onClick={() => onChange(id)}
          className={`flex h-12 flex-1 items-center justify-center rounded-2xl font-headline font-bold ${sample} ${focus} ${size === id ? 'bg-text text-background' : 'bg-[var(--sand)] text-text hover:bg-[var(--sand-deep)]'}`}
        >
          A
        </button>
      ))}
    </div>
  </div>
);
