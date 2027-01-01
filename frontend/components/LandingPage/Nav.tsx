import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { Wordmark } from './ui';

export const NAV = [
  ['How it works', '#how'],
  ['What it covers', '#features'],
  ['Why Presently', '#why'],
  ['Pricing', '#pricing'],
  ['Questions', '#faq'],
] as const;

export function Nav() {
  const [open, setOpen] = useState(false);
  const start = 'h-11 items-center whitespace-nowrap rounded-full bg-[#1B1811] px-5 text-[15px] font-semibold text-[#FBF9F4] transition-colors hover:bg-[#363223]';

  return (
    <header className="sticky top-3 z-40 px-3 md:top-5">
      <div className="relative mx-auto max-w-[940px] rounded-[30px] bg-white p-2 shadow-[0_10px_30px_rgba(27,24,17,0.10)]">
        <div className="flex items-center justify-between">
          <a href="#top" className="flex h-11 items-center pl-3"><Wordmark /></a>
          <nav aria-label="Main" className="hidden lg:flex">
            {NAV.map(([label, href]) => (
              <a key={href} href={href} className="flex h-11 items-center rounded-full px-3.5 text-[15px] font-medium text-[#4A4637] transition-colors hover:bg-[#F5F2EB] hover:text-[#1B1811]">{label}</a>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            <Link to="/login" className="flex h-11 items-center whitespace-nowrap px-3.5 text-[15px] font-medium">Sign in</Link>
            <Link to="/register" className={`hidden sm:inline-flex ${start}`}>Start free</Link>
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
            {NAV.map(([label, href]) => (
              <a key={href} href={href} onClick={() => setOpen(false)} className="flex h-12 items-center text-lg font-medium">{label}</a>
            ))}
            <Link to="/register" className={`mt-2 flex w-full justify-center ${start}`}>Start free</Link>
          </nav>
        )}
      </div>
    </header>
  );
}
