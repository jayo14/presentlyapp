import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CHECKED_ON, COMPETITORS, type Competitor } from '../../data/competitors';
import { ink, quiet } from '../LandingPage/ui';
import { NotFound } from '../NotFound';
import { PublicPage, Section } from '../PublicPage';
import { SEO } from '../SEO';
import { SITE_URL } from '../seo/seoConfig';
import { CheckList, ComparisonTable, FaqSection, RelatedLinks, StartFreeButton } from '../marketing/blocks';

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
      <PublicPage
        name={item.name}
        title={item.heading}
        intro={item.intro}
        parent={HUB}
        closing={{ title: 'Try Presently in one course.', text: 'The free plan covers one course with unlimited students and sessions. Your students pay nothing.', actions: <StartFreeButton /> }}
        actions={<><Link to="/register" className={ink}>Start free as a lecturer</Link><Link to="/pricing" className={quiet}>See prices</Link></>}
      >
        <p className="mx-auto mt-8 max-w-[680px] px-5 text-center text-[15px] leading-relaxed text-[#6B6657]">
          We make Presently, so weigh that as you read. {item.name} details come from its own website, checked {CHECKED_ON}. Confirm with the provider before you decide.
        </p>

        <Section title={`Why choose Presently over ${item.name}`}><CheckList items={item.presently} /></Section>

        <Section wide title="Side by side.">
          <ComparisonTable caption={`${item.name} and Presently compared, checked ${CHECKED_ON}`} left={item.name} right="Presently" rows={item.rows} />
        </Section>

        <Section title={`What ${item.name} does that Presently does not`}>
          <ul className="list-disc space-y-4 pl-5 text-lg leading-relaxed text-textMuted md:text-xl md:leading-relaxed">
            {item.stronger.map((point) => <li key={point}>{point}</li>)}
          </ul>
        </Section>

        <Section title="Which should you choose?">
          <dl className="space-y-8">
            <div>
              <dt className="font-headline text-[28px] font-bold leading-tight">Choose Presently if</dt>
              <dd className="mt-2 max-w-[640px] text-lg leading-relaxed text-textMuted">{item.choosePresently}</dd>
            </div>
            <div>
              <dt className="font-headline text-[28px] font-bold leading-tight">Choose {item.name} if</dt>
              <dd className="mt-2 max-w-[640px] text-lg leading-relaxed text-textMuted">{item.chooseThem}</dd>
            </div>
          </dl>
          <p className="mt-8 max-w-[640px] leading-relaxed text-[#6B6657]">
            No tool makes cheating impossible. A Presently register is strong evidence, not proof, and GPS can drift in a concrete hall.
          </p>
        </Section>

        <FaqSection items={item.faq} />

        <Section title="Sources">
          <ul className="space-y-2 leading-relaxed text-textMuted">
            {item.sources.map(([label, url]) => (
              <li key={url} className="break-words">{label}: {url.replace('https://', '').replace(/\/$/, '')}, checked {CHECKED_ON}</li>
            ))}
          </ul>
        </Section>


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
