import React from 'react';
import { Link } from 'react-router-dom';

import type { Post } from '../../src/types/blog';
import { PostCover } from './PostCover';

export const formatPostDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

export const postMeta = (post: Post) =>
  [post.author_name, formatPostDate(post.published_at), `${post.reading_time} min read`].filter(Boolean).join(', ');

export const PostCard: React.FC<{ post: Post; lead?: boolean }> = ({ post, lead = false }) => (
  <article className={`group relative grid h-full overflow-hidden rounded-[2rem] bg-surface ${lead ? 'lg:grid-cols-[1.2fr_1fr]' : 'grid-rows-[auto_1fr]'}`}>
    <PostCover post={post} large={lead} className={lead ? 'h-64 md:h-80 lg:h-full lg:min-h-[420px]' : 'h-56 md:h-64'} />
    <div className={`flex flex-col p-6 md:p-8 ${lead ? 'lg:justify-end lg:p-10' : ''}`}>
      <h2 className={`font-headline font-bold leading-tight text-text ${lead ? 'text-3xl md:text-4xl' : 'text-2xl'}`}>
        <Link to={`/blog/${post.slug}`} className="inline underline-offset-4 after:absolute after:inset-0 after:rounded-[2rem] focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:-outline-offset-4 focus-visible:after:outline-text group-hover:underline">
          {post.title}
        </Link>
      </h2>
      <p className="mt-3 leading-relaxed text-textMuted">{post.excerpt}</p>
      <p className={`text-sm text-textMuted ${lead ? 'mt-8' : 'mt-auto pt-6'}`}>{postMeta(post)}</p>
    </div>
  </article>
);
