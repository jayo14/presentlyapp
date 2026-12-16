import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_OG_IMAGE,
  DEFAULT_TITLE,
  SITE_URL,
  TITLE_TEMPLATE,
  TWITTER_HANDLE,
} from './seo/seoConfig';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  url?: string;
  canonicalPath?: string;
  type?: 'website' | 'article';
  /** Prevent search-engine indexing while still allowing social-preview crawlers to read OG tags */
  noIndex?: boolean;
  jsonLd?: Record<string, unknown>;
  /** Breadcrumb items for BreadcrumbList schema: [{ name, url }] */
  breadcrumbs?: Array<{ name: string; url: string }>;
}

export const SEO: React.FC<SEOProps> = ({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  keywords = 'gps attendance system, nigerian universities, university attendance software, location verified attendance, anti proxy attendance',
  image = DEFAULT_OG_IMAGE,
  url,
  canonicalPath,
  type = 'website',
  noIndex = false,
  jsonLd,
  breadcrumbs,
}) => {
  const location = useLocation();
  // SEO: Build canonical URL from route when explicit URL is not provided.
  const computedPath = canonicalPath || location.pathname;
  const canonicalUrl = url || `${SITE_URL}${computedPath}`;

  // SEO: Breadcrumb path from canonical path when breadcrumbs not explicitly provided.
  const defaultBreadcrumbs = breadcrumbs || buildDefaultBreadcrumbs(computedPath);

  // SEO: Normalize title into default + template format.
  const fullTitle =
    title === DEFAULT_TITLE
      ? DEFAULT_TITLE
      : TITLE_TEMPLATE.replace('%s', title.replace(/\s*\|\s*Presently$/, ''));

  // SEO: WebPage schema for every public page.
  const webPageJSONLD = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${canonicalUrl}#webpage`,
    name: fullTitle,
    description,
    url: canonicalUrl,
    isPartOf: {
      '@id': `${SITE_URL}#website`,
    },
    publisher: {
      '@id': `${SITE_URL}#organization`,
    },
    inLanguage: 'en-NG',
    isAccessibleForFree: true,
  };

  // SEO: BreadcrumbList schema matching exact route hierarchy.
  const breadcrumbListJSONLD = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: defaultBreadcrumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: crumb.url,
    })),
  };

  // SEO: Organization schema provides global brand context.
  const schemaOrgJSONLD = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Presently',
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    sameAs: [
      'https://x.com/PresentlyNG',
    ],
    description,
  };

  // SEO: WebApplication schema establishes educational software entity.
  const softwareAppJSONLD = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Presently Attendance Management Platform',
    applicationCategory: 'EducationalApplication',
    operatingSystem: 'All modern web browsers',
    url: SITE_URL,
    description,
  };

  // SEO: WebSite schema supports sitelinks context.
  const websiteSchemaJSONLD = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Presently',
    url: SITE_URL,
  };

  return (
    <Helmet>
      {/* SEO: Primary metadata */}
      {/* Primary Meta Tags */}
      <title>{fullTitle}</title>
      <meta name="title" content={fullTitle} />
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      <meta name="robots" content={noIndex ? 'noindex, nofollow' : 'index, follow'} />

      {/* SEO: Open Graph tags */}
      {/* Open Graph / Facebook */}
      <meta property="og:type" content={type} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={image} />
      <meta property="og:site_name" content="Presently" />

      {/* SEO: Twitter cards */}
      {/* Twitter */}
      <meta property="twitter:card" content="summary_large_image" />
      <meta property="twitter:url" content={canonicalUrl} />
      <meta property="twitter:title" content={fullTitle} />
      <meta property="twitter:description" content={description} />
      <meta property="twitter:image" content={image} />
      <meta name="twitter:site" content={TWITTER_HANDLE} />

      {/* SEO: Canonical URL */}
      {/* Canonical URL */}
      <link rel="canonical" href={canonicalUrl} />

      {/* SEO: Structured data */}
      {/* Schema.org JSON-LD */}
      <script type="application/ld+json">
        {JSON.stringify(schemaOrgJSONLD)}
      </script>
      <script type="application/ld+json">
        {JSON.stringify(softwareAppJSONLD)}
      </script>
      <script type="application/ld+json">
        {JSON.stringify(websiteSchemaJSONLD)}
      </script>
      <script type="application/ld+json">
        {JSON.stringify(webPageJSONLD)}
      </script>
      <script type="application/ld+json">
        {JSON.stringify(breadcrumbListJSONLD)}
      </script>
      {jsonLd && <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>}
    </Helmet>
  );
};

// Build default breadcrumbs from URL path.
function buildDefaultBreadcrumbs(pathname: string): Array<{ name: string; url: string }> {
  const crumbs: Array<{ name: string; url: string }> = [
    { name: 'Home', url: `${SITE_URL}/` },
  ];

  const segments = pathname.split('/').filter(Boolean);
  let currentPath = '';

  segments.forEach((segment) => {
    currentPath += `/${segment}`;
    const labelMap: Record<string, string> = {
      features: 'Features',
      'how-it-works': 'How It Works',
      pricing: 'Pricing',
      documentation: 'Documentation',
      blog: 'Blog',
      volunteers: 'Volunteers',
      privacy: 'Privacy Policy',
      terms: 'Terms of Service',
      'check-in': 'Check In',
      'accept-invite': 'Accept Invite',
      login: 'Login',
      register: 'Register',
    };
    crumbs.push({
      name: labelMap[segment] || segment.charAt(0).toUpperCase() + segment.slice(1),
      url: `${SITE_URL}${currentPath}`,
    });
  });

  return crumbs;
}
