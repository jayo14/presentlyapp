import React, { lazy, useState } from 'react';

type Loader = () => Promise<React.ComponentType>;

const preloadable = (load: Loader) => {
  let loaded: React.ComponentType | null = null;
  const fetchPage = () => load().then((page) => (loaded = page));
  const LazyPage = lazy(() => fetchPage().then((page) => ({ default: page })));
  const Page: React.FC = () => {
    const [Component] = useState<React.ComponentType>(() => loaded ?? LazyPage);
    return <Component />;
  };
  return Object.assign(Page, { preload: fetchPage });
};

export const LandingPage = preloadable(() => import('./components/LandingPage').then((m) => m.default));
export const FeaturesPage = preloadable(() => import('./components/FeaturesPage').then((m) => m.FeaturesPage));
export const HowItWorksPage = preloadable(() => import('./components/HowItWorksPage').then((m) => m.HowItWorksPage));
export const PricingPage = preloadable(() => import('./components/Billing/PricingPage').then((m) => m.default));
export const DocumentationPage = preloadable(() => import('./components/DocumentationPage').then((m) => m.DocumentationPage));
export const VolunteersPage = preloadable(() => import('./components/VolunteersPage').then((m) => m.VolunteersPage));
export const AboutPage = preloadable(() => import('./components/AboutPage').then((m) => m.AboutPage));
export const BlogListPage = preloadable(() => import('./components/blog/BlogListPage').then((m) => m.BlogListPage));
export const BlogPostPage = preloadable(() => import('./components/blog/BlogPostPage').then((m) => m.BlogPostPage));
export const AlternativePage = preloadable(() => import('./components/compare/AlternativePage').then((m) => m.AlternativePage));
export const PaperRegisterPage = preloadable(() => import('./components/compare/PaperRegisterPage').then((m) => m.PaperRegisterPage));
export const ComparePage = preloadable(() => import('./components/compare/ComparePage').then((m) => m.ComparePage));
export const LecturersPage = preloadable(() => import('./components/audience/LecturersPage').then((m) => m.LecturersPage));
export const DepartmentsPage = preloadable(() => import('./components/audience/DepartmentsPage').then((m) => m.DepartmentsPage));
export const ClassRepsPage = preloadable(() => import('./components/audience/ClassRepsPage').then((m) => m.ClassRepsPage));

const pages: Record<string, { preload: () => Promise<unknown> }> = {
  '/': LandingPage,
  '/features': FeaturesPage,
  '/how-it-works': HowItWorksPage,
  '/pricing': PricingPage,
  '/documentation': DocumentationPage,
  '/volunteers': VolunteersPage,
  '/about': AboutPage,
  '/blog': BlogListPage,
  '/alternatives/paper-register': PaperRegisterPage,
  '/compare/lecture-attendance-nigeria': ComparePage,
  '/for-lecturers': LecturersPage,
  '/for-departments': DepartmentsPage,
  '/for-class-reps': ClassRepsPage,
};

export const preloadPublicPage = (pathname: string): Promise<unknown> => {
  const path = pathname.replace(/\/+$/, '') || '/';
  const page = pages[path]
    ?? (path.startsWith('/blog/') ? BlogPostPage : undefined)
    ?? (path.startsWith('/alternatives/') ? AlternativePage : undefined);
  return page?.preload() ?? Promise.resolve();
};
