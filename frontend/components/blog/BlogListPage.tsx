import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';

import { LOCAL_POSTS } from '../../data/blogPosts';
import { getAllCategories, getAllPosts, getAllTags, getLocalPosts } from '../../src/lib/blog';
import { getPrerenderData } from '../../src/lib/prerenderData';
import type { Category, Post, Tag } from '../../src/types/blog';
import { BlogSEO } from './BlogSEO';
import { NewsletterSignup } from './NewsletterSignup';
import { PostCard } from './PostCard';
import { TagBadge } from './TagBadge';
import { closingLink } from '../LandingPage/Closing';
import { ink, wrap } from '../LandingPage/ui';
import { StartFreeButton } from '../marketing/blocks';
import { PageHero, SiteShell } from '../PublicPage';

const merge = <T extends { slug: string }>(items: T[]): T[] =>
  items.filter((item, i) => items.findIndex((other) => other.slug === item.slug) === i);

const LOCAL_CATEGORIES = merge(LOCAL_POSTS.flatMap((post) => post.category ?? []));
const LOCAL_TAGS = merge(LOCAL_POSTS.flatMap((post) => post.tags));

export const BlogListPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [posts, setPosts] = useState<Post[]>(() => getPrerenderData<Post[]>('blog:list') ?? getLocalPosts());
  const [categories, setCategories] = useState<Category[]>(LOCAL_CATEGORIES);
  const [tags, setTags] = useState<Tag[]>(LOCAL_TAGS);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [canLoadMore, setCanLoadMore] = useState(false);

  const categoryFilter = searchParams.get('category') || '';
  const tagFilter = searchParams.get('tag') || '';
  const searchFilter = searchParams.get('search') || '';

  useEffect(() => {
    let mounted = true;
    Promise.all([getAllCategories(), getAllTags()]).then(([cats, tgs]) => {
      if (!mounted) return;
      setCategories(merge([...LOCAL_CATEGORIES, ...cats]));
      setTags(merge([...LOCAL_TAGS, ...tgs]));
    }).catch(() => undefined);

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(Boolean(categoryFilter || tagFilter || searchFilter));
    setCurrentPage(1);
    getAllPosts({ category: categoryFilter || undefined, tag: tagFilter || undefined, search: searchFilter || undefined, page: 1 }).then((items) => {
      if (!mounted) return;
      setPosts(items);
      setCanLoadMore(items.filter((item) => item.source === 'api').length >= 10);
      setLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, [categoryFilter, tagFilter, searchFilter]);

  const leadPost = useMemo(() => posts.find((post) => post.is_featured) ?? posts[0], [posts]);
  const gridPosts = useMemo(() => posts.filter((post) => post.slug !== leadPost?.slug), [posts, leadPost]);

  const updateFilter = (key: string, value?: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next);
  };

  const handleLoadMore = async () => {
    const nextPage = currentPage + 1;
    setLoadingMore(true);
    const items = await getAllPosts({
      category: categoryFilter || undefined,
      tag: tagFilter || undefined,
      search: searchFilter || undefined,
      page: nextPage,
    });

    setPosts((prev) => [...prev, ...items]);
    setCurrentPage(nextPage);
    setCanLoadMore(items.length >= 10);
    setLoadingMore(false);
  };

  return (
    <>
      <BlogSEO
        title="Blog on Attendance in Nigerian Universities"
        description="Articles on proxy attendance, lecture registers and how lecturers run attendance with Presently in Nigerian universities."
        canonicalPath="/blog"
      />

      <SiteShell
        closing={{
          title: 'Try Presently in one course.',
          text: 'One course is free, with unlimited students and sessions. Students never pay.',
          actions: <><StartFreeButton /><Link to="/compare/lecture-attendance-nigeria" className={closingLink}>Compare attendance tools</Link></>,
        }}
      >
        <PageHero
          name="Blog"
          title="Take attendance you can trust."
          intro="Practical guides for lecturers in Nigerian universities."
        >
        <form
          role="search"
          className="mx-auto mt-8 flex max-w-xl gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            updateFilter('search', String(new FormData(event.currentTarget).get('search') ?? '').trim() || undefined);
          }}
        >
          <div className="flex h-14 min-w-0 flex-1 items-center gap-3 rounded-full border border-outline bg-surface px-5 focus-within:outline focus-within:outline-2 focus-within:outline-text">
            <Search size={18} aria-hidden="true" className="shrink-0 text-textMuted" />
            <input name="search" className="w-full min-w-0 bg-transparent text-base text-text placeholder:text-textMuted focus:outline-none" aria-label="Search the blog" placeholder="Search the blog" defaultValue={searchFilter} />
          </div>
          <button type="submit" className={ink}>Search</button>
        </form>
        </PageHero>

        <div className={`${wrap} mt-12 flex flex-wrap items-center justify-center gap-2`}>
          {[{ name: 'All posts', slug: '' }, ...categories].map(({ name, slug }) => (
            <button
              key={slug}
              type="button"
              aria-pressed={categoryFilter === slug}
              className={`h-11 rounded-full px-5 text-sm font-semibold transition-colors ${categoryFilter === slug ? 'bg-text text-background' : 'border border-outline bg-surface text-text hover:border-text'}`}
              onClick={() => updateFilter('category', slug || undefined)}
            >
              {name}
            </button>
          ))}
          {tags.slice(0, 12).map((tag) => (
            <TagBadge key={tag.slug} tag={tag} active={tagFilter === tag.slug} />
          ))}
        </div>

        <section aria-label="Posts" className={`${wrap} mt-8`}>
          {loading ? (
            <p role="status" className="text-textMuted">Loading posts...</p>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {leadPost && <div className="md:col-span-2"><PostCard post={leadPost} lead /></div>}
              {gridPosts.map((post) => <PostCard key={post.slug} post={post} />)}
            </div>
          )}

          {!loading && !posts.length && (
            <p className="text-textMuted">No posts matched. Try another word or choose All posts.</p>
          )}

          {canLoadMore && (
            <div className="mt-8 flex justify-center">
              <button
                onClick={handleLoadMore}
                disabled={loadingMore}
                className={`${ink} disabled:cursor-not-allowed disabled:opacity-70`}
              >
                {loadingMore ? 'Loading...' : 'Load more'}
              </button>
            </div>
          )}
        </section>

        <div className={`${wrap} pt-24 md:pt-36`}><NewsletterSignup source="blog-list" /></div>
      </SiteShell>
    </>
  );
};
