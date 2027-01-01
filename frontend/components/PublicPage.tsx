import React from 'react';
import { Link } from 'react-router-dom';
import { LandingFooter } from './LandingFooter';
import { LandingHeader } from './LandingHeader';

interface PublicPageProps {
  name: string;
  title: string;
  intro: React.ReactNode;
  parent?: { name: string; to: string };
  visual?: React.ReactNode;
  children: React.ReactNode;
}

export const PublicPage: React.FC<PublicPageProps> = ({ name, title, intro, parent, visual, children }) => (
  <div className="min-h-screen bg-background text-text">
    <LandingHeader />
    <div className="mx-auto max-w-5xl px-6 pb-24 pt-32">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-textMuted">
        <ol className="flex flex-wrap items-center gap-x-2">
          <li><Link to="/" className="inline-flex items-center underline-offset-4 hover:underline">Home</Link></li>
          <li aria-hidden="true">/</li>
          {parent && (
            <>
              <li><Link to={parent.to} className="inline-flex items-center underline-offset-4 hover:underline">{parent.name}</Link></li>
              <li aria-hidden="true">/</li>
            </>
          )}
          <li aria-current="page" className="text-text">{name}</li>
        </ol>
      </nav>
      <div className={visual ? 'grid items-center gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-14' : undefined}>
        <div>
          <h1 className="max-w-3xl font-headline text-4xl font-bold leading-tight md:text-5xl">{title}</h1>
          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-textMuted">{intro}</p>
        </div>
        {visual}
      </div>
      {children}
    </div>
    <LandingFooter />
  </div>
);

export const Section: React.FC<{ id?: string; title: string; answer?: React.ReactNode; children?: React.ReactNode }> = ({ id, title, answer, children }) => (
  <section id={id} className="mt-16 scroll-mt-28">
    <h2 className="max-w-3xl font-headline text-2xl font-bold md:text-3xl">{title}</h2>
    {answer && <p className="mt-4 max-w-3xl leading-relaxed text-textMuted">{answer}</p>}
    {children}
  </section>
);

export const DataTable: React.FC<{ caption: string; head: string[]; rows: React.ReactNode[][] }> = ({ caption, head, rows }) => (
  <div className="mt-6 overflow-x-auto rounded-2xl border border-outline bg-surface">
    <table className="w-full min-w-[560px] text-left">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="border-b border-outline">
          {head.map((cell) => <th key={cell} scope="col" className="px-5 py-4 text-sm font-semibold">{cell}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i} className="border-b border-outline last:border-0">
            {row.map((cell, j) => j === 0
              ? <th key={j} scope="row" className="px-5 py-4 align-top font-semibold">{cell}</th>
              : <td key={j} className="px-5 py-4 align-top text-textMuted">{cell}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const textLink = 'inline-flex items-center font-semibold text-text underline decoration-sungold decoration-2 underline-offset-4';
export const mainAction = 'inline-flex h-12 items-center rounded-full bg-sungold px-6 font-semibold text-presently-black';
export const inlineLink = 'font-semibold text-text underline decoration-sungold decoration-2 underline-offset-4';
