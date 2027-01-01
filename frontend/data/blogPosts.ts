import type { Post } from '../src/types/blog';

type PostMeta = Omit<Post, 'content' | 'source' | 'is_featured' | 'author_name' | 'category'>;

const GUIDES = { name: 'Guides', slug: 'guides' };
const PROXY = { name: 'Proxy attendance', slug: 'proxy-attendance' };
const LARGE = { name: 'Large classes', slug: 'large-classes' };
const RECORDS = { name: 'Records', slug: 'records' };
const CHOOSING = { name: 'Choosing a tool', slug: 'choosing-a-tool' };

const META: PostMeta[] = [
  {
    slug: 'stop-proxy-attendance-without-fingerprint-scanners',
    title: 'How to stop proxy attendance without fingerprint scanners',
    excerpt: 'The sheet says 140 and you can count 90. What to change in your next lecture, with or without new software.',
    seo_title: 'Stop Proxy Attendance Without Fingerprints',
    seo_description: 'Practical ways to stop proxy attendance in a Nigerian university lecture without buying scanners, and what will still get through.',
    tags: [PROXY],
    reading_time: 4,
    published_at: '2027-01-01',
    updated_at: '2027-01-01',
  },
  {
    slug: 'gps-attendance-in-concrete-lecture-halls',
    title: 'GPS attendance inside concrete lecture halls',
    excerpt: 'Why a phone in the third row can say it is across the road, how boundaries help, and what a flagged check-in really means.',
    seo_title: 'GPS Attendance in Concrete Lecture Halls',
    seo_description: 'Why GPS drifts inside concrete lecture halls, how venue boundaries work, what a flagged check-in means and what to do when a student is refused.',
    tags: [LARGE, PROXY],
    reading_time: 4,
    published_at: '2027-01-01',
    updated_at: '2027-01-01',
  },
  {
    slug: '75-percent-attendance-rule-records',
    title: 'The 75% attendance rule: keeping records that hold up at exam time',
    excerpt: 'Most disputes are about two numbers: lectures held and lectures attended. What to keep so you can show both.',
    seo_title: 'The 75% Attendance Rule: Records That Hold Up',
    seo_description: 'How the 75% attendance rule is worked out in Nigerian universities, what to record for each lecture and how to settle a dispute before exams.',
    tags: [RECORDS],
    reading_time: 4,
    published_at: '2027-01-01',
    updated_at: '2027-01-01',
  },
  {
    slug: 'attendance-for-300-student-classes',
    title: 'Roll call is eating your lecture: attendance for 300-student classes',
    excerpt: 'Three seconds a name is 15 minutes a lecture. How to take attendance for a large class without stopping it.',
    seo_title: 'How to Take Attendance for 300 Students',
    seo_description: 'Roll call for 300 students takes about 15 minutes. See how to take attendance in a large lecture at once, and plan for dead phones and weak networks.',
    tags: [LARGE],
    reading_time: 4,
    published_at: '2027-01-01',
    updated_at: '2027-01-01',
  },
  {
    slug: 'what-to-check-before-trusting-an-attendance-app',
    title: 'What a lecturer should check before trusting an attendance app',
    excerpt: 'Six questions about privacy, payment, exports and failure to put to any provider, with our own answers.',
    seo_title: 'What to Check Before Using an Attendance App',
    seo_description: 'Six questions to ask any attendance app before you use it in class: privacy, who pays, exports, fallback, limits and whether you can try it alone.',
    tags: [CHOOSING],
    reading_time: 4,
    published_at: '2027-01-01',
    updated_at: '2027-01-01',
  },
];

export const LOCAL_POSTS: Post[] = META.map((meta) => ({
  ...meta,
  content: '',
  author_name: 'John Samuel',
  category: GUIDES,
  is_featured: false,
  source: 'mdx',
}));

const bodies = import.meta.glob<string>('../content/blog/*.md', { query: '?raw', import: 'default' });

export async function loadLocalPost(slug: string): Promise<Post | null> {
  const post = LOCAL_POSTS.find((item) => item.slug === slug);
  const load = bodies[`../content/blog/${slug}.md`];
  return post && load ? { ...post, content: await load() } : null;
}
