import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Bell, BookOpen, ClipboardCheck, ClipboardList, CreditCard, Download, HelpCircle, House, LogOut, Menu, Moon, Sun, User, type LucideIcon,
} from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useUnreadCount } from '../../hooks/useNotifications';
import { Wordmark } from '../LandingPage/ui';
import { useTheme } from '../ThemeProvider';
import { TextSizeControl, focusRing, primary, useTextSize } from './ui';

const TAKE = '/dashboard/sessions/new';

const PLACES: Array<{ to: string; label: string; icon: LucideIcon; end?: boolean }> = [
  { to: '/dashboard', label: 'Home', icon: House, end: true },
  { to: '/dashboard/sessions', label: 'Registers', icon: ClipboardList },
  { to: '/dashboard/courses', label: 'My courses', icon: BookOpen },
];

const row = `flex min-h-14 w-full lg:min-h-12 items-center gap-4 rounded-2xl px-4 text-left text-lg font-semibold ${focusRing}`;
const idle = 'text-text hover:bg-[var(--sand)]';

interface LecturerLayoutProps {
  userName: string;
  onLogout: () => void;
  onInstallClick?: () => void;
  children?: React.ReactNode;
}

export const LecturerLayout: React.FC<LecturerLayoutProps> = ({ userName, onLogout, onInstallClick, children }) => {
  const { pathname } = useLocation();
  const { resolvedTheme, setTheme } = useTheme();
  const { data: unread } = useUnreadCount();
  const [size, setSize] = useTextSize();
  const [menuOpen, setMenuOpen] = useState(false);
  const count = unread?.unread_count ?? 0;
  const isDark = resolvedTheme === 'dark';
  const taking = pathname === TAKE;

  useEffect(() => {
    document.body.classList.add('lecturer');
    return () => document.body.classList.remove('lecturer');
  }, []);

  useEffect(() => setMenuOpen(false), [pathname]);

  const place = ({ to, label, icon: Icon, end }: (typeof PLACES)[number]) => (
    <NavLink key={to} to={to} end={end} className={({ isActive }) => `${row} ${isActive && !taking ? 'bg-text text-background' : idle}`}>
      <Icon size={24} aria-hidden="true" />{label}
    </NavLink>
  );

  const extras = (
    <>
      <NavLink to="/dashboard/notifications" className={({ isActive }) => `${row} ${isActive ? 'bg-text text-background' : idle}`}>
        <Bell size={24} aria-hidden="true" />Messages
        {count > 0 && <span className="ml-auto rounded-full bg-sungold px-3 py-0.5 text-base font-bold text-[#1B1811]">{count}<span className="sr-only"> unread</span></span>}
      </NavLink>
      <a href="/documentation" target="_blank" rel="noopener" className={`${row} ${idle}`}>
        <HelpCircle size={24} aria-hidden="true" />Help<span className="sr-only"> (opens in a new tab)</span>
      </a>
    </>
  );

  const account = (
    <>
      <NavLink to="/dashboard/profile" className={({ isActive }) => `${row} ${isActive ? 'bg-text text-background' : idle}`}>
        <User size={24} aria-hidden="true" className="shrink-0" />My account<span className="sr-only">, {userName}</span>
      </NavLink>
      <NavLink to="/dashboard/billing" className={({ isActive }) => `${row} ${isActive ? 'bg-text text-background' : idle}`}>
        <CreditCard size={24} aria-hidden="true" />Billing
      </NavLink>
      <button type="button" onClick={() => setTheme(isDark ? 'light' : 'dark')} className={`${row} ${idle}`}>
        {isDark ? <Sun size={24} aria-hidden="true" /> : <Moon size={24} aria-hidden="true" />}{isDark ? 'Use light colours' : 'Use dark colours'}
      </button>
      {onInstallClick && (
        <button type="button" onClick={onInstallClick} className={`${row} ${idle}`}>
          <Download size={24} aria-hidden="true" />Add to this device
        </button>
      )}
      <button type="button" onClick={onLogout} className={`${row} ${idle}`}>
        <LogOut size={24} aria-hidden="true" />Sign out
      </button>
    </>
  );

  const tab = (to: string, label: string, Icon: LucideIcon, active: boolean, accent = false) => (
    <li key={to}>
      <Link to={to} aria-current={active ? 'page' : undefined} className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl ${focusRing}`}>
        <span className={`flex h-9 w-16 items-center justify-center rounded-full transition-colors ${active ? 'bg-text text-background' : accent ? 'bg-sungold text-[#1B1811]' : 'text-textMuted'}`}><Icon size={24} aria-hidden="true" /></span>
        <span className={`text-[min(0.875rem,3.9vw)] leading-tight ${active ? 'font-bold text-text' : 'font-medium text-textMuted'}`}>{label}</span>
      </Link>
    </li>
  );
  const at = (to: string, end?: boolean) => !taking && (end ? pathname.replace(/\/$/, '') === to : pathname.startsWith(to));

  return (
    <div className="min-h-screen bg-background text-text lg:grid lg:grid-cols-[19rem_minmax(0,1fr)]">
      <a href="#page" className="sr-only z-[70] rounded-full bg-text px-6 text-lg font-semibold text-background focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:flex focus:items-center">Skip to the page</a>

      <aside className="sticky top-0 hidden h-screen flex-col gap-4 overflow-y-auto border-r border-outline bg-surface p-5 lg:flex">
        <Link to="/dashboard" aria-label="Presently home" className={`flex h-12 items-center rounded-xl px-2 ${focusRing}`}><Wordmark className="!text-2xl" /></Link>
        <Link to={TAKE} aria-current={taking ? 'page' : undefined} className={`${primary} w-full`}><ClipboardCheck size={24} aria-hidden="true" />Take attendance</Link>
        <nav aria-label="Main" className="space-y-1">{PLACES.map(place)}{extras}</nav>
        <div className="mt-auto space-y-4">
          <TextSizeControl size={size} onChange={setSize} />
          <nav aria-label="Your account" className="space-y-1 border-t border-outline pt-3">{account}</nav>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-outline bg-surface px-4 py-2 lg:hidden">
          <Link to="/dashboard" aria-label="Presently home" className={`flex h-12 items-center rounded-xl ${focusRing}`}><Wordmark className="!text-xl" /></Link>
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger className={`relative flex min-h-12 items-center gap-2 rounded-full bg-[var(--sand)] px-5 text-lg font-semibold ${focusRing}`}>
              <Menu size={22} aria-hidden="true" />Menu
              {count > 0 && <span className="h-3 w-3 rounded-full bg-sungold ring-2 ring-text"><span className="sr-only">{count} unread messages</span></span>}
            </SheetTrigger>
            <SheetContent className="w-[min(22rem,92vw)] space-y-5 overflow-y-auto border-0 bg-surface p-5 text-text sm:max-w-none [&>button]:right-3 [&>button]:top-3 [&>button]:flex [&>button]:h-12 [&>button]:w-12 [&>button]:items-center [&>button]:justify-center [&>button]:opacity-100 [&>button_svg]:h-7 [&>button_svg]:w-7">
              <SheetTitle className="flex h-12 items-center font-headline text-2xl font-bold text-text">Menu</SheetTitle>
              <SheetDescription className="sr-only">Messages, help, text size and your account</SheetDescription>
              <TextSizeControl size={size} onChange={setSize} />
              <nav aria-label="More" className="space-y-1">{extras}{account}</nav>
            </SheetContent>
          </Sheet>
        </header>

        <div id="page" tabIndex={-1} className="mx-auto w-full max-w-[72rem] px-4 pb-32 pt-7 outline-none sm:px-8 lg:px-12 lg:pb-20 lg:pt-12">{children}</div>
      </div>

      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-outline bg-surface px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 lg:hidden">
        <ul className="mx-auto grid max-w-lg grid-cols-4">
          {tab('/dashboard', 'Home', House, at('/dashboard', true))}
          {tab(TAKE, 'Attendance', ClipboardCheck, taking, true)}
          {tab('/dashboard/sessions', 'Registers', ClipboardList, at('/dashboard/sessions'))}
          {tab('/dashboard/courses', 'Courses', BookOpen, at('/dashboard/courses'))}
        </ul>
      </nav>
    </div>
  );
};
