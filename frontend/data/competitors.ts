import type { FaqItem } from '../components/marketing/blocks';

export const CHECKED_ON = '1 January 2027';

const PRESENTLY = {
  payer: 'You or your school. One course is free, unlimited courses cost ₦3,000 a month, and departments start at ₦200,000 a year. Students pay nothing.',
  start: 'One lecturer, today. Your university must be on Presently. If your hall is not listed, stand in it and add it yourself.',
  approval: 'Not needed for a lecturer to open an account',
  install: 'Not needed. Check-in opens in the phone’s browser. Students need an account and must be registered for the course.',
  checks: 'Several location readings compared with the hall, fake GPS checks, and a flag when one phone is used for two students. No face check.',
  doubts: 'Each flag comes with a reason. You mark the student present or absent, and your decision is kept.',
  offline: 'A student with Presently already open can scan without signal. The check-in is sent when the signal returns, up to 24 hours after class, for you to approve.',
  exports: 'PDF, Excel and CSV, as part of Lecturer Pro and department plans',
};

export interface Competitor {
  slug: string;
  name: string;
  site: string;
  sources: Array<[string, string]>;
  title: string;
  description: string;
  heading: string;
  intro: string;
  rows: Array<[string, string, string]>;
  stronger: string[];
  presently: string[];
  chooseThem: string;
  choosePresently: string;
  faq: FaqItem[];
}

export const COMPETITORS: Competitor[] = [
  {
    slug: 'attenova',
    name: 'Attenova',
    site: 'https://attenova.name.ng/',
    sources: [
      ['Attenova home page', 'https://attenova.name.ng/'],
      ['Attenova pricing', 'https://attenova.name.ng/pricing'],
      ['Attenova FAQ', 'https://attenova.name.ng/faq'],
    ],
    title: 'Attenova Alternative: Free for One Course',
    description: 'Attenova charges students ₦5,000 a semester as standard. Presently never charges students, and a lecturer can start free today. See both side by side.',
    heading: 'Presently or Attenova?',
    intro: 'For a lecturer, Presently. Your students pay nothing, your first course is free, and you can start today without waiting for the university to join. Attenova suits a university that also wants hostels, chapel and exams in one system.',
    rows: [
      ['Who pays', 'Students, ₦5,000 a semester as standard. A university can agree a different fee, and pays nothing itself.', PRESENTLY.payer],
      ['Who can start', 'The university joins first. Attenova says setup typically takes 3 weeks.', PRESENTLY.start],
      ['Institution approval', 'Needed. University administrators approve which staff emails can sign up.', PRESENTLY.approval],
      ['App install', 'Not needed. It works in the browser, and there is an Android app.', PRESENTLY.install],
      ['How it checks', 'GPS radius, a live face match, and a class code or a QR code that changes every 15 seconds', PRESENTLY.checks],
      ['Doubtful check-ins', 'Students can appeal a failed check-in, and the lecturer decides', PRESENTLY.doubts],
      ['No signal', 'Saves the next 7 days of classes and sends check-ins when the network returns', PRESENTLY.offline],
      ['Exports', 'Excel and PDF', PRESENTLY.exports],
      ['Beyond lectures', 'Hostels, chapel, exams, leave and quizzes', 'Lectures only'],
    ],
    stronger: [
      'It checks faces, so lending someone a phone is harder.',
      'It prepares a week of classes for offline use.',
      'It also covers hostels, chapel and exams.',
    ],
    presently: [
      'Your students are never charged. On Attenova, a class of 300 pays ₦1,500,000 a semester at the standard fee.',
      'You can start with one course today, without your university signing up first.',
      'You do not have to ask students for their faces.',
      'If your hall is missing, you add it yourself in a minute.',
    ],
    chooseThem: 'Your whole university wants one system for hostels, chapel, exams and classes, and students are willing to pay for it.',
    choosePresently: 'You teach a course and want a register you can rely on this week, at no cost to your students.',
    faq: [
      { q: 'Is Attenova free?', a: 'It is free for the university. Attenova’s pricing page says each student pays an activation fee of ₦5,000 a semester as standard, and that a university can agree a higher or lower fee.' },
      { q: 'Does Presently use face recognition?', a: 'No. Presently checks location, device and network signals. It does not store face data. It flags one phone being used for two students, but it cannot see who is holding the phone.' },
      { q: 'Do both work without internet?', a: 'Yes, in different ways. Attenova saves the next 7 days of classes on the phone. In Presently, a student who already has it open can scan without signal, and the lecturer approves the check-in when it arrives.' },
    ],
  },
  {
    slug: 'zentor',
    name: 'Zentor',
    site: 'https://zentor.ink/',
    sources: [
      ['Zentor home page', 'https://zentor.ink/'],
      ['About Zentor', 'https://zentor.ink/about'],
      ['Zentor terms', 'https://zentor.ink/terms'],
    ],
    title: 'Zentor Alternative: Free for One Course',
    description: 'Presently is free for one course with public prices, and one lecturer can start alone. See how it compares with Zentor on checks, offline use and cost.',
    heading: 'Presently or Zentor?',
    intro: 'For a lecturer, Presently. You can see the price, start with one free course and try it in your own hall today. Zentor suits an institution that wants face photos and a view for parents.',
    rows: [
      ['Who pays', 'We found no price on the pages we checked', PRESENTLY.payer],
      ['Who can start', 'Its terms describe users as members of partner institutions', PRESENTLY.start],
      ['Institution approval', 'Appears to be needed, because accounts are for partner institutions. Confirm with Zentor.', PRESENTLY.approval],
      ['App install', 'Not needed. It runs in the browser on any phone with a camera.', PRESENTLY.install],
      ['How it checks', 'A QR code that refreshes every few seconds, device lock, location and a face photo', PRESENTLY.checks],
      ['Doubtful check-ins', 'Held for the lecturer to approve, with a 48-hour review after class', PRESENTLY.doubts],
      ['No signal', 'Take the class on paper, then enter it in bulk', PRESENTLY.offline],
      ['Exports', 'Excel and CSV', PRESENTLY.exports],
      ['Parent access', 'Yes', 'No. Attendance stays between students, lecturers and the school.'],
    ],
    stronger: [
      'Its QR code keeps changing, so an old photo of it stops working.',
      'It keeps a face photo with each check-in.',
      'Parents can follow attendance.',
    ],
    presently: [
      'The price is public, and your first course is free.',
      'One lecturer can start without the institution becoming a partner.',
      'Students do not have to give a face photo.',
      'A student can check in without signal. You do not have to go back to paper.',
    ],
    chooseThem: 'Your institution is ready to join as a partner and wants face photos, stricter device rules and a view for parents.',
    choosePresently: 'You want to try location-checked attendance in your own course first, at a price you can already see.',
    faq: [
      { q: 'How much does Zentor cost?', a: 'We found no published price on Zentor’s home, about or terms pages on 1 January 2027. Ask Zentor at support@zentor.ink.' },
      { q: 'Do students install an app for either one?', a: 'No. Zentor says it runs in the browser, and Presently’s check-in link opens in the browser too.' },
      { q: 'Can parents see attendance in Presently?', a: 'No. Students see their own record, lecturers see their courses, and authorised administrators see their institution. Zentor has a parent view.' },
    ],
  },
  {
    slug: 'ueno',
    name: 'Ueno',
    site: 'https://www.uenolabs.com/ueno',
    sources: [
      ['Ueno product page', 'https://www.uenolabs.com/ueno'],
      ['Ueno for lecturers on the App Store', 'https://apps.apple.com/us/app/ueno-for-lecturers/id6759205612'],
    ],
    title: 'Ueno Alternative: Free for One Course',
    description: 'Ueno needs an app on every phone. Presently opens in the browser, is free for one course and has public prices. See both side by side.',
    heading: 'Presently or Ueno?',
    intro: 'For most classes, Presently. Nobody installs an app, any phone or laptop can run the session, and the price is public. Ueno suits a hall where GPS is poor and every student can install its app.',
    rows: [
      ['App install', 'Needed. Students install an iPhone or Android app. The lecturer app is listed for iPhone only.', PRESENTLY.install],
      ['Who pays', 'The lecturer app is free to download. We found no price for departments.', PRESENTLY.payer],
      ['Who can start', 'The site offers a demo or a pilot, set up for a few courses', PRESENTLY.start],
      ['Institution approval', 'Not stated. Ask Uenolabs.', PRESENTLY.approval],
      ['How it checks', 'The student’s phone must be near the lecturer’s phone, then a face check', PRESENTLY.checks],
      ['Doubtful check-ins', 'Not described on the pages we checked', PRESENTLY.doubts],
      ['No signal', 'Check-ins are saved on the phone and sent when there is signal', PRESENTLY.offline],
      ['Exports', 'Lecturers can download the record. The file format is not stated.', PRESENTLY.exports],
    ],
    stronger: [
      'It compares phones with each other, so poor GPS in a hall matters less.',
      'It checks the student’s face.',
    ],
    presently: [
      'Nobody has to install anything, so a full or old phone is not a problem.',
      'You can run it from Android, iPhone or a laptop. Ueno’s lecturer app is listed for iPhone only.',
      'The price is public, and your first course is free.',
      'Every flagged check-in comes with a reason, and you decide.',
    ],
    chooseThem: 'GPS does not work in your hall, you use an iPhone, and every student can install an app.',
    choosePresently: 'Your students have all kinds of phones, or you teach with Android or a laptop.',
    faq: [
      { q: 'Does Ueno work on Android?', a: 'For students, yes. On 1 January 2027 the Ueno site listed the lecturer app for iPhone only.' },
      { q: 'Does Ueno use GPS?', a: 'Its site describes checking that the student’s phone is close to the lecturer’s phone, followed by a face check. Presently compares the phone’s location with the lecture venue.' },
      { q: 'Is Ueno free?', a: 'The lecturer app is free to download from the App Store. We found no published price for departments or institutions, so ask Uenolabs.' },
    ],
  },
];

export const OTHER_TOOLS = [
  {
    name: 'AttendSys',
    site: 'https://attendsys.app/',
    text: 'Covers workplaces as well as campuses, with a GPS boundary, one device per student and course rep access. Organisations register first. The contact address on its site is in Ghana. We found no published price.',
  },
  {
    name: 'Fasvia Education',
    site: 'https://www.fasvia.app/education',
    text: 'Plans GPS or QR check-in for universities and polytechnics, with PDF and Excel exports. Its page says the education product is in beta, not publicly launched, and open through a waitlist.',
  },
];
