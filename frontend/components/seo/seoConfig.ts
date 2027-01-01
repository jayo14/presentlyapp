export const SITE_URL = (import.meta.env.VITE_SITE_URL || 'https://www.getpresently.com.ng').replace(/\/$/, '');
export const DEFAULT_TITLE = 'Lecture Attendance for Nigerian Universities | Presently';
export const TITLE_TEMPLATE = '%s | Presently';
export const DEFAULT_DESCRIPTION =
  'Students check in from their phones, Presently compares their location with the lecture venue, and your register is ready to export. Free for one course.';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;
export const TWITTER_HANDLE = '@PresentlyNG';
export const SUPPORT_EMAIL = 'support@getpresently.com.ng';

const PRIVATE_SECTIONS =
  /^\/(dashboard|login|register|forgot-password|reset-password|otp-verification|auth|email-verification|verify-email|check-in|accept-invite|billing|onboarding|unauthorized)(\/|$)/;

export const isPrivatePath = (pathname: string) => PRIVATE_SECTIONS.test(pathname);
