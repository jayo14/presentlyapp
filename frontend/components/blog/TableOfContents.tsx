import React, { useMemo } from 'react';

import { extractHeadings } from '../../src/lib/mdx';

export const TableOfContents: React.FC<{ content: string }> = ({ content }) => {
  const headings = useMemo(() => extractHeadings(content).filter(({ level }) => level === 2), [content]);
  if (!headings.length) return null;

  return (
    <nav aria-label="In this article">
      <h2 className="font-headline font-semibold text-text">In this article</h2>
      <ul className="mt-2">
        {headings.map(({ id, text }) => (
          <li key={id}>
            <a href={`#${id}`} className="flex items-center py-1.5 leading-snug text-textMuted underline-offset-4 hover:text-text hover:underline">{text}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
};
