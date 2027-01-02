import React from 'react';

export const LogoMark: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 342 378" fill="none" stroke="#C4A04C" strokeWidth={27} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path className="logo-line" pathLength={1} d="M305 127A142 142 0 0 1 316 177C316 257 242 316 174 356C106 316 32 257 32 177A142 142 0 0 1 286 90L174 205L139 172" />
    <path className="logo-line logo-line-inner" pathLength={1} d="M261 172C261 228 218 262 174 290C130 262 86 228 86 176A88 88 0 0 1 221 103" />
  </svg>
);
