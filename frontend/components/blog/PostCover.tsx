import React from 'react';

import type { Post } from '../../src/types/blog';

const COVERS: Record<string, { figure: string; note: string; tone: string }> = {
  'stop-proxy-attendance-without-fingerprint-scanners': { figure: '140 names, 90 heads', note: 'An example sheet from a lecture', tone: 'bg-[#F9C406] text-[#1B1811]' },
  'gps-attendance-in-concrete-lecture-halls': { figure: 'Row three, or the car park?', note: 'What drift looks like to a phone', tone: 'bg-[#1B1811] text-[#FBF9F4]' },
  '75-percent-attendance-rule-records': { figure: '18 of 24', note: 'The fewest lectures that make 75%', tone: 'bg-[#E3DBC6] text-[#1B1811]' },
  'attendance-for-300-student-classes': { figure: '15 minutes', note: '300 names at three seconds each', tone: 'bg-[#1B1811] text-[#F9C406]' },
  'what-to-check-before-trusting-an-attendance-app': { figure: 'Six questions', note: 'For any provider, including us', tone: 'bg-[#F9C406] text-[#1B1811]' },
};

export const PostCover: React.FC<{ post: Post; className?: string; large?: boolean }> = ({ post, className = '', large = false }) => {
  if (post.cover_image) {
    return <img src={post.cover_image} alt="" width={1200} height={630} loading={large ? 'eager' : 'lazy'} className={`w-full object-cover ${className}`} />;
  }
  const cover = COVERS[post.slug] ?? { figure: 'Presently', note: 'From the blog', tone: 'bg-[#E3DBC6] text-[#1B1811]' };
  return (
    <div aria-hidden="true" className={`flex flex-col justify-between p-6 md:p-8 ${cover.tone} ${className}`}>
      <p className={`font-headline font-extrabold leading-[0.98] tracking-tight text-balance ${large ? 'max-w-[12ch] text-5xl md:text-7xl' : 'max-w-[11ch] text-4xl md:text-5xl'}`}>{cover.figure}</p>
      <p className="text-sm font-medium">{cover.note}</p>
    </div>
  );
};
