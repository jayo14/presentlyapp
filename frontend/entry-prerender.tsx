import React from 'react';
import { renderToString } from 'react-dom/server';
import { HelmetProvider, type HelmetServerState } from 'react-helmet-async';
import { QueryClientProvider } from '@tanstack/react-query';
import { Route, Routes, StaticRouter } from 'react-router';
import { queryClient } from './services/api/queryClient';
import { setPrerenderData } from './src/lib/prerenderData';
import LandingPage from './components/LandingPage';
import { AboutPage } from './components/AboutPage';
import { FeaturesPage } from './components/FeaturesPage';
import { HowItWorksPage } from './components/HowItWorksPage';
import { DocumentationPage } from './components/DocumentationPage';
import { VolunteersPage } from './components/VolunteersPage';
import PricingPage from './components/Billing/PricingPage';
import PrivacyPolicy from './components/Legal/PrivacyPolicy';
import TermsOfService from './components/Legal/TermsOfService';
import { BlogListPage } from './components/blog/BlogListPage';
import { BlogPostPage } from './components/blog/BlogPostPage';
import { NotFound } from './components/NotFound';

export function render(url: string, data: Record<string, unknown>) {
  setPrerenderData(data);
  const context: { helmet?: HelmetServerState } = {};
  const html = renderToString(
    <HelmetProvider context={context}>
      <QueryClientProvider client={queryClient}>
        <StaticRouter location={url}>
          <main id="main-content">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/features" element={<FeaturesPage />} />
              <Route path="/how-it-works" element={<HowItWorksPage />} />
              <Route path="/pricing" element={<PricingPage />} />
              <Route path="/documentation" element={<DocumentationPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/volunteers" element={<VolunteersPage />} />
              <Route path="/privacy" element={<PrivacyPolicy />} />
              <Route path="/terms" element={<TermsOfService />} />
              <Route path="/blog" element={<BlogListPage />} />
              <Route path="/blog/:slug" element={<BlogPostPage />} />
              <Route path="*" element={<NotFound onBack={() => undefined} />} />
            </Routes>
          </main>
        </StaticRouter>
      </QueryClientProvider>
    </HelmetProvider>,
  );
  const { helmet } = context;
  if (!helmet) throw new Error(`No metadata rendered for ${url}`);
  const head = [helmet.title, helmet.meta, helmet.link, helmet.script].map((part) => part.toString()).join('\n');
  return { html, head };
}
