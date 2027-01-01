import React from 'react';
import { Link } from 'react-router-dom';

import type { Post } from '../../src/types/blog';
import { postMeta } from './PostCard';
import { PostCover } from './PostCover';

export const PostHeader: React.FC<{ post: Post }> = ({ post }) => (
  <header>
    <nav aria-label="Breadcrumb" className="text-sm text-textMuted">
      <ol className="flex items-center gap-2">
        <li><Link to="/" className="inline-flex items-center underline-offset-4 hover:underline">Home</Link></li>
        <li aria-hidden="true">/</li>
        <li><Link to="/blog" className="inline-flex items-center underline-offset-4 hover:underline">Blog</Link></li>
      </ol>
    </nav>
    <h1 className="mt-4 max-w-4xl break-words font-headline text-4xl font-bold leading-[1.05] text-text text-balance md:text-6xl">{post.title}</h1>
    <p className="mt-5 max-w-2xl text-lg leading-relaxed text-textMuted md:text-xl">{post.excerpt}</p>
    <p className="mt-6 text-textMuted">{postMeta(post)}</p>
    <PostCover post={post} large className="mt-10 h-64 rounded-[2rem] md:h-[420px]" />
  </header>
);
