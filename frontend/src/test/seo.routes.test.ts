import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isPrivatePath } from '../../components/seo/seoConfig';

const read = (file: string) => fs.readFileSync(path.resolve(__dirname, '../..', file), 'utf8');

const appSections = [...read('App.tsx').matchAll(/<Route\s+path="(\/[^"]*)"/g)].map((match) => match[1].split('/')[1]);
const prerendered = [...read('scripts/prerender.mjs').matchAll(/\['\/([^']*)', /g)].map((match) => match[1].split('/')[0]);
const needsShell = [...new Set(appSections)].filter((section) => !prerendered.includes(section) || section === 'blog');

const vercel = JSON.parse(read('vercel.json'));
const sections = (source: string) => source.match(/\((.*?)\)/)![1].split('|');
const rewritten = sections(vercel.rewrites.find((rule: { destination: string }) => rule.destination === '/app/index.html').source);
const workerRoutes = sections(read('../worker.mjs'));

describe('hosting routes', () => {
  it('serves every app route on Vercel', () => {
    expect([...rewritten].sort()).toEqual([...needsShell].sort());
  });

  it('serves the same routes on Cloudflare', () => {
    expect([...workerRoutes].sort()).toEqual([...rewritten].sort());
  });

  it('keeps every shell route except the blog out of search', () => {
    const hidden = sections(vercel.headers[0].source).filter((section) => section !== 'app');
    expect([...hidden, 'blog'].sort()).toEqual([...rewritten].sort());
    rewritten.forEach((section) => expect(isPrivatePath(`/${section}`)).toBe(section !== 'blog'));
  });

  it('only prerenders public pages', () => {
    prerendered.forEach((section) => expect(isPrivatePath(`/${section}`)).toBe(false));
  });
});
