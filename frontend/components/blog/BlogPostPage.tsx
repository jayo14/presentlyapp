import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { Check, Copy } from 'lucide-react';
import highlightLightCss from 'highlight.js/styles/github.css?url';

import { getPostBySlug } from '../../src/lib/blog';
import { getPrerenderData } from '../../src/lib/prerenderData';
import type { Post } from '../../src/types/blog';
import { SITE_URL } from '../seo/seoConfig';
import { BlogSEO } from './BlogSEO';
import { NewsletterSignup } from './NewsletterSignup';
import { PostHeader } from './PostHeader';
import { RelatedPosts } from './RelatedPosts';
import { TableOfContents } from './TableOfContents';
import { TagBadge } from './TagBadge';
import { ShareButtons } from './ShareButtons';
import { closingLink } from '../LandingPage/Closing';
import { ink, wrap } from '../LandingPage/ui';
import { StartFreeButton } from '../marketing/blocks';
import { PageHero, SiteShell, inlineLink } from '../PublicPage';

const slugify = (value: string): string =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');

const extractNodeText = (node: React.ReactNode): string => {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractNodeText).join(' ');
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractNodeText(node.props.children);
  }
  return '';
};

export const BlogPostPage: React.FC = () => {
  const { slug = '' } = useParams();
  const [post, setPost] = useState<Post | null>(() => getPrerenderData<Post>(`blog:${slug}`) ?? null);
  const [loading, setLoading] = useState(!post);
  const [copiedCodeKey, setCopiedCodeKey] = useState('');

  useEffect(() => {
    const styleId = 'blog-highlight-theme';
    let linkElement = document.getElementById(styleId) as HTMLLinkElement | null;

    if (!linkElement) {
      linkElement = document.createElement('link');
      linkElement.id = styleId;
      linkElement.rel = 'stylesheet';
      document.head.appendChild(linkElement);
    }

    linkElement.href = highlightLightCss;
  }, []);

  useEffect(() => {
    let mounted = true;
    const ready = getPrerenderData<Post>(`blog:${slug}`);
    setPost(ready ?? null);
    setLoading(!ready);
    getPostBySlug(slug).then((item) => {
      if (!mounted || (!item && ready)) return;
      setPost(item);
      setLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, [slug]);

  const articleSchema = useMemo(() => {
    if (!post) return null;
    const url = `${SITE_URL}/blog/${post.slug}`;
    return {
      '@type': 'Article',
      '@id': `${url}#article`,
      headline: post.title,
      description: post.excerpt,
      ...(post.cover_image ? { image: post.cover_image } : {}),
      ...(post.published_at ? { datePublished: post.published_at } : {}),
      ...(post.updated_at ? { dateModified: post.updated_at } : {}),
      author: { '@type': 'Person', name: post.author_name },
      publisher: { '@id': `${SITE_URL}/#organization` },
      mainEntityOfPage: { '@id': `${url}#webpage` },
    };
  }, [post]);

  if (loading) {
    return (
      <SiteShell closing={null}>
        <p role="status" className="flex min-h-[60vh] items-center justify-center text-lg text-textMuted">Loading the post...</p>
      </SiteShell>
    );
  }

  if (!post) {
    return (
      <>
        <BlogSEO
          title="Blog Post Not Found"
          description="Requested article could not be found."
          canonicalPath={`/blog/${slug}`}
          noIndex
        />
        <SiteShell closing={null}>
          <PageHero
            parent={{ name: 'Blog', to: '/blog' }}
            title="We could not find that post."
            intro="It may have been moved or removed."
            actions={<Link to="/blog" className={ink}>See all posts</Link>}
          />
        </SiteShell>
      </>
    );
  }

  const resolvedSeoTitle = (post.seo_title || '').trim() || post.title;
  const resolvedSeoDescription = (post.seo_description || '').trim() || post.excerpt;
  const handleCopyCode = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedCodeKey(key);
      window.setTimeout(() => {
        setCopiedCodeKey((currentKey) => (currentKey === key ? '' : currentKey));
      }, 1800);
    } catch {
      setCopiedCodeKey('');
    }
  };

  return (
    <>
      <div aria-hidden="true" className="reading-progress" />
      <BlogSEO
        title={resolvedSeoTitle}
        description={resolvedSeoDescription}
        canonicalPath={`/blog/${post.slug}`}
        type="article"
        image={post.cover_image || undefined}
        jsonLd={articleSchema || undefined}
        breadcrumbs={[
          { name: 'Home', url: `${SITE_URL}/` },
          { name: 'Blog', url: `${SITE_URL}/blog` },
          { name: post.title, url: `${SITE_URL}/blog/${post.slug}` },
        ]}
      />

      <SiteShell
        closing={{
          title: 'Try it in one course.',
          text: 'Presently is free for one course, with unlimited students and sessions. Students never pay.',
          actions: <><StartFreeButton /><Link to="/for-lecturers" className={closingLink}>See it for lecturers</Link></>,
        }}
      >
        <PostHeader post={post} />

        <div className={`${wrap} mt-14 grid gap-12 lg:mt-20 lg:grid-cols-[minmax(0,68ch)_240px] lg:justify-center lg:gap-20`}>
          <div className="min-w-0 max-w-[68ch]">
            <article>
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeHighlight]}
                components={{
                  h1: ({ children }: any) => <h2 className="mb-4 mt-14 font-headline text-3xl font-bold leading-tight text-text">{children}</h2>,
                  h2: ({ children }: any) => (
                    <h2 id={slugify(extractNodeText(children))} className="mb-4 mt-14 scroll-mt-28 font-headline text-3xl font-bold leading-tight text-text">{children}</h2>
                  ),
                  h3: ({ children }: any) => (
                    <h3 id={slugify(extractNodeText(children))} className="mb-3 mt-10 scroll-mt-28 font-headline text-xl font-bold leading-snug text-text">{children}</h3>
                  ),
                  p: ({ children }: any) => <p className="mb-6 break-words text-lg leading-[1.75] text-text/85">{children}</p>,
                  strong: ({ children }: any) => <strong className="font-semibold text-text">{children}</strong>,
                  a: ({ href, children }: any) => {
                    if (href?.startsWith('/')) return <Link to={href} className={`${inlineLink} break-words`}>{children}</Link>;
                    const isExternal = !!href && /^https?:\/\//i.test(href);
                    return (
                      <a href={href} target={isExternal ? '_blank' : undefined} rel={isExternal ? 'noopener noreferrer' : undefined} className={`${inlineLink} break-words`}>
                        {children}
                      </a>
                    );
                  },
                  ul: ({ children }: any) => <ul className="my-6 list-disc space-y-3 pl-6">{children}</ul>,
                  ol: ({ children }: any) => <ol className="my-6 list-decimal space-y-3 pl-6 marker:font-semibold">{children}</ol>,
                  li: ({ children }: any) => <li className="break-words pl-1 text-lg leading-[1.7] text-text/85 [&>p]:mb-0">{children}</li>,
                  blockquote: ({ children }: any) => <blockquote className="my-8 rounded-2xl bg-surface px-6 py-5 [&>p]:mb-0">{children}</blockquote>,
                  table: ({ children }: any) => (
                    <div tabIndex={0} role="region" aria-label="Table" className="my-8 overflow-x-auto rounded-2xl bg-surface">
                      <table className="w-full min-w-[520px] text-left">{children}</table>
                    </div>
                  ),
                  thead: ({ children }: any) => <thead className="border-b border-outline">{children}</thead>,
                  tr: ({ children }: any) => <tr className="border-b border-outline last:border-0">{children}</tr>,
                  th: ({ children }: any) => <th scope="col" className="px-5 py-4 text-sm font-semibold text-text">{children}</th>,
                  td: ({ children }: any) => <td className="px-5 py-4 align-top leading-relaxed text-text/85">{children}</td>,
                  img: ({ alt, src }: any) => <img src={src} alt={alt || ''} loading="lazy" className="my-8 w-full rounded-2xl" />,
                  hr: () => <hr className="my-12 border-outline" />,
                  code: ({ className, children, ...props }: any) => {
                    const isInline = !className;
                    if (isInline) {
                      return (
                        <code className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[0.9em] text-primary break-words inline-block max-w-full" {...props}>
                          {children}
                        </code>
                      );
                    }

                    const language = className.replace('language-', '') || 'text';
                    return (
                      <code className={`${className} block text-sm leading-6`} data-language={language} {...props}>
                        {children}
                      </code>
                    );
                  },
                  pre: ({ children, ...props }: any) => (
                    <div className="my-6 sm:my-8 overflow-hidden rounded-lg sm:rounded-2xl border border-outline/20 bg-white shadow-lg sm:shadow-xl">
                      <div className="flex items-center justify-between border-b border-white/10 px-3 sm:px-4 py-2">
                        <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-[0.15em] sm:tracking-[0.2em] text-textMuted">Code</span>
                        <button
                          type="button"
                          onClick={() => {
                            const codeElement = Array.isArray(children) ? children[0] : children;
                            const rawCode = React.isValidElement<any>(codeElement)
                              ? String(codeElement.props?.children ?? '').replace(/\n$/, '')
                              : String(children ?? '');
                            const codeClassName = React.isValidElement<any>(codeElement)
                              ? String(codeElement.props?.className ?? '')
                              : '';
                            const language = codeClassName.replace('language-', '') || 'text';
                            const key = `${language}:${rawCode.slice(0, 60)}`;
                            void handleCopyCode(key, rawCode);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-outline/20 px-2 sm:px-2.5 py-1 text-[8px] sm:text-[10px] font-bold uppercase tracking-tighter sm:tracking-wider text-textMuted hover:text-text hover:bg-surfaceHigh/40 transition-colors shrink-0"
                        >
                          {(() => {
                            const codeElement = Array.isArray(children) ? children[0] : children;
                            const rawCode = React.isValidElement<any>(codeElement)
                              ? String(codeElement.props?.children ?? '').replace(/\n$/, '')
                              : String(children ?? '');
                            const codeClassName = React.isValidElement<any>(codeElement)
                              ? String(codeElement.props?.className ?? '')
                              : '';
                            const language = codeClassName.replace('language-', '') || 'text';
                            const key = `${language}:${rawCode.slice(0, 60)}`;
                            const copied = copiedCodeKey === key;

                            return copied ? (
                              <>
                                <Check size={12} />
                                <span className="hidden sm:inline">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy size={12} />
                                <span className="hidden sm:inline">Copy</span>
                              </>
                            );
                          })()}
                        </button>
                      </div>
                      <pre className="overflow-x-auto p-3 sm:p-5 text-xs sm:text-sm leading-relaxed break-words whitespace-pre-wrap word-break-break-word" {...props}>
                        {children}
                      </pre>
                    </div>
                  ),
                }}
              >
                {post.content}
              </ReactMarkdown>
            </article>

            {post.tags.length > 0 && (
              <div className="mt-12 flex flex-wrap items-center gap-2">
                {post.tags.map((tag) => <TagBadge key={tag.slug} tag={tag} />)}
              </div>
            )}
            <div className="mt-6"><ShareButtons slug={post.slug} title={post.title} /></div>
          </div>

          <aside className="hidden lg:block">
            <div className="sticky top-28"><TableOfContents content={post.content} /></div>
          </aside>
        </div>

        <section className={`${wrap} pt-24 md:pt-36`}>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-headline text-[36px] font-bold leading-[1.02] md:text-[52px]">Read next</h2>
            <Link to="/blog" className={`${inlineLink} inline-flex items-center`}>View all posts</Link>
          </div>
          <RelatedPosts currentSlug={post.slug} tags={post.tags.map((tag) => tag.slug)} />
        </section>

        <div className={`${wrap} pt-20 md:pt-28`}><NewsletterSignup source={post.slug} /></div>
      </SiteShell>
    </>
  );
};
