import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { Faq } from '../LandingPage/Faq';
import { Row, gold } from '../LandingPage/ui';
import { Section } from '../PublicPage';

export const CAMPUS_DEMO = 'mailto:support@getpresently.com.ng?subject=Campus%20demo%20request';

export type FaqItem = { q: string; a: string };

export const FaqSection: React.FC<{ items: ReadonlyArray<FaqItem> }> = ({ items }) => (
  <Faq items={items.map(({ q, a }) => [q, a] as const)} title="Common questions" className="pt-24 md:pt-36" />
);

export const StartFreeButton: React.FC<{ label?: string }> = ({ label = 'Start free with one course' }) => (
  <Link to="/register" className={`${gold} focus-visible:outline-white`}>{label}</Link>
);

export const DemoButton: React.FC = () => (
  <a href={CAMPUS_DEMO} className={`${gold} focus-visible:outline-white`}>Request a campus demo</a>
);

export const Steps: React.FC<{ items: ReadonlyArray<readonly [string, string]> }> = ({ items }) => (
  <ol className="space-y-12">
    {items.map(([title, text], i) => (
      <li key={title}>
        <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center rounded-full bg-sungold text-lg font-bold text-[#1B1811]">{i + 1}</span>
        <h3 className="mt-4 font-headline text-[28px] font-bold leading-[1.05] md:text-[36px]">{title}</h3>
        <p className="mt-2 max-w-[560px] text-lg leading-relaxed text-textMuted">{text}</p>
      </li>
    ))}
  </ol>
);

export const CheckList: React.FC<{ items: string[] }> = ({ items }) => (
  <ul className="space-y-4">
    {items.map((item) => (
      <li key={item} className="flex gap-3 text-lg leading-relaxed text-textMuted md:text-xl md:leading-relaxed">
        <Check size={20} aria-hidden="true" className="mt-1.5 shrink-0 text-[#8A6A00]" />
        {item}
      </li>
    ))}
  </ul>
);

export const ComparisonTable: React.FC<{ caption: string; left: string; right: string; rows: ReadonlyArray<readonly [string, string, string]> }> = ({ caption, left, right, rows }) => (
  <div className="mt-8 overflow-hidden rounded-[2rem] bg-surface md:mt-10">
    <table role="table" className="block w-full text-left md:table md:table-fixed">
      <caption className="sr-only">{caption}</caption>
      <thead role="rowgroup" className="hidden md:table-header-group">
        <tr role="row" className="border-b border-outline">
          <th role="columnheader" scope="col" className="w-1/4 px-6 py-5"><span className="sr-only">What is compared</span></th>
          <th role="columnheader" scope="col" className="px-8 py-6 font-headline text-2xl font-bold">{left}</th>
          <th role="columnheader" scope="col" className="bg-[#FDF3CC] px-8 py-6 font-headline text-2xl font-bold">{right}</th>
        </tr>
      </thead>
      <tbody role="rowgroup" className="block md:table-row-group">
        {rows.map(([label, a, b]) => (
          <tr key={label} role="row" className="block border-b border-outline last:border-0 md:table-row">
            <th role="rowheader" scope="row" className="block px-5 pt-5 align-top font-headline font-semibold md:table-cell md:px-8 md:py-6">{label}</th>
            <td role="cell" className="block px-5 py-3 align-top leading-relaxed text-textMuted md:table-cell md:px-8 md:py-6">
              <span aria-hidden="true" className="block text-sm font-semibold text-text md:hidden">{left}</span>{a}
            </td>
            <td role="cell" className="block bg-[#FDF3CC] px-5 py-3 align-top leading-relaxed text-text md:table-cell md:px-8 md:py-6">
              <span aria-hidden="true" className="block text-sm font-semibold md:hidden">{right}</span>{b}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const SampleRegister: React.FC = () => (
  <figure className="flex flex-col items-center bg-sungold px-[9%] py-10 md:py-16">
    <div className="w-full max-w-[460px] rounded-[28px] bg-white p-5 text-[#1B1811] md:p-7">
      <p className="text-sm text-[#6B6657]">CSC 301, LT-02</p>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        {[['Present', '86'], ['Missing', '53'], ['Flagged', '3']].map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse rounded-xl bg-[#F5F2EB] py-3">
            <dt className="text-xs text-[#4A4637]">{label}</dt>
            <dd className="font-headline text-3xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 divide-y divide-[#EFEADD]">
        <Row name="Amaka Obi" meta="10:02 AM" tag="Present" />
        <Row name="Tunde Bello" meta="Same phone as Amaka" tag="Flagged" tone="warn" />
        <Row name="Ife Adeyemi" meta="Marked by hand" tag="Present" />
      </div>
    </div>
    <figcaption className="mt-5 text-center text-sm font-medium text-[#1B1811]">Example data, not a real class</figcaption>
  </figure>
);

export const Photo: React.FC<{ src: string; srcSet?: string; alt: string; width: number; height: number; position?: string }> = ({ position = 'object-center', ...image }) => (
  <img {...image} sizes="100vw" fetchPriority="high" className={`h-[420px] w-full object-cover md:h-[min(72vh,680px)] ${position}`} />
);

export const RelatedLinks: React.FC<{ title?: string; links: ReadonlyArray<readonly [string, string, string]> }> = ({ title = 'Read next', links }) => (
  <Section title={title}>
    <ul className="divide-y divide-outline border-y border-outline">
      {links.map(([to, label, text]) => (
        <li key={to}>
          <Link to={to} className="group flex items-center justify-between gap-6 py-6">
            <span>
              <span className="block font-headline text-2xl font-bold underline-offset-4 group-hover:underline">{label}</span>
              <span className="mt-1.5 block text-lg text-textMuted">{text}</span>
            </span>
            <ArrowRight size={20} aria-hidden="true" className="shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
          </Link>
        </li>
      ))}
    </ul>
  </Section>
);
