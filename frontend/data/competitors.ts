import type { FaqItem } from '../components/marketing/blocks';

export const CHECKED_ON = '1 January 2027';

const PRESENTLY = {
  install: 'Not needed. The check-in link opens in the phone’s browser. Students need an account and must be registered for the course.',
  offline: 'Limited. A check-in made without signal can wait on the phone, but it only counts if it is sent while the session is still open. For a hall with no signal, mark by hand.',
  payer: 'Lecturers or the school pay. Free for one course, ₦3,000 a month for unlimited courses, departments from ₦200,000 a year. Students pay nothing.',
  start: 'One lecturer can sign up and start. Your university and lecture hall must already be listed on Presently. If they are not, ask us or your administrator to add them.',
  approval: 'Not needed for a lecturer to open an account',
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
    title: 'Attenova Alternative for Lecturers',
    description: 'Attenova and Presently compared: face checks, offline use, who pays, who can start and exports. See when each one is the better choice.',
    heading: 'Presently or Attenova?',
    intro: 'Attenova is a campus-wide system with face checks, offline marking and hostel, chapel and exam attendance. Presently does one job, lecture attendance, and a single lecturer can start it. The biggest difference is who pays: Attenova charges students, Presently does not.',
    rows: [
      ['App install', 'Not needed. It works in the browser, and there is an Android app on Google Play.', PRESENTLY.install],
      ['How it checks', 'GPS radius, a live face match, and a class code or a QR code that changes every 15 seconds', 'Several location readings compared with the venue, plus device and network signals. No face check.'],
      ['Offline use', 'Yes. Saves the next 7 days of classes and sends check-ins when the network returns.', PRESENTLY.offline],
      ['Price and who pays', '₦0 for the university. Students pay ₦5,000 a semester as standard, and a university can agree a different fee.', PRESENTLY.payer],
      ['Who can start', 'The university joins first. Attenova says setup typically takes 3 weeks.', PRESENTLY.start],
      ['Institution approval', 'Needed. University administrators approve which staff emails can sign up.', PRESENTLY.approval],
      ['Exports', 'Excel and PDF', PRESENTLY.exports],
      ['Beyond lectures', 'Hostel bed-checks, chapel, exams, leave requests, exit passes and class quizzes', 'None. Presently covers lectures only.'],
    ],
    stronger: [
      'It checks the student’s face, so a borrowed phone is harder to use. Presently has no face check.',
      'It is built to work without a network.',
      'It covers hostels, chapel, exams and leave in one system.',
    ],
    presently: [
      'Students are never charged.',
      'A lecturer can start with one course, without waiting for the university to join.',
      'The lecturer and department prices are published.',
    ],
    chooseThem: 'Your university wants one system for classes, hostels, chapel and exams, needs face checks or offline marking, and is comfortable with students paying a semester fee.',
    choosePresently: 'You are a lecturer or a department that wants reliable lecture registers soon, without asking students for money or their faces.',
    faq: [
      { q: 'Is Attenova free?', a: 'It is free for the university. Attenova’s pricing page says each student pays an activation fee of ₦5,000 a semester as standard, and that a university can agree a higher or lower fee.' },
      { q: 'Does Presently use face recognition?', a: 'No. Presently checks location, device and network signals. That means it does not store face data, but it also cannot confirm who is holding the phone.' },
      { q: 'Which one works better without internet?', a: 'Attenova. It is designed to save check-ins and send them later. Presently expects a connection while the session is open, with marking by hand as the fallback.' },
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
    title: 'Zentor Alternative for Lecturers',
    description: 'Zentor and Presently compared: rotating QR, face photos, parent access, prices and who can start. See when each one fits your class.',
    heading: 'Presently or Zentor?',
    intro: 'Zentor checks each scan by device, location and a face photo, and gives parents their own view. Presently has fewer checks and no parent portal, but one lecturer can start free and the prices are public. Both run in the browser.',
    rows: [
      ['App install', 'Not needed. It runs in the browser on any phone with a camera.', PRESENTLY.install],
      ['How it checks', 'A QR code that refreshes every few seconds, device lock, browser fingerprint, location and a face photo', 'Several location readings compared with the venue, plus device and network signals. The QR code stays the same for the session.'],
      ['Offline use', 'Take the class on paper, then enter it in bulk. Those records join the same reports.', PRESENTLY.offline],
      ['Price and who pays', 'We found no price on the pages we checked', PRESENTLY.payer],
      ['Who can start', 'Its terms describe users as members of partner institutions', PRESENTLY.start],
      ['Institution approval', 'Appears to be needed, because accounts are for partner institutions. Confirm with Zentor.', PRESENTLY.approval],
      ['Exports', 'Excel and CSV', PRESENTLY.exports],
      ['Parent access', 'Yes. Parents get alerts and a read-only view.', 'None'],
    ],
    stronger: [
      'Its QR code refreshes every few seconds, so a forwarded screenshot soon stops working.',
      'It keeps a face photo with each check-in, which helps when a mark is disputed.',
      'Parents can follow attendance.',
    ],
    presently: [
      'You can see the price before you speak to anyone.',
      'One lecturer can start with one free course and unlimited students.',
      'Students do not have to give a face photo.',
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
    title: 'Ueno Alternative for Lecturers',
    description: 'Ueno and Presently compared: app installs, face checks, offline use, prices and who can start. See when each one suits your lecture.',
    heading: 'Presently or Ueno?',
    intro: 'Ueno uses two phone apps. The student’s phone must be close to the lecturer’s, and the student passes a quick face check. Presently needs no app and compares the phone’s location with the venue. Ueno is stronger without internet. Presently is easier to open on any phone.',
    rows: [
      ['App install', 'Needed. Students install an iPhone or Android app. The lecturer app is listed for iPhone only.', PRESENTLY.install],
      ['How it checks', 'The student’s phone must be near the lecturer’s phone, then a face check', 'Several location readings compared with the venue, plus device and network signals. No face check.'],
      ['Offline use', 'Yes. Check-ins are saved on the phone and sent when there is signal.', PRESENTLY.offline],
      ['Price and who pays', 'The lecturer app is free to download. We found no price for departments.', PRESENTLY.payer],
      ['Who can start', 'The site offers a demo or a pilot, set up for a few courses', PRESENTLY.start],
      ['Institution approval', 'Not stated. Ask Uenolabs.', PRESENTLY.approval],
      ['Exports', 'Lecturers can download the record. The file format is not stated.', PRESENTLY.exports],
      ['Current use', 'Uenolabs says it is in pilot at three institutions', 'Started and first tried out in classes at LASUSTECH. That is not an endorsement by the university.'],
    ],
    stronger: [
      'It compares phones with each other, so it does not depend on GPS inside a concrete hall.',
      'It checks the student’s face.',
      'It keeps working when the hall has no internet.',
    ],
    presently: [
      'Nobody installs anything, and a lecturer can use any phone or laptop.',
      'The lecturer price is published, and one course is free.',
      'PDF, Excel and CSV exports are listed up front.',
    ],
    chooseThem: 'Your hall has poor GPS or no internet, the lecturer uses an iPhone, and students can all install an app.',
    choosePresently: 'Your class has a mix of phones with little storage, or the lecturer uses Android or a laptop.',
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
