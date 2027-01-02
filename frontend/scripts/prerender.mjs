import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { SitemapStream, streamToPromise } from 'sitemap';
import { loadEnv } from 'vite';

const root = process.cwd();
const dist = path.resolve(root, process.env.PRERENDER_DIST || 'dist');
const server = path.resolve(root, process.env.PRERENDER_SERVER || 'dist-ssr');
const env = { ...loadEnv('production', root, 'VITE_'), ...process.env };
const siteUrl = (env.VITE_SITE_URL || 'https://www.getpresently.com.ng').replace(/\/$/, '');
const configuredApi = (env.VITE_API_URL || '').replace(/\/+$/, '').replace(/\/api$/, '');
const api = /^https:\/\//.test(configuredApi) ? configuredApi : 'https://api.getpresently.com.ng';

const pages = [
  ['/', '2027-01-01'],
  ['/features', '2027-01-01'],
  ['/how-it-works', '2027-01-01'],
  ['/pricing', '2027-01-01'],
  ['/documentation', '2027-01-01'],
  ['/about', '2027-01-01'],
  ['/for-lecturers', '2027-01-01'],
  ['/for-departments', '2027-01-01'],
  ['/for-class-reps', '2027-01-01'],
  ['/compare/lecture-attendance-nigeria', '2027-01-01'],
  ['/alternatives/paper-register', '2027-01-01'],
  ['/alternatives/attenova', '2027-01-01'],
  ['/alternatives/zentor', '2027-01-01'],
  ['/alternatives/ueno', '2027-01-01'],
  ['/blog', null],
  ['/volunteers', null],
  ['/privacy', null],
  ['/terms', null],
];

async function getJson(url) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(45000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      if (attempt === 2) throw new Error(`${url}: ${error.message}`);
    }
  }
}

async function getPosts() {
  try {
    const list = [];
    for (let page = 1; ; page += 1) {
      const body = await getJson(`${api}/api/blog/posts/?page=${page}`);
      list.push(...(Array.isArray(body) ? body : body.results));
      if (Array.isArray(body) || !body.next) break;
    }
    const posts = [];
    for (const { slug } of list) posts.push(await getJson(`${api}/api/blog/posts/${slug}/`));
    return { list, posts };
  } catch (error) {
    console.warn(`[prerender] Blog posts skipped, they stay client-rendered until the next build. ${error.message}`);
    return { list: [], posts: [] };
  }
}

const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const titleTag = /<title>[\s\S]*?<\/title>/;
const emptyRoot = '<div id="root"></div>';
if (!titleTag.test(template) || !template.includes(emptyRoot)) {
  throw new Error('[prerender] dist/index.html is not the untouched build output');
}

const { render, renderLoader, getLocalPosts } = await import(pathToFileURL(path.join(server, 'entry-prerender.js')).href);

function write(file, url, data = {}) {
  const { html, head } = render(url, data);
  const payload = Object.keys(data).length
    ? `<script type="application/json" id="prerender-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
    : '';
  const output = template
    .replace(titleTag, () => head)
    .replace(emptyRoot, () => `<div id="root">${html}</div>${payload}`);
  const target = path.join(dist, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, output);
}

const local = await getLocalPosts();
const remote = await getPosts();
const isLocal = ({ slug }) => local.list.some((post) => post.slug === slug);
const list = [...local.list, ...remote.list.filter((post) => !isLocal(post))];
const posts = [...local.posts, ...remote.posts.filter((post) => !isLocal(post))];

fs.mkdirSync(path.join(dist, 'app'), { recursive: true });
fs.writeFileSync(path.join(dist, 'app/index.html'), template.replace(emptyRoot, () => `${emptyRoot}<div id="boot">${renderLoader()}</div>`));
write('404.html', '/404');
for (const [url] of pages) {
  write(path.join(url, 'index.html'), url, url === '/blog' && list.length ? { 'blog:list': list } : {});
}
for (const post of posts) {
  write(`blog/${post.slug}/index.html`, `/blog/${post.slug}`, { [`blog:${post.slug}`]: post });
}

const sitemap = new SitemapStream({ hostname: siteUrl, xmlns: { news: false, xhtml: false, image: false, video: false } });
for (const [url, lastmod] of pages) sitemap.write(lastmod ? { url, lastmod } : { url });
for (const post of posts) sitemap.write({ url: `/blog/${post.slug}`, lastmod: post.updated_at });
sitemap.end();
fs.writeFileSync(path.join(dist, 'sitemap.xml'), (await streamToPromise(sitemap)).toString());

console.log(`[prerender] ${pages.length} pages and ${posts.length} blog posts written, sitemap updated`);
process.exit(0);
