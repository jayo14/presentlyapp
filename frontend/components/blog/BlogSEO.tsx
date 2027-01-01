import React from 'react';

import { SEO } from '../SEO';

interface BlogSEOProps {
  title: string;
  description: string;
  canonicalPath: string;
  type?: 'website' | 'article';
  image?: string;
  jsonLd?: Record<string, unknown>;
  noIndex?: boolean;
  breadcrumbs?: Array<{ name: string; url: string }>;
}

export const BlogSEO: React.FC<BlogSEOProps> = ({
  title,
  description,
  canonicalPath,
  type = 'website',
  image,
  jsonLd,
  noIndex,
  breadcrumbs,
}) => {
  return (
    <SEO
      title={title}
      description={description}
      canonicalPath={canonicalPath}
      type={type}
      image={image}
      jsonLd={jsonLd}
      noIndex={noIndex}
      breadcrumbs={breadcrumbs}
    />
  );
};
