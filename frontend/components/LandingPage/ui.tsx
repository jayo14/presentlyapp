import React from 'react';
import { Link } from 'react-router-dom';

export const DEMO = 'mailto:support@getpresently.com.ng?subject=Campus%20demo%20request';

export const wrap = 'mx-auto w-full max-w-[1240px] px-4 sm:px-6 md:px-8';
export const display = "font-['Bricolage_Grotesque'] font-bold tracking-[-0.035em] text-balance";
export const h2 = `${display} text-[clamp(2rem,9.6vw,2.75rem)] leading-[1.03] md:text-[64px]`;

const pill = 'inline-flex h-14 items-center justify-center whitespace-nowrap rounded-full px-7 text-base font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B1811]';
export const gold = `${pill} bg-[#F9C406] text-[#1B1811] hover:bg-[#E9B600]`;
export const ink = `${pill} bg-[#1B1811] text-[#FBF9F4] hover:bg-[#363223]`;
export const quiet = `${pill} bg-[#EFEADD] text-[#1B1811] hover:bg-[#E5DECC]`;

export function Action({ to, href, className, children }: { to?: string; href?: string; className: string; children: React.ReactNode }) {
  return to ? (
    <Link to={to} className={className}>{children}</Link>
  ) : (
    <a href={href} className={className}>{children}</a>
  );
}

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2 text-lg font-bold tracking-tight ${className}`}>
      <img src="/logo.webp" alt="" width={28} height={28} className="h-7 w-auto" />
      Presently
    </span>
  );
}

export function Row({ name, meta, tag, tone = 'ok' }: { name: string; meta: string; tag: string; tone?: 'ok' | 'warn' | 'plain' }) {
  const tones = {
    ok: 'bg-[#DCFCE7] text-[#166534]',
    warn: 'bg-[#FEF3C7] text-[#92400E]',
    plain: 'bg-[#EFEADD] text-[#4A4637]',
  };
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{name}</p>
        <p className="truncate text-xs text-[#6B6657]">{meta}</p>
      </div>
      <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}>{tag}</span>
    </div>
  );
}
