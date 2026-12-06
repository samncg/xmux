import { dayOffset } from '../lib/time';

export type NewsCategory = 'Announcements' | 'Academic' | 'Campus life' | 'Research' | 'Sports' | 'Careers';

export interface Article {
  id: string;
  title: string;
  category: NewsCategory;
  date: number;
  summary: string;
  body: string[];
  author: string;
  readMin: number;
  pinned?: boolean;
  art: { from: string; to: string; motif: 'roof' | 'waves' | 'grid' | 'sun' | 'leaf' };
}

const at = (n: number, h = 9) => {
  const d = dayOffset(n);
  d.setHours(h);
  return d.getTime();
};

/**
 * SAMPLE news items so the feed has something to show. Hook `loadNews()` in
 * src/lib/feeds.ts up to the university's real news source to replace them.
 */
export const NEWS: Article[] = [
  {
    id: 'n1', category: 'Announcements', date: at(0, 8), pinned: true, readMin: 2, author: 'Student Affairs (sample)',
    title: 'Final exam timetable is out — check your venues early',
    summary: 'Exam slots and venues for this semester are now published. Venues can differ from your usual classrooms.',
    body: [
      'The final examination timetable for this semester has been released on the student portal. Please check the date, time and venue of every paper — exam halls are often in different buildings from your usual classes.',
      'Arrive at least 20 minutes early and bring your student card. Tip: add your exam slots to XMUX as one-off classes and you will get a reminder with walking directions to the hall.',
      'Clashes must be reported to your programme office within one week of publication.',
    ],
    art: { from: '#B8492F', to: '#E39A5B', motif: 'grid' },
  },
  {
    id: 'n2', category: 'Campus life', date: at(-1, 15), readMin: 3, author: 'Campus Life desk (sample)',
    title: 'Club fair returns to the main lawn this weekend',
    summary: 'More than 60 student clubs will set up around the Tan Kah Kee statue — with performances on the stage at 7 pm.',
    body: [
      'The club fair is back on the main lawn this Saturday and Sunday from 10 am. Expect booths from music, sports, culture, tech and volunteering clubs, plus food trucks along the lawn path.',
      'Performances start at 7 pm on the stage near the statue. If it rains, the evening programme moves to the B1 Student Activity Centre.',
      'Find every club in the XMUX Clubs tab and tap “Join” to get their event reminders.',
    ],
    art: { from: '#1E5F63', to: '#5FA89F', motif: 'sun' },
  },
  {
    id: 'n3', category: 'Research', date: at(-2, 10), readMin: 4, author: 'Research Office (sample)',
    title: 'Students build low-cost sensors to monitor Furong Lake water quality',
    summary: 'A final-year team is logging temperature, turbidity and dissolved oxygen every 10 minutes from floating sensor buoys.',
    body: [
      'Three floating buoys now sit on Furong Lake, each carrying a small solar panel and a set of sensors. The final-year project team wants to understand how afternoon storms and runoff from the lawns change the lake through the day.',
      'The data is streamed to a public dashboard, and the team is looking for volunteers from biology and data science to help label algae samples.',
      'Spot a buoy? Please don’t move it — they are anchored at measured points.',
    ],
    art: { from: '#2F6DB3', to: '#7FB0E0', motif: 'waves' },
  },
  {
    id: 'n4', category: 'Sports', date: at(-3, 18), readMin: 2, author: 'Sports Centre (sample)',
    title: 'Inter-faculty futsal league: registrations open',
    summary: 'Teams of 8 – 10, matches on weeknights at the B1 courts. Registration closes Friday.',
    body: [
      'The inter-faculty futsal league is back. Each faculty can enter up to three teams; mixed teams are welcome.',
      'Matches run on weeknights from 8 pm at the outdoor courts south of B1. The final will be played under lights on the main field next to the running track.',
    ],
    art: { from: '#C8932E', to: '#EBC46E', motif: 'grid' },
  },
  {
    id: 'n5', category: 'Academic', date: at(-4, 11), readMin: 3, author: 'Library (sample)',
    title: 'Library extends opening hours during revision weeks',
    summary: 'The library in A3 stays open until midnight on weekdays for the next three weeks.',
    body: [
      'To support revision, the library will open until midnight Monday to Friday for the next three weeks. Discussion rooms can be booked up to 3 days ahead.',
      'Quiet floors are strictly silent; please take calls to the stairwells. Late-night walkers can use the lit route along the A-blocks and the lake path to get back to the residences.',
    ],
    art: { from: '#4E7D4A', to: '#9DBB7F', motif: 'leaf' },
  },
  {
    id: 'n6', category: 'Careers', date: at(-6, 14), readMin: 2, author: 'Career Services (sample)',
    title: 'Internship clinic: CV reviews every Wednesday',
    summary: 'Drop in for 15-minute CV and LinkedIn reviews in the career centre. Bring a printed copy.',
    body: [
      'Career Services runs drop-in CV clinics every Wednesday from 2 pm to 5 pm. Sessions are 15 minutes and first-come-first-served.',
      'Upcoming: mock interview day with alumni from tech, finance and media. Sign up through the student portal.',
    ],
    art: { from: '#5B5047', to: '#A1928A', motif: 'roof' },
  },
  {
    id: 'n7', category: 'Campus life', date: at(-8, 9), readMin: 2, author: 'Residential Services (sample)',
    title: 'Laundry rooms in the Ling Yun blocks get app payments',
    summary: 'Washers and dryers in LY blocks now accept e-wallet payments. Coins still work for now.',
    body: [
      'All washers and dryers in the Ling Yun residences can now be paid with an e-wallet QR code. You will get a notification when your cycle is done.',
      'Coin slots will stay until the end of the semester.',
    ],
    art: { from: '#8A5A9E', to: '#C59BD3', motif: 'waves' },
  },
];
