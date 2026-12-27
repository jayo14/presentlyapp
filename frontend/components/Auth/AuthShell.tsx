import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, MapPin, TriangleAlert } from 'lucide-react';

type Variant = 'students' | 'hall' | 'campus';

const PHOTOS: Record<Variant, { src: string; alt: string; position: string; credit: string }> = {
  students: {
    src: '/images/landing/hero-students.jpg',
    alt: 'A smiling student checks his phone on a university staircase while classmates talk behind him',
    position: 'object-[28%_30%]',
    credit: 'Yan Krukov',
  },
  hall: {
    src: '/images/landing/lecture-hall.jpg',
    alt: 'A student takes notes at a laptop in a tiered lecture hall',
    position: 'object-[50%_35%]',
    credit: 'Yan Krukov',
  },
  campus: {
    src: '/images/landing/campus-students.jpg',
    alt: 'Three smiling students with books walk out of a university building',
    position: 'object-[48%_60%] origin-bottom scale-[1.2]',
    credit: 'Keira Burton',
  },
};

export const authInput =
  'w-full h-14 rounded-2xl border border-outline bg-surface px-4 text-base text-text placeholder:text-textMuted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 transition';
export const authInputIcon = `${authInput} pl-12`;
export const authLabel = 'mb-2 block text-sm font-semibold text-text';
export const authPrimary =
  'inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-primary text-base font-semibold text-primary-foreground transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50';
export const authSecondary =
  'inline-flex h-14 w-full items-center justify-center gap-2 rounded-full border border-outline bg-transparent text-base font-semibold text-text transition hover:bg-surface-container disabled:cursor-not-allowed disabled:opacity-50';

const display = "font-['Bricolage_Grotesque']";
const serif = "font-['Instrument_Serif'] italic font-normal";
const glass =
  'border border-white/30 bg-black/25 text-white shadow-[0_18px_40px_rgba(0,0,0,0.18)] backdrop-blur-xl backdrop-saturate-150';

function GlassCaption({ variant }: { variant: Variant }) {
  if (variant === 'campus') {
    return (
      <div className={`${glass} absolute bottom-10 left-10 right-10 rounded-3xl p-5`}>
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"><Check size={18} /></span>
          <div>
            <p className="text-sm font-bold">Tell us your role and where you study</p>
            <p className="text-[13px] leading-snug text-white/80">Your courses and venues are set up from your answers.</p>
          </div>
        </div>
      </div>
    );
  }
  if (variant === 'hall') {
    return (
      <div className={`${glass} absolute bottom-10 left-10 right-10 rounded-3xl p-5`}>
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"><MapPin size={18} /></span>
          <div>
            <p className="text-sm font-bold">Open a session in seconds</p>
            <p className="text-[13px] leading-snug text-white/80">Pick the course and venue. A code and QR appear for the room.</p>
          </div>
        </div>
      </div>
    );
  }
  return (
    <>
      <div className={`${glass} floating absolute right-10 top-10 w-[300px] rounded-3xl p-4`}>
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#15803D]"><Check size={22} /></span>
          <div>
            <p className="text-sm font-bold">You are checked in</p>
            <p className="text-[13px] text-white/80">CSC 301 · LT‑02 · Location verified</p>
          </div>
        </div>
      </div>
      <div className={`${glass} absolute bottom-10 left-10 w-[340px] rounded-3xl p-4`}>
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FEE2E2] text-[#B91C1C]"><TriangleAlert size={18} /></span>
          <div>
            <p className="text-sm font-bold">Flagged for review</p>
            <p className="text-[13px] leading-snug text-white/80">Checked in from outside the venue boundary.</p>
          </div>
        </div>
      </div>
    </>
  );
}

interface AuthShellProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  variant?: Variant;
  onBack?: () => void;
  hideBack?: boolean;
  wide?: boolean;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

export const AuthShell: React.FC<AuthShellProps> = ({ title, subtitle, variant = 'students', onBack, hideBack, wide, headerAction, children }) => {
  const navigate = useNavigate();
  const photo = PHOTOS[variant];

  return (
    <div className="min-h-screen bg-background text-text lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-4 lg:p-4">
      <div className="flex min-h-screen flex-col px-6 py-6 lg:min-h-0 lg:px-12 lg:py-8">
        <header className="flex items-center justify-between">
          <Link to="/" className={`${display} flex items-center gap-2 text-lg font-extrabold tracking-tight`}>
            <img src="/logo.webp" alt="" className="h-7 w-auto" />
            Presently
          </Link>
          <div className="flex items-center gap-1">
            {headerAction}
            {!hideBack && (
              <button
                type="button"
                onClick={onBack ?? (() => navigate(-1))}
                className="flex h-11 w-11 items-center justify-center rounded-full text-textMuted transition hover:bg-surface-container hover:text-text"
                aria-label="Go back"
              >
                <ArrowLeft size={22} />
              </button>
            )}
          </div>
        </header>

        <main className={`mx-auto flex w-full ${wide ? 'max-w-[560px]' : 'max-w-[420px]'} flex-1 flex-col justify-center py-10`}>
          <h1 className={`${display} text-4xl font-bold leading-[1.02] tracking-[-0.03em] md:text-5xl`}>{title}</h1>
          {subtitle && <p className="mt-3 text-base leading-relaxed text-textMuted md:text-lg">{subtitle}</p>}
          <div className="mt-8">{children}</div>
        </main>

        <footer className="text-center text-xs text-textMuted">
          &copy; {new Date().getFullYear()} Presently · <Link to="/privacy" className="underline">Privacy</Link> · <Link to="/terms" className="underline">Terms</Link>
        </footer>
      </div>

      <aside className="relative hidden overflow-hidden rounded-[2rem] bg-[#1B1811] lg:sticky lg:top-4 lg:block lg:h-[calc(100vh-2rem)]">
        <img src={photo.src} alt={photo.alt} className={`absolute inset-0 h-full w-full object-cover ${photo.position}`} />
        <div className="absolute inset-0 bg-[#1B1811]/20" />
        <GlassCaption variant={variant} />
        <p className="absolute left-10 top-10 rounded-full bg-black/30 px-3 py-1 text-xs font-medium text-white backdrop-blur-md">Illustrative screens</p>
        <p className="absolute bottom-3 right-5 text-[11px] text-white/70">Photo: {photo.credit} / Pexels</p>
      </aside>
    </div>
  );
};

export const AuthTitleAccent: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className={`${serif} tracking-normal`}>{children}</span>
);
