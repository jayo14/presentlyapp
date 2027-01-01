import React from 'react';
import { Link } from 'react-router-dom';
import { Closing, type ClosingCopy } from './LandingPage/Closing';
import { Nav } from './LandingPage/Nav';
import { WideReveal } from './LandingPage/WideReveal';
import { h2, wrap } from './LandingPage/ui';

export const SiteShell: React.FC<{ closing?: ClosingCopy | null; children: React.ReactNode }> = ({ closing, children }) => (
  <div className="site min-h-screen overflow-x-clip pt-3 md:pt-5">
    <Nav />
    {children}
    <div className="h-28 md:h-40" />
    <Closing copy={closing} />
  </div>
);

interface Crumb { name: string; to: string }

export const Breadcrumb: React.FC<{ name?: string; parent?: Crumb }> = ({ name, parent }) => (
  <nav aria-label="Breadcrumb" className="text-sm text-[#6B6657]">
    <ol className="flex flex-wrap items-center justify-center gap-x-2">
      {[{ name: 'Home', to: '/' }, ...(parent ? [parent] : [])].map((crumb, i) => (
        <React.Fragment key={crumb.to}>
          {i > 0 && <li aria-hidden="true">/</li>}
          <li><Link to={crumb.to} className="inline-flex items-center justify-center underline-offset-4 hover:underline">{crumb.name}</Link></li>
        </React.Fragment>
      ))}
      {name && <li aria-hidden="true">/</li>}
      {name && <li aria-current="page" className="text-text">{name}</li>}
    </ol>
  </nav>
);

interface PageHeroProps {
  title: string;
  intro?: React.ReactNode;
  name?: string;
  parent?: Crumb;
  actions?: React.ReactNode;
  children?: React.ReactNode;
}

export const PageHero: React.FC<PageHeroProps> = ({ title, intro, name, parent, actions, children }) => (
  <header className="px-5 pt-10 text-center md:pt-14">
    <Breadcrumb name={name} parent={parent} />
    <h1 className="mx-auto mt-5 max-w-[1000px] break-words font-headline text-[44px] font-bold leading-[0.98] md:text-[clamp(56px,6vw,88px)]">{title}</h1>
    {intro && <p className="mx-auto mt-6 max-w-[680px] text-lg leading-relaxed text-textMuted md:text-xl md:leading-relaxed">{intro}</p>}
    {actions && <div className="mx-auto mt-7 flex max-w-[340px] flex-col justify-center gap-3 sm:max-w-none sm:flex-row">{actions}</div>}
    {children}
  </header>
);

interface PublicPageProps extends Omit<PageHeroProps, 'children'> {
  visual?: React.ReactNode;
  closing?: ClosingCopy | null;
  children: React.ReactNode;
}

export const PublicPage: React.FC<PublicPageProps> = ({ visual, closing, children, ...hero }) => (
  <SiteShell closing={closing}>
    <PageHero {...hero} />
    {visual && <WideReveal className="mt-10 md:mt-12">{visual}</WideReveal>}
    {children}
  </SiteShell>
);

interface SectionProps {
  id?: string;
  title: string;
  answer?: React.ReactNode;
  wide?: boolean;
  children?: React.ReactNode;
}

export const Section: React.FC<SectionProps> = ({ id, title, answer, wide, children }) => (
  <section id={id} className={`${wrap} scroll-mt-24 pt-24 md:pt-36 ${wide ? '' : 'grid gap-6 lg:grid-cols-[1fr_1.5fr] lg:gap-20'}`}>
    <h2 className={`${h2} ${wide ? 'max-w-[820px]' : '!text-[36px] md:!text-[52px] lg:sticky lg:top-28 lg:self-start'}`}>{title}</h2>
    <div className={`min-w-0 ${wide ? 'mt-6' : ''}`}>
      {answer && <p className="max-w-[720px] text-lg leading-relaxed text-textMuted md:text-xl md:leading-relaxed">{answer}</p>}
      {children}
    </div>
  </section>
);

export const DataTable: React.FC<{ caption: string; head: string[]; rows: React.ReactNode[][] }> = ({ caption, head, rows }) => (
  <div tabIndex={0} role="region" aria-label={caption} className="overflow-x-auto rounded-[2rem] bg-surface [&:not(:first-child)]:mt-8">
    <table className="w-full min-w-[560px] text-left">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="border-b border-outline">
          {head.map((cell) => <th key={cell} scope="col" className="px-6 py-5 text-sm font-semibold text-[#6B6657] md:px-8">{cell}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => (
          <tr key={i} className="border-b border-outline last:border-0">
            {row.map((cell, j) => j === 0
              ? <th key={j} scope="row" className="px-6 py-5 align-top text-[17px] font-semibold md:px-8">{cell}</th>
              : <td key={j} className="px-6 py-5 align-top text-[17px] leading-relaxed text-textMuted md:px-8">{cell}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const inlineLink = 'font-semibold text-text underline decoration-sungold decoration-2 underline-offset-4';
export const textLink = `inline-flex items-center ${inlineLink}`;
export const mainAction = 'inline-flex h-12 items-center justify-center rounded-full bg-sungold px-6 font-semibold text-[#1B1811] transition-colors hover:bg-[#E9B600] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B1811]';
