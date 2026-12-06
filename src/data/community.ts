import { dayOffset } from '../lib/time';

export type BoardId = 'general' | 'academics' | 'housing' | 'marketplace' | 'lostfound' | 'rides' | 'events';

export const BOARDS: { id: BoardId; name: string; blurb: string; color: string }[] = [
  { id: 'general', name: 'Campus Chat', blurb: 'Anything and everything XMUM', color: '#1E5F63' },
  { id: 'academics', name: 'Study & Courses', blurb: 'Notes, study groups, course advice', color: '#2F6DB3' },
  { id: 'housing', name: 'Hostel Life', blurb: 'LY & D blocks, roommates, laundry', color: '#4E7D4A' },
  { id: 'marketplace', name: 'Marketplace', blurb: 'Buy, sell, swap — books, fans, bikes', color: '#C8932E' },
  { id: 'lostfound', name: 'Lost & Found', blurb: 'Lost a card? Found a bottle?', color: '#B8492F' },
  { id: 'rides', name: 'Rides & Carpool', blurb: 'KLIA, ERL Salak Tinggi, KL trips', color: '#8A5A9E' },
  { id: 'events', name: 'Events & Meetups', blurb: 'What’s on around campus', color: '#D17A12' },
];

export interface Comment { id: string; author: string; hue: number; text: string; at: number; mine?: boolean }
export interface Post {
  id: string;
  board: BoardId;
  author: string;
  hue: number;
  anon: boolean;
  title: string;
  text: string;
  at: number;
  likes: number;
  comments: Comment[];
  price?: number;
  placeId?: string;
  mine?: boolean;
  pinned?: boolean;
}

const h = (n: number) => Date.now() - n * 3600e3;
let c = 0;
const cm = (author: string, hue: number, text: string, hoursAgo: number): Comment => ({ id: `sc${++c}`, author, hue, text, at: h(hoursAgo) });

/** SAMPLE posts written for the demo — authors are made-up handles. */
export const SEED_POSTS: Post[] = [
  {
    id: 'p1', board: 'general', author: 'XMUX team', hue: 12, anon: false, pinned: true, at: h(2), likes: 48,
    title: 'Welcome to the XMUX boards',
    text: 'Be kind, no personal info about others, and keep buy/sell posts in Marketplace. Tap a building tag on any post to see it on the 3D map.',
    comments: [cm('lakeside_lim', 200, 'The 3D map is so good, finally know where A4 actually is 😂', 1)],
  },
  {
    id: 'p2', board: 'academics', author: 'nightowl_cds', hue: 230, anon: false, at: h(5), likes: 17, placeId: 'library',
    title: 'Data Structures study group — Thu 8 pm, library discussion room',
    text: 'Going through past-year trees & graphs questions. 4 seats left, bring your laptop. Will share notes after.',
    comments: [cm('ayu.k', 340, 'Joining! Can we also do hashing?', 4), cm('nightowl_cds', 230, '@ayu.k sure, adding it', 3)],
  },
  {
    id: 'p3', board: 'lostfound', author: 'Anonymous', hue: 30, anon: true, at: h(7), likes: 6, placeId: 'musical-island',
    title: 'Found: blue water bottle near Musical Island',
    text: 'Stickers of a cat and a guitar. Left it with the guard house at the East Gate.',
    comments: [],
  },
  {
    id: 'p4', board: 'marketplace', author: 'moving_out_d3', hue: 160, anon: false, at: h(11), likes: 9, price: 35, placeId: 'd3',
    title: 'Selling: standing fan + desk lamp (D3)',
    text: 'Both working perfectly, used one semester. RM35 for both or RM20 each. Pick-up at D3 lobby.',
    comments: [cm('freshie_ly8', 90, 'Is the fan still available?', 9)],
  },
  {
    id: 'p5', board: 'rides', author: 'homebound', hue: 280, anon: false, at: h(20), likes: 4,
    title: 'Sharing Grab to KLIA on Friday 6 pm',
    text: 'Leaving from East Gate, 2 seats left. Split 3 ways ≈ RM15 each.',
    comments: [cm('jinwei', 50, 'Interested, DM?', 18)],
  },
  {
    id: 'p6', board: 'housing', author: 'Anonymous', hue: 120, anon: true, at: h(26), likes: 22, placeId: 'ly3',
    title: 'Which LY block has the best Wi-Fi?',
    text: 'LY8 keeps dropping at night 😩 thinking of requesting a room change.',
    comments: [cm('router_guy', 210, 'LY5 has been solid for me. Try the 5 GHz network', 25), cm('Anonymous', 20, 'Report it to IT helpdesk, they fixed ours in 2 days', 22)],
  },
  {
    id: 'p7', board: 'events', author: 'photo_club', hue: 40, anon: false, at: h(30), likes: 31, placeId: 'furong-lake',
    title: 'Sunset photowalk around Furong Lake — Sat 6.30 pm',
    text: 'Meet at the Tan Kah Kee statue. Phones welcome, no fancy camera needed. We end at LakeFront Café.',
    comments: [],
  },
  {
    id: 'p8', board: 'general', author: 'rainy_day', hue: 190, anon: false, at: h(40), likes: 57,
    title: 'PSA: afternoon storms are back',
    text: 'Pro tip: turn on “Sheltered routes” in directions — it keeps you along the A-blocks instead of across the lawn.',
    comments: [cm('a5_regular', 15, 'Life saver, thanks', 39)],
  },
];

export interface ClubEvent { id: string; title: string; at: number; end: number; placeId: string; blurb: string }
export interface Club {
  id: string;
  name: string;
  category: 'Arts' | 'Sports' | 'Tech' | 'Culture' | 'Service' | 'Academic' | 'Outdoors';
  members: number;
  blurb: string;
  meets: string;
  placeId: string;
  hue: number;
  icon: string;
  events: ClubEvent[];
}

const ev = (day: number, hour: number, dur: number) => {
  const s = dayOffset(day);
  s.setHours(Math.floor(hour), Math.round((hour % 1) * 60));
  return { at: s.getTime(), end: s.getTime() + dur * 3600e3 };
};

/** SAMPLE clubs & events. */
export const CLUBS: Club[] = [
  { id: 'robotics', name: 'Robotics & Makers Club', category: 'Tech', members: 86, hue: 205, icon: 'cpu', placeId: 'a5',
    blurb: 'Arduino nights, drone builds and the annual robot sumo. Beginners very welcome.', meets: 'Wednesdays 8 pm · A5 lab',
    events: [{ id: 'e1', title: 'Robot sumo build night', ...ev(2, 20, 2), placeId: 'a5', blurb: 'Kits provided. Bring a laptop.' }] },
  { id: 'coding', name: 'Coding & AI Society', category: 'Tech', members: 142, hue: 230, icon: 'code', placeId: 'a3',
    blurb: 'LeetCode Fridays, hackathon teams, and talks from alumni engineers.', meets: 'Fridays 7 pm · A3',
    events: [{ id: 'e2', title: 'Mini hackathon: campus apps', ...ev(4, 18, 5), placeId: 'a3', blurb: 'Build something for XMUM in 5 hours. Pizza included.' }] },
  { id: 'orchestra', name: 'Chinese Orchestra', category: 'Arts', members: 64, hue: 0, icon: 'music', placeId: 'auditorium',
    blurb: 'Erhu, pipa, guzheng and more — rehearsing for the end-of-year concert.', meets: 'Tue & Thu 7.30 pm · Tan Hua Choon Auditorium',
    events: [{ id: 'e3', title: 'Open rehearsal', ...ev(1, 19.5, 2), placeId: 'auditorium', blurb: 'Come listen, try an instrument after.' }] },
  { id: 'badminton', name: 'Badminton Club', category: 'Sports', members: 120, hue: 45, icon: 'trophy', placeId: 'b1',
    blurb: 'Social games and training for the inter-uni team.', meets: 'Mon, Wed 9 pm · B1 hall',
    events: [{ id: 'e4', title: 'Doubles social night', ...ev(0, 21, 2), placeId: 'b1', blurb: 'All levels. Shuttles provided.' }] },
  { id: 'hiking', name: 'Red Tower Hikers', category: 'Outdoors', members: 53, hue: 110, icon: 'mountain', placeId: 'red-tower',
    blurb: 'Sunrise and sunset walks up Red Tower Hill, plus monthly trips to Broga & Gunung Datuk.', meets: 'Saturdays 6.30 am · Guard House',
    events: [{ id: 'e5', title: 'Sunrise hike up Red Tower Hill', ...ev(5, 6.5, 2), placeId: 'red-tower', blurb: 'Bring water and a torch.' }] },
  { id: 'photo', name: 'Photography Club', category: 'Arts', members: 98, hue: 30, icon: 'camera', placeId: 'musical-island',
    blurb: 'Photowalks, editing workshops and the campus photo exhibition.', meets: 'Saturdays 6.30 pm · Furong Lake',
    events: [{ id: 'e6', title: 'Sunset photowalk', ...ev(5, 18.5, 1.5), placeId: 'tan-kah-kee', blurb: 'Meet at the statue.' }] },
  { id: 'volunteer', name: 'Volunteer Corps', category: 'Service', members: 77, hue: 150, icon: 'heart', placeId: 'b1',
    blurb: 'Community tutoring in Sepang, beach clean-ups and blood drives.', meets: 'Thursdays 6 pm · B1',
    events: [{ id: 'e7', title: 'Blood donation drive', ...ev(3, 10, 6), placeId: 'b1', blurb: 'Bring IC/passport. Eat breakfast first!' }] },
  { id: 'debate', name: 'Debate Society', category: 'Academic', members: 45, hue: 270, icon: 'mic', placeId: 'a2',
    blurb: 'British Parliamentary debating, public speaking, MUN prep.', meets: 'Tuesdays 8 pm · A2',
    events: [{ id: 'e8', title: 'Novice debate workshop', ...ev(1, 20, 2), placeId: 'a2', blurb: 'No experience needed.' }] },
  { id: 'culture', name: 'Malaysian Cultural Society', category: 'Culture', members: 110, hue: 15, icon: 'globe', placeId: 'tan-kah-kee',
    blurb: 'Deepavali, Hari Raya and CNY celebrations, plus food crawls for international students.', meets: 'Monthly · Main lawn',
    events: [{ id: 'e9', title: 'Club fair booth & kuih tasting', ...ev(5, 10, 8), placeId: 'tan-kah-kee', blurb: 'Free kuih while it lasts.' }] },
  { id: 'dance', name: 'Street Dance Crew', category: 'Arts', members: 70, hue: 320, icon: 'sparkles', placeId: 'musical-island',
    blurb: 'Hip-hop, K-pop and choreography classes; performing at the club fair.', meets: 'Sun 4 pm · Musical Island',
    events: [{ id: 'e10', title: 'K-pop random dance play', ...ev(6, 16, 2), placeId: 'musical-island', blurb: 'Everyone can join in.' }] },
];
