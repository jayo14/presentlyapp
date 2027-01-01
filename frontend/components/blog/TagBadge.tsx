import React from 'react';
import { Link, useLocation } from 'react-router-dom';

import type { Tag } from '../../src/types/blog';

interface TagBadgeProps {
  tag: Tag;
  active?: boolean;
}

export const TagBadge: React.FC<TagBadgeProps> = ({ tag, active = false }) => {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  params.set('tag', tag.slug);
  const target = `/blog?${params.toString()}`;

  return (
    <Link
      to={target}
      className={[
        'inline-flex items-center rounded-full border px-4 text-sm font-medium transition-colors',
        active
          ? 'border-text bg-text text-background'
          : 'border-outline text-textMuted hover:border-text hover:text-text',
      ].join(' ')}
    >
      {tag.name}
    </Link>
  );
};
