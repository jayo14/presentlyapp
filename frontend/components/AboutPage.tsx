import React from 'react';
import { Link } from 'react-router-dom';
import { PublicPage, Section, mainAction, textLink } from './PublicPage';
import { SEO } from './SEO';

export const AboutPage: React.FC = () => (
  <>
    <SEO
      title="About Presently and Who Builds It"
      description="Presently is lecture attendance software started by a computer science student at LASUSTECH, Lagos. Read the story and contact the team."
      canonicalPath="/about"
      pageType="AboutPage"
    />
    <PublicPage
      name="About"
      title="About Presently"
      intro="Presently is lecture attendance software for Nigerian universities. It was started by John Samuel, a computer science student at Lagos State University of Science and Technology (LASUSTECH) in Ikorodu, after watching paper registers fill up with the names of absent students."
    >
      <Section
        title="Why does Presently exist?"
        answer="In a large class, a paper sheet cannot show who was in the room. Friends sign for each other, sheets go missing, and departments later use those records to decide who may write exams. Presently ties each check-in to a student account, a place and a time."
      />
      <Section
        title="Is Presently an official LASUSTECH product?"
        answer="No. Presently began in the LASUSTECH community and was tried out in classes there. That is not an endorsement, partnership or university-wide contract."
      />
      <Section
        id="contact"
        title="How do I contact the team?"
        answer={<>Email <a className={textLink} href="mailto:support@getpresently.com.ng">support@getpresently.com.ng</a> for help, privacy requests or a campus demo. You can also find us on X as <a className={textLink} href="https://x.com/PresentlyNG">@PresentlyNG</a>.</>}
      />
      <div className="mt-16 flex flex-wrap items-center gap-6">
        <Link to="/register" className={mainAction}>Start free with one course</Link>
        <Link to="/blog" className={textLink}>Read the Presently blog</Link>
        <Link to="/volunteers" className={textLink}>Volunteer with us</Link>
      </div>
    </PublicPage>
  </>
);
