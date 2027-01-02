import React from 'react';

import type { Post } from '../../src/types/blog';
import { WideReveal } from '../LandingPage/WideReveal';
import { PageHero } from '../PublicPage';
import { postMeta } from './PostCard';
import { PostCover } from './PostCover';

export const PostHeader: React.FC<{ post: Post }> = ({ post }) => (
  <>
    <PageHero parent={{ name: 'Blog', to: '/blog' }} title={post.title} intro={post.excerpt}>
      <p className="mt-6 text-[#6B6657]">{postMeta(post)}</p>
    </PageHero>
    <WideReveal className="mt-10 md:mt-12">
      <PostCover post={post} large className={`h-72 md:h-[480px] ${post.cover_image ? '' : '!px-[11%]'}`} />
    </WideReveal>
  </>
);
