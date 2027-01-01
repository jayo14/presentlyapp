import React from 'react';
import { Link } from 'react-router-dom';
import { ink, quiet } from './LandingPage/ui';
import { PageHero, SiteShell } from './PublicPage';
import { SEO } from './SEO';

export const NotFound: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <>
    <SEO
      title="Page Not Found"
      description="The page you requested does not exist on Presently."
      canonicalPath="/404"
      noIndex
    />
    <SiteShell closing={null}>
      <PageHero
        name="Page not found"
        title="This page is absent."
        intro="The link may be old or typed wrongly. Go back to the home page, or find what you need in the help guides."
        actions={
          <>
            <button type="button" onClick={onBack} className={ink}>Go to the home page</button>
            <Link to="/documentation" className={quiet}>Open the help guides</Link>
          </>
        }
      />
    </SiteShell>
  </>
);
