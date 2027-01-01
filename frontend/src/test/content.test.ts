import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LOCAL_POSTS, loadLocalPost } from '../../data/blogPosts';
import { COMPETITORS } from '../../data/competitors';

const prerender = fs.readFileSync(path.resolve(__dirname, '../../scripts/prerender.mjs'), 'utf8');
const pages = [...prerender.matchAll(/\['(\/[^']*)', /g)].map((match) => match[1]);
const known = [...pages, ...LOCAL_POSTS.map(({ slug }) => `/blog/${slug}`)];

describe('marketing content', () => {
  it('has a body and a true reading time for every local post', async () => {
    for (const { slug } of LOCAL_POSTS) {
      const post = await loadLocalPost(slug);
      const words = post!.content.split(/\s+/).length;
      expect(words, slug).toBeGreaterThan(400);
      expect(Math.round(words / 200), slug).toBe(post!.reading_time);
    }
  });

  it('only links to pages that exist', async () => {
    for (const { slug } of LOCAL_POSTS) {
      const { content } = (await loadLocalPost(slug))!;
      for (const [, href] of content.matchAll(/\]\((\/[^)#]*)/g)) expect(known, `${slug} links to ${href}`).toContain(href);
    }
  });

  it('prerenders every competitor page', () => {
    COMPETITORS.forEach(({ slug }) => expect(pages).toContain(`/alternatives/${slug}`));
  });
});
