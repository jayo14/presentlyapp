import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Plus } from 'lucide-react';
import { Row } from '../LandingPage/ui';
import { Section } from '../PublicPage';

export const CAMPUS_DEMO = 'mailto:support@getpresently.com.ng?subject=Campus%20demo%20request';

export type FaqItem = { q: string; a: string };

export const FaqSection: React.FC<{ items: FaqItem[] }> = ({ items }) => (
  <Section id="faq" title="Common questions">
    <div className="mt-6 max-w-3xl divide-y divide-outline border-y border-outline">
      {items.map(({ q, a }) => (
        <details key={q} className="group">
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text [&::-webkit-details-marker]:hidden">
            <h3 className="font-headline text-lg font-semibold">{q}</h3>
            <Plus size={20} aria-hidden="true" className="shrink-0 transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none" />
          </summary>
          <p className="pb-6 pr-8 leading-relaxed text-textMuted">{a}</p>
        </details>
      ))}
    </div>
  </Section>
);

export const StartFree: React.FC<{ title: string; text: string; children?: React.ReactNode }> = ({ title, text, children }) => (
  <section className="mt-20 rounded-[2rem] bg-[#1B1811] p-7 text-[#FBF9F4] md:p-12">
    <h2 className="max-w-2xl font-headline text-3xl font-bold leading-tight md:text-4xl">{title}</h2>
    <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#D9D2BD]">{text}</p>
    <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
      {children ?? <StartFreeButton />}
    </div>
  </section>
);

export const StartFreeButton: React.FC<{ label?: string }> = ({ label = 'Start free with one course' }) => (
  <Link to="/register" className="inline-flex h-14 items-center rounded-full bg-sungold px-7 font-semibold text-presently-black transition-colors hover:bg-[#E9B600] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
    {label}
  </Link>
);

export const DemoButton: React.FC = () => (
  <a href={CAMPUS_DEMO} className="inline-flex h-14 items-center rounded-full bg-sungold px-7 font-semibold text-presently-black transition-colors hover:bg-[#E9B600] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
    Request a campus demo
  </a>
);

export const bandLink = 'inline-flex items-center font-semibold text-[#FBF9F4] underline decoration-sungold decoration-2 underline-offset-4';

export const Steps: React.FC<{ items: ReadonlyArray<readonly [string, string]> }> = ({ items }) => (
  <ol className="mt-6 space-y-4">
    {items.map(([title, text], i) => (
      <li key={title} className="flex gap-5 rounded-2xl border border-outline bg-surface p-6">
        <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sungold font-bold text-presently-black">{i + 1}</span>
        <div>
          <h3 className="font-headline text-lg font-semibold">{title}</h3>
          <p className="mt-1 leading-relaxed text-textMuted">{text}</p>
        </div>
      </li>
    ))}
  </ol>
);

export const CheckList: React.FC<{ items: string[] }> = ({ items }) => (
  <ul className="mt-5 space-y-3">
    {items.map((item) => (
      <li key={item} className="flex gap-3 leading-relaxed text-textMuted">
        <Check size={20} aria-hidden="true" className="mt-1 shrink-0 text-text" />
        {item}
      </li>
    ))}
  </ul>
);

export const ComparisonTable: React.FC<{ caption: string; left: string; right: string; rows: ReadonlyArray<readonly [string, string, string]> }> = ({ caption, left, right, rows }) => (
  <div className="mt-6 overflow-hidden rounded-2xl border border-outline bg-surface">
    <table role="table" className="block w-full text-left md:table md:table-fixed">
      <caption className="sr-only">{caption}</caption>
      <thead role="rowgroup" className="hidden md:table-header-group">
        <tr role="row" className="border-b border-outline">
          <th role="columnheader" scope="col" className="w-1/4 px-6 py-5"><span className="sr-only">What is compared</span></th>
          <th role="columnheader" scope="col" className="px-6 py-5 font-headline text-lg font-bold">{left}</th>
          <th role="columnheader" scope="col" className="bg-sungold/15 px-6 py-5 font-headline text-lg font-bold">{right}</th>
        </tr>
      </thead>
      <tbody role="rowgroup" className="block md:table-row-group">
        {rows.map(([label, a, b]) => (
          <tr key={label} role="row" className="block border-b border-outline last:border-0 md:table-row">
            <th role="rowheader" scope="row" className="block px-5 pt-5 align-top font-headline font-semibold md:table-cell md:px-6 md:py-5">{label}</th>
            <td role="cell" className="block px-5 py-3 align-top leading-relaxed text-textMuted md:table-cell md:px-6 md:py-5">
              <span aria-hidden="true" className="block text-sm font-semibold text-text md:hidden">{left}</span>{a}
            </td>
            <td role="cell" className="block bg-sungold/15 px-5 py-3 align-top leading-relaxed text-text md:table-cell md:px-6 md:py-5">
              <span aria-hidden="true" className="block text-sm font-semibold md:hidden">{right}</span>{b}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const SampleRegister: React.FC = () => (
  <figure className="w-full min-w-0 max-w-md justify-self-center rounded-[2rem] bg-sungold p-5 md:p-7">
    <div className="rounded-3xl bg-white p-5 text-[#1B1811]">
      <p className="text-sm text-[#6B6657]">CSC 301, LT-02</p>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        {[['Present', '86'], ['Missing', '53'], ['Flagged', '3']].map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse rounded-xl bg-[#F5F2EB] py-3">
            <dt className="text-xs text-[#4A4637]">{label}</dt>
            <dd className="font-headline text-2xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 divide-y divide-[#EFEADD]">
        <Row name="Amaka Obi" meta="10:02 AM" tag="Present" />
        <Row name="Tunde Bello" meta="10:04 AM" tag="Flagged" tone="warn" />
        <Row name="Ife Adeyemi" meta="Marked by hand" tag="Present" />
      </div>
    </div>
    <figcaption className="mt-4 text-center text-sm font-medium text-presently-black">Example data, not a real class</figcaption>
  </figure>
);

export const Photo: React.FC<{ src: string; alt: string; width: number; height: number; position?: string }> = ({ src, alt, width, height, position = 'object-center' }) => (
  <img src={src} alt={alt} width={width} height={height} fetchPriority="high" className={`h-[320px] w-full rounded-[2rem] object-cover lg:h-[440px] ${position}`} />
);

export const RelatedLinks: React.FC<{ title?: string; links: ReadonlyArray<readonly [string, string, string]> }> = ({ title = 'Read next', links }) => (
  <Section title={title}>
    <ul className="mt-6 divide-y divide-outline border-y border-outline">
      {links.map(([to, label, text]) => (
        <li key={to}>
          <Link to={to} className="group flex items-center justify-between gap-6 py-5">
            <span>
              <span className="block font-headline text-lg font-semibold underline-offset-4 group-hover:underline">{label}</span>
              <span className="mt-1 block text-textMuted">{text}</span>
            </span>
            <ArrowRight size={20} aria-hidden="true" className="shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
          </Link>
        </li>
      ))}
    </ul>
  </Section>
);
