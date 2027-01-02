import React from 'react';
import { Photo, RelatedLinks } from './marketing/blocks';
import { PublicPage, Section, inlineLink } from './PublicPage';
import { SEO } from './SEO';

export const AboutPage: React.FC = () => (
  <>
    <SEO
      title="About Presently and Who Builds It"
      description="Presently is lecture attendance software started by a computer science student at LASUSTECH, Lagos. Read the story and contact the team."
      canonicalPath="/about"
      pageType="AboutPage"
    />
    {/* Photo from Pexels (Pexels licence), the same file as the landing page. */}
    <PublicPage
      name="About"
      title="Built by a student who saw the empty seats."
      visual={<Photo src="/images/landing/students-outside-1800.webp" srcSet="/images/landing/students-outside-900.webp 900w, /images/landing/students-outside-1800.webp 1800w" width={1800} height={1200} position="object-[44%_35%]" alt="Three students laughing together as they leave a campus building." />}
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
        answer={<>Email <a className={inlineLink} href="mailto:support@getpresently.com.ng">support@getpresently.com.ng</a> for help, privacy requests or a campus demo. You can also find us on X as <a className={inlineLink} href="https://x.com/PresentlyNG">@PresentlyNG</a>.</>}
      />
      <RelatedLinks
        links={[
          ['/for-lecturers', 'Presently for lecturers', 'How a session runs, what it costs and its limits'],
          ['/blog', 'Read the blog', 'Practical guides to lecture attendance'],
          ['/volunteers', 'Volunteer with us', 'Help build or design Presently'],
        ]}
      />
    </PublicPage>
  </>
);
