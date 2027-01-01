import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { Check, Copy } from 'lucide-react';
import highlightLightCss from 'highlight.js/styles/github.css?url';
import highlightDarkCss from 'highlight.js/styles/github-dark.css?url';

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
import { StartFree, StartFreeButton, bandLink } from '../marketing/blocks';
import { inlineLink } from '../PublicPage';
import { LandingHeader } from '../LandingHeader';
import { LandingFooter } from '../LandingFooter';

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

    const applyTheme = () => {
      const isDark = document.documentElement.classList.contains('dark');
      const nextHref = isDark ? highlightDarkCss : highlightLightCss;
      if (linkElement && linkElement.href !== nextHref) {
        linkElement.href = nextHref;
      }
    };

    applyTheme();

    const observer = new MutationObserver(applyTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => {
      observer.disconnect();
    };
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
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        <p className="mt-4 text-textMuted text-lg font-medium">Coming presently...</p>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen bg-background">
        <LandingHeader />
        <div className="mx-auto max-w-7xl px-4 py-32 text-center">
          <BlogSEO
            title="Blog Post Not Found"
            description="Requested article could not be found."
            canonicalPath={`/blog/${slug}`}
            noIndex
          />
          <h1 className="font-headline text-4xl font-bold text-text">Article Not Found</h1>
          <p className="mt-4 text-textMuted">The post you are looking for doesn't exist or has been moved.</p>
          <Link className="mt-8 inline-flex btn-presently-primary px-6 py-3 rounded-full" to="/blog">
            Back to Blog
          </Link>
        </div>
        <LandingFooter />
      </div>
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
    <div className="min-h-screen bg-background text-text">
      <div aria-hidden="true" className="reading-progress" />
      {/* SEO: Per-article metadata and Article schema */}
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

      <LandingHeader />

      <div className="mx-auto w-full max-w-5xl px-6 pb-24 pt-32">
        <PostHeader post={post} />

        <div className="mt-12 grid gap-12 lg:mt-16 lg:grid-cols-[minmax(0,1fr)_240px] lg:gap-16">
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
                    <div className="my-6 sm:my-8 overflow-hidden rounded-lg sm:rounded-2xl border border-outline/20 bg-white dark:bg-[#0d1117] shadow-lg sm:shadow-xl">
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

        <StartFree title="Try it in one course." text="Presently is free for one course, with unlimited students and sessions. Students never pay.">
          <StartFreeButton />
          <Link to="/for-lecturers" className={bandLink}>See how it works for lecturers</Link>
        </StartFree>

        <section className="mt-20">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-headline text-3xl font-bold text-text">Read next</h2>
            <Link to="/blog" className={`${inlineLink} inline-flex items-center`}>View all posts</Link>
          </div>
          <RelatedPosts currentSlug={post.slug} tags={post.tags.map((tag) => tag.slug)} />
        </section>

        <div className="mt-20"><NewsletterSignup source={post.slug} /></div>
      </div>

      <LandingFooter />
    </div>
  );
};
