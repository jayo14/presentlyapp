import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_OG_IMAGE,
  DEFAULT_TITLE,
  SITE_URL,
  SUPPORT_EMAIL,
  TITLE_TEMPLATE,
  TWITTER_HANDLE,
  isPrivatePath,
} from './seo/seoConfig';

type Schema = Record<string, unknown>;

interface SEOProps {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  canonicalPath?: string;
  type?: 'website' | 'article';
  noIndex?: boolean;
  pageType?: 'WebPage' | 'AboutPage' | 'CollectionPage';
  software?: boolean;
  faq?: ReadonlyArray<{ q: string; a: string }>;
  jsonLd?: Schema;
  breadcrumbs?: Array<{ name: string; url: string }>;
}

const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const SOFTWARE_ID = `${SITE_URL}/#software`;

const BREADCRUMB_NAMES: Record<string, string> = {
  features: 'Features',
  'how-it-works': 'How it works',
  pricing: 'Pricing',
  documentation: 'Documentation',
  about: 'About',
  blog: 'Blog',
  volunteers: 'Volunteers',
  'for-lecturers': 'For lecturers',
  'for-departments': 'For departments',
  'for-class-reps': 'For class reps',
  privacy: 'Privacy Policy',
  terms: 'Terms of Service',
};

const organization: Schema = {
  '@type': 'Organization',
  '@id': ORGANIZATION_ID,
  name: 'Presently',
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/logo.png`,
  sameAs: ['https://x.com/PresentlyNG'],
  contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: SUPPORT_EMAIL },
};

const website: Schema = {
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  name: 'Presently',
  url: `${SITE_URL}/`,
  inLanguage: 'en-NG',
  publisher: { '@id': ORGANIZATION_ID },
};

const softwareApplication: Schema = {
  '@type': 'SoftwareApplication',
  '@id': SOFTWARE_ID,
  name: 'Presently',
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'Web browser',
  url: `${SITE_URL}/`,
  publisher: { '@id': ORGANIZATION_ID },
  offers: [
    { '@type': 'Offer', name: 'Free', price: '0', priceCurrency: 'NGN', url: `${SITE_URL}/pricing` },
    { '@type': 'Offer', name: 'Lecturer Pro', price: '3000', priceCurrency: 'NGN', url: `${SITE_URL}/pricing` },
  ],
};

export const SEO: React.FC<SEOProps> = ({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  image = DEFAULT_OG_IMAGE,
  url,
  canonicalPath,
  type = 'website',
  noIndex = false,
  pageType = 'WebPage',
  software = false,
  faq,
  jsonLd,
  breadcrumbs,
}) => {
  const { pathname } = useLocation();
  const path = canonicalPath || pathname.replace(/\/+$/, '') || '/';
  const canonicalUrl = url || `${SITE_URL}${path}`;
  const hidden = noIndex || isPrivatePath(pathname);
  const fullTitle =
    title === DEFAULT_TITLE ? title : TITLE_TEMPLATE.replace('%s', title.replace(/\s*\|\s*Presently$/, ''));
  const crumbs = breadcrumbs || defaultBreadcrumbs(path);

  const graph: Schema[] = [
    organization,
    website,
    {
      '@type': pageType,
      '@id': `${canonicalUrl}#webpage`,
      name: fullTitle,
      description,
      url: canonicalUrl,
      inLanguage: 'en-NG',
      isPartOf: { '@id': WEBSITE_ID },
      ...(software ? { about: { '@id': SOFTWARE_ID } } : {}),
      ...(crumbs.length > 1 ? { breadcrumb: { '@id': `${canonicalUrl}#breadcrumb` } } : {}),
    },
  ];
  if (software) graph.push(softwareApplication);
  if (crumbs.length > 1) {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${canonicalUrl}#breadcrumb`,
      itemListElement: crumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.name,
        item: crumb.url,
      })),
    });
  }
  if (faq) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${canonicalUrl}#faq`,
      isPartOf: { '@id': `${canonicalUrl}#webpage` },
      mainEntity: faq.map(({ q, a }) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      })),
    });
  }
  if (jsonLd) graph.push(jsonLd);

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="robots" content={hidden ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'} />
      {!hidden && <link rel="canonical" href={canonicalUrl} />}

      <meta property="og:type" content={type} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />
      {image === DEFAULT_OG_IMAGE && <meta property="og:image:width" content="1200" />}
      {image === DEFAULT_OG_IMAGE && <meta property="og:image:height" content="630" />}
      <meta property="og:site_name" content="Presently" />
      <meta property="og:locale" content="en_NG" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
      <meta name="twitter:site" content={TWITTER_HANDLE} />

      {!hidden && (
        <script type="application/ld+json">
          {JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}
        </script>
      )}
    </Helmet>
  );
};

function defaultBreadcrumbs(path: string): Array<{ name: string; url: string }> {
  const crumbs = [{ name: 'Home', url: `${SITE_URL}/` }];
  let current = '';
  for (const segment of path.split('/').filter(Boolean)) {
    current += `/${segment}`;
    crumbs.push({
      name: BREADCRUMB_NAMES[segment] || segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, ' '),
      url: `${SITE_URL}${current}`,
    });
  }
  return crumbs;
}
