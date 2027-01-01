import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CHECKED_ON, COMPETITORS, type Competitor } from '../../data/competitors';
import { NotFound } from '../NotFound';
import { PublicPage, Section, inlineLink } from '../PublicPage';
import { SEO } from '../SEO';
import { SITE_URL } from '../seo/seoConfig';
import { CheckList, ComparisonTable, FaqSection, RelatedLinks, StartFree } from '../marketing/blocks';

export const HUB = { name: 'Compare', to: '/compare/lecture-attendance-nigeria' };

export const compareBreadcrumbs = (name: string, path: string) => [
  { name: 'Home', url: `${SITE_URL}/` },
  { name: HUB.name, url: `${SITE_URL}${HUB.to}` },
  { name, url: `${SITE_URL}${path}` },
];

const Alternative: React.FC<{ item: Competitor }> = ({ item }) => {
  const path = `/alternatives/${item.slug}`;
  return (
    <>
      <SEO
        title={item.title}
        description={item.description}
        canonicalPath={path}
        faq={item.faq}
        breadcrumbs={compareBreadcrumbs(item.name, path)}
      />
      <PublicPage name={item.name} title={item.heading} intro={item.intro} parent={HUB}>
        <p className="mt-6 max-w-3xl rounded-2xl border border-outline bg-surface px-5 py-4 leading-relaxed text-textMuted">
          We make Presently, so read this with that in mind. {item.name} details come from <a className={inlineLink} href={item.site} target="_blank" rel="noopener">its own website</a>, checked {CHECKED_ON}. Confirm with the provider before you decide.
        </p>

        <Section title="Side by side">
          <ComparisonTable caption={`${item.name} and Presently compared, checked ${CHECKED_ON}`} left={item.name} right="Presently" rows={item.rows} />
        </Section>

        <div className="grid gap-x-12 md:grid-cols-2">
          <Section title={`Where ${item.name} is stronger`}><CheckList items={item.stronger} /></Section>
          <Section title="Where Presently is stronger"><CheckList items={item.presently} /></Section>
        </div>

        <Section title="Which should you choose?">
          <dl className="mt-6 max-w-3xl space-y-6">
            <div>
              <dt className="font-headline text-lg font-semibold">Choose {item.name} if</dt>
              <dd className="mt-1 leading-relaxed text-textMuted">{item.chooseThem}</dd>
            </div>
            <div>
              <dt className="font-headline text-lg font-semibold">Choose Presently if</dt>
              <dd className="mt-1 leading-relaxed text-textMuted">{item.choosePresently}</dd>
            </div>
          </dl>
          <p className="mt-6 max-w-3xl leading-relaxed text-textMuted">
            Neither choice makes cheating impossible. A Presently register is strong evidence, not proof, and GPS can drift in a concrete hall.
          </p>
        </Section>

        <FaqSection items={item.faq} />

        <Section title="Sources">
          <ul className="mt-4 space-y-1 text-textMuted">
            {item.sources.map(([label, url]) => (
              <li key={url}><a className={`${inlineLink} inline-flex items-center`} href={url} target="_blank" rel="noopener">{label}</a>, checked {CHECKED_ON}</li>
            ))}
          </ul>
        </Section>

        <StartFree title="Try Presently in one course." text="The free plan covers one course with unlimited students and sessions. Your students pay nothing." />

        <RelatedLinks
          links={[
            [HUB.to, 'Compare the other options', 'Paper, Attenova, Zentor, Ueno and more on one page'],
            ['/for-lecturers', 'Presently for lecturers', 'How a session runs, from the code on the board to the register'],
            ['/blog/what-to-check-before-trusting-an-attendance-app', 'What to check before trusting an attendance app', 'Questions to ask any provider, including us'],
          ]}
        />
      </PublicPage>
    </>
  );
};

export const AlternativePage: React.FC = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const item = COMPETITORS.find((competitor) => competitor.slug === slug);
  return item ? <Alternative item={item} /> : <NotFound onBack={() => navigate('/')} />;
};
