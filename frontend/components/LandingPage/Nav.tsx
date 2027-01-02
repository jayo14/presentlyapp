import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigationType } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Wordmark } from './ui';

export const NAV = [
  ['How it works', '#how'],
  ['What it covers', '#features'],
  ['Why Presently', '#why'],
  ['Pricing', '#pricing'],
  ['Questions', '#faq'],
] as const;

const SITE_NAV = [
  ['Features', '/features'],
  ['How it works', '/how-it-works'],
  ['Pricing', '/pricing'],
  ['Compare', '/compare/lecture-attendance-nigeria'],
  ['Blog', '/blog'],
  ['Help', '/documentation'],
] as const;

export function Nav() {
  const [open, setOpen] = useState(false);
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  const path = pathname.replace(/\/+$/, '') || '/';
  const isHome = path === '/';
  const items = isHome ? NAV : SITE_NAV;

  useEffect(() => {
    setOpen(false);
    if (navigationType === 'POP') return;
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash, navigationType]);

  const item = (label: string, href: string, className: string) => {
    if (isHome) return <a key={href} href={href} onClick={() => setOpen(false)} className={className}>{label}</a>;
    const active = path === href || path.startsWith(`${href}/`);
    return <Link key={href} to={href} aria-current={active ? 'page' : undefined} className={`${className} ${active ? 'bg-[#F5F2EB] !text-[#1B1811]' : ''}`}>{label}</Link>;
  };
  const start = 'h-11 items-center whitespace-nowrap rounded-full bg-[#1B1811] px-5 text-[15px] max-[359px]:px-3.5 font-semibold text-[#FBF9F4] transition-colors hover:bg-[#363223]';

  return (
    <header className="sticky top-3 z-40 px-3 md:top-5">
      <div className="relative mx-auto max-w-[940px] rounded-[30px] bg-white p-2 shadow-[0_10px_30px_rgba(27,24,17,0.10)]">
        <div className="flex items-center justify-between">
          {isHome
            ? <a href="#top" className="flex h-11 items-center pl-3 max-[359px]:pl-1.5"><Wordmark /></a>
            : <Link to="/" aria-label="Presently home" className="flex h-11 items-center pl-3 max-[359px]:pl-1.5"><Wordmark /></Link>}
          <nav aria-label="Main" className="hidden lg:flex">
            {items.map(([label, href]) => item(label, href, 'flex h-11 items-center rounded-full px-3.5 text-[15px] font-medium text-[#4A4637] transition-colors hover:bg-[#F5F2EB] hover:text-[#1B1811]'))}
          </nav>
          <div className="flex items-center gap-1">
            <Link to="/login" className="hidden h-11 items-center whitespace-nowrap px-3.5 text-[15px] font-medium sm:flex">Sign in</Link>
            <Link to="/register" className={`inline-flex ${start}`}>Start free</Link>
            <button
              type="button"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F5F2EB] lg:hidden"
              aria-label="Menu"
              aria-expanded={open}
              aria-controls="landing-menu"
              onClick={() => setOpen((v) => !v)}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {open && (
          <nav id="landing-menu" aria-label="Mobile" className="absolute inset-x-0 top-full mt-2 rounded-[30px] bg-white p-5 shadow-[0_10px_30px_rgba(27,24,17,0.14)] lg:hidden">
            {items.map(([label, href]) => item(label, href, '-mx-3 flex h-12 items-center rounded-full px-3 text-lg font-medium'))}
            <Link to="/login" className="mt-2 flex h-12 w-full items-center justify-center rounded-full bg-[#F5F2EB] text-lg font-semibold sm:hidden">Sign in</Link>
          </nav>
        )}
      </div>
    </header>
  );
}
