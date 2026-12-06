import { campus, dist } from './campus';
import { PLACES, type Hours } from './places';

export interface MenuItem { name: string; price: number; tags?: ('veg' | 'spicy' | 'popular')[] }
export interface Stall {
  id: string;
  name: string;
  nameZh?: string;
  cuisine: string;
  halal: boolean | null;
  veg: boolean;
  items: MenuItem[];
  rating: number; // seed average
  ratings: number; // seed count
  hours?: Hours;
}
export type HalalStatus = 'certified' | 'partial' | 'no' | 'unknown';
export interface Outlet {
  id: string;
  name: string;
  nameZh?: string;
  placeId: string;
  where: string;
  kind: 'canteen' | 'cafe' | 'dessert' | 'kiosk';
  halal: HalalStatus;
  hours: Hours;
  price: 1 | 2 | 3;
  description: string;
  stalls: Stall[];
  palette: [string, string];
  payment: string[];
  verified: boolean; // name/location confirmed from map data or imagery
}

const DAILY = [0, 1, 2, 3, 4, 5, 6];
const WK = [1, 2, 3, 4, 5];

/**
 * Outlet names and locations come from OpenStreetMap and satellite imagery.
 * Stall lists, menus, prices and seed ratings are SAMPLE data — replace them with
 * what is actually on offer (the app shows a "sample menu" note).
 */
export const OUTLETS: Outlet[] = [
  {
    id: 'canteen-d6', name: 'Canteen D6', nameZh: 'D6食堂', placeId: 'd6', where: 'D6, ground – 2nd floor',
    kind: 'canteen', halal: 'certified', price: 1, verified: true,
    hours: [{ d: DAILY, o: '07:00', c: '22:00' }],
    description: 'The big halal canteen in the D residences. Three floors of Malaysian, Chinese-Muslim and Western stalls — busiest at 12 – 1 pm.',
    palette: ['#B8492F', '#E39A5B'], payment: ['Cash', 'DuitNow QR', 'Touch ’n Go'],
    stalls: [
      { id: 'd6-campur', name: 'Nasi Campur', cuisine: 'Malay economy rice', halal: true, veg: false, rating: 4.2, ratings: 214,
        items: [{ name: 'Rice + 1 meat + 2 veg', price: 7.5, tags: ['popular'] }, { name: 'Ayam masak merah set', price: 9 }, { name: 'Sambal sotong set', price: 10 }, { name: 'Vegetable only set', price: 5.5, tags: ['veg'] }] },
      { id: 'd6-chickenrice', name: 'Ayam Penyet & Chicken Rice', cuisine: 'Chicken rice', halal: true, veg: false, rating: 4.4, ratings: 301,
        items: [{ name: 'Roasted chicken rice', price: 8.5, tags: ['popular'] }, { name: 'Ayam penyet', price: 11, tags: ['spicy'] }, { name: 'Steamed chicken rice', price: 8.5 }] },
      { id: 'd6-noodle', name: 'Lanzhou Noodle Bar', nameZh: '兰州拉面', cuisine: 'Chinese-Muslim noodles', halal: true, veg: false, rating: 4.5, ratings: 188,
        items: [{ name: 'Beef hand-pulled noodles', price: 13.9, tags: ['popular'] }, { name: 'Lamb dry noodles', price: 15.9, tags: ['spicy'] }, { name: 'Tomato egg noodles', price: 10.9, tags: ['veg'] }] },
      { id: 'd6-mamak', name: 'Roti & Mamak Corner', cuisine: 'Mamak', halal: true, veg: true, rating: 4.1, ratings: 156,
        hours: [{ d: DAILY, o: '07:00', c: '15:00' }],
        items: [{ name: 'Roti canai (2 pcs)', price: 3.4, tags: ['veg', 'popular'] }, { name: 'Nasi lemak ayam', price: 8.9 }, { name: 'Maggi goreng', price: 7.5, tags: ['spicy'] }, { name: 'Teh tarik', price: 2.8 }] },
      { id: 'd6-western', name: 'Grill House', cuisine: 'Western', halal: true, veg: false, rating: 3.9, ratings: 97,
        hours: [{ d: DAILY, o: '11:00', c: '21:30' }],
        items: [{ name: 'Chicken chop + fries', price: 14.9, tags: ['popular'] }, { name: 'Fish & chips', price: 15.9 }, { name: 'Aglio olio', price: 11.9, tags: ['veg'] }] },
    ],
  },
  {
    id: 'canteen-ly3', name: 'LY3 Canteen', nameZh: 'LY3食堂', placeId: 'ly3', where: 'LY3, ground & 1st floor',
    kind: 'canteen', halal: 'partial', price: 1, verified: true,
    hours: [{ d: DAILY, o: '07:00', c: '22:30' }],
    description: 'Food court in the middle of the Ling Yun residences — the go-to for Chinese food, mala and late dinners. Halal and non-halal stalls are signposted.',
    palette: ['#1E5F63', '#5FA89F'], payment: ['Cash', 'DuitNow QR', 'Alipay', 'Touch ’n Go'],
    stalls: [
      { id: 'ly3-mala', name: 'Mala Tang', nameZh: '麻辣烫', cuisine: 'Sichuan', halal: false, veg: true, rating: 4.6, ratings: 412,
        items: [{ name: 'Pick-your-own bowl (per 100 g)', price: 3.8, tags: ['popular', 'spicy'] }, { name: 'Mala xiang guo (small)', price: 18, tags: ['spicy'] }, { name: 'Veg-only bowl', price: 12, tags: ['veg'] }] },
      { id: 'ly3-caifan', name: 'Cai Fan', nameZh: '经济饭', cuisine: 'Chinese economy rice', halal: false, veg: true, rating: 4.0, ratings: 233,
        items: [{ name: '1 meat + 2 veg', price: 7, tags: ['popular'] }, { name: 'Sweet & sour pork set', price: 9.5 }, { name: '3 veg', price: 5.5, tags: ['veg'] }] },
      { id: 'ly3-dumpling', name: 'Northern Dumplings', nameZh: '东北饺子', cuisine: 'Dumplings', halal: false, veg: true, rating: 4.3, ratings: 176,
        items: [{ name: 'Pork & cabbage (15 pcs)', price: 12.9, tags: ['popular'] }, { name: 'Leek & egg (15 pcs)', price: 11.9, tags: ['veg'] }, { name: 'Hot & sour soup', price: 6.5, tags: ['spicy'] }] },
      { id: 'ly3-korean', name: 'Seoul Bowl', cuisine: 'Korean', halal: true, veg: true, rating: 4.1, ratings: 129,
        items: [{ name: 'Chicken bibimbap', price: 13.9 }, { name: 'Kimchi fried rice', price: 11.9, tags: ['spicy'] }, { name: 'Tofu soup', price: 12.9, tags: ['veg'] }] },
      { id: 'ly3-breakfast', name: 'Morning Dim Sum', nameZh: '早点', cuisine: 'Breakfast', halal: false, veg: true, rating: 4.2, ratings: 88,
        hours: [{ d: DAILY, o: '07:00', c: '11:00' }],
        items: [{ name: 'Char siu bao', price: 2.5, tags: ['popular'] }, { name: 'Soy milk + youtiao', price: 4.5, tags: ['veg'] }, { name: 'Congee', price: 6 }] },
      { id: 'ly3-drinks', name: 'Tea & Juice Bar', cuisine: 'Drinks', halal: true, veg: true, rating: 4.0, ratings: 140,
        items: [{ name: 'Brown sugar milk tea', price: 7.9, tags: ['popular', 'veg'] }, { name: 'Fresh watermelon juice', price: 6, tags: ['veg'] }, { name: 'Iced lemon tea', price: 4, tags: ['veg'] }] },
    ],
  },
  {
    id: 'lakefront-cafe', name: 'LakeFront Café', placeId: 'musical-island', where: 'Musical Island, west shore of Furong Lake',
    kind: 'cafe', halal: 'unknown', price: 2, verified: true,
    hours: [{ d: DAILY, o: '08:00', c: '21:00' }],
    description: 'Coffee and light meals beside the little dome on the lake. Best seats in the late afternoon when the breeze picks up.',
    palette: ['#2D7D80', '#C8932E'], payment: ['Card', 'DuitNow QR'],
    stalls: [
      { id: 'lf-coffee', name: 'Coffee & Pastries', cuisine: 'Café', halal: null, veg: true, rating: 4.3, ratings: 167,
        items: [{ name: 'Iced latte', price: 10.9, tags: ['popular', 'veg'] }, { name: 'Butter croissant', price: 6.9, tags: ['veg'] }, { name: 'Matcha latte', price: 12.9, tags: ['veg'] }] },
      { id: 'lf-meals', name: 'Light Meals', cuisine: 'Western', halal: null, veg: true, rating: 4.0, ratings: 72,
        items: [{ name: 'Chicken pesto pasta', price: 16.9 }, { name: 'Big breakfast', price: 18.9, tags: ['popular'] }, { name: 'Mushroom soup + bread', price: 9.9, tags: ['veg'] }] },
    ],
  },
  {
    id: 'zus-a3', name: 'ZUS Coffee', placeId: 'a3', where: 'A3, lake-side ground floor',
    kind: 'cafe', halal: 'unknown', price: 2, verified: true,
    hours: [{ d: WK, o: '08:00', c: '20:00' }, { d: [6], o: '09:00', c: '17:00' }],
    description: 'Coffee chain outlet on the north side of A3 — the queue between classes moves fast; order ahead in their app.',
    palette: ['#1D3A6E', '#4F7CC2'], payment: ['Card', 'E-wallet', 'App'],
    stalls: [
      { id: 'zus-bar', name: 'Coffee bar', cuisine: 'Coffee', halal: null, veg: true, rating: 4.4, ratings: 260,
        items: [{ name: 'Americano', price: 8.9, tags: ['veg'] }, { name: 'Spanish latte', price: 12.9, tags: ['popular', 'veg'] }, { name: 'Chocolate', price: 11.9, tags: ['veg'] }] },
    ],
  },
  {
    id: 'momoyo-d6', name: 'Momoyo', placeId: 'd6', where: 'D6 canteen building',
    kind: 'dessert', halal: 'unknown', price: 1, verified: true,
    hours: [{ d: DAILY, o: '10:00', c: '22:00' }],
    description: 'Ice cream and fruit tea for after dinner. Cheap, sweet, always a line at 8 pm.',
    palette: ['#D8664A', '#F2B5A0'], payment: ['Cash', 'E-wallet'],
    stalls: [
      { id: 'momoyo-bar', name: 'Ice cream & tea', cuisine: 'Dessert', halal: null, veg: true, rating: 4.2, ratings: 190,
        items: [{ name: 'Soft-serve cone', price: 2, tags: ['popular', 'veg'] }, { name: 'Lemon tea (L)', price: 5, tags: ['veg'] }, { name: 'Sundae', price: 6, tags: ['veg'] }] },
    ],
  },
  {
    id: 'a3-corner', name: 'A3 Food Corner', placeId: 'a3', where: 'A3, lawn side',
    kind: 'kiosk', halal: 'unknown', price: 1, verified: false,
    hours: [{ d: WK, o: '08:00', c: '17:00' }],
    description: 'Grab-and-go snacks between classes on the lawn side of A3. (Name not confirmed — tap “Suggest an edit”.)',
    palette: ['#4E7D4A', '#9DBB7F'], payment: ['Cash', 'DuitNow QR'],
    stalls: [
      { id: 'a3-snacks', name: 'Snacks & sandwiches', cuisine: 'Snacks', halal: null, veg: true, rating: 3.8, ratings: 41,
        items: [{ name: 'Egg sandwich', price: 4.5, tags: ['veg'] }, { name: 'Curry puff', price: 2, tags: ['popular'] }, { name: 'Kopi O', price: 2.5, tags: ['veg'] }] },
    ],
  },
  {
    id: 'a1-cafe', name: 'A1 Café', placeId: 'a1', where: 'West annex beside A1',
    kind: 'cafe', halal: 'unknown', price: 1, verified: false,
    hours: [{ d: WK, o: '08:00', c: '18:00' }],
    description: 'Small café on the A1 side of the academic arc. (Name not confirmed — tap “Suggest an edit”.)',
    palette: ['#8A5A9E', '#C59BD3'], payment: ['Cash', 'DuitNow QR'],
    stalls: [
      { id: 'a1-bar', name: 'Café counter', cuisine: 'Café', halal: null, veg: true, rating: 3.9, ratings: 35,
        items: [{ name: 'Nasi lemak bungkus', price: 4 }, { name: 'Iced Milo', price: 4, tags: ['popular', 'veg'] }, { name: 'Toast set', price: 5.5, tags: ['veg'] }] },
    ],
  },
];

/** Restaurants and shops at Bell Avenue (OpenStreetMap), across Jalan Sunsuria from the main lawn. */
export const NEARBY = PLACES.filter((p) => p.category === 'offcampus').map((p) => {
  const poi = campus.pois.find((x) => x.name === p.name && dist(x.pos, p.pos) < 1);
  return {
    place: p,
    kind: poi?.kind ?? 'restaurant',
    cuisine: poi?.cuisine?.split(';').map((s) => s.replace(/_/g, ' ')) ?? [],
    hours: poi?.hours,
  };
});

/** Crowd estimate (0–1) by hour for canteens/cafés. Estimated from typical class breaks — not live. */
export function crowdAt(kind: Outlet['kind'], d = new Date()) {
  const h = d.getHours() + d.getMinutes() / 60;
  const peak = (c: number, w: number, a: number) => a * Math.exp(-((h - c) ** 2) / (2 * w * w));
  const weekend = d.getDay() === 0 || d.getDay() === 6 ? 0.6 : 1;
  let v = 0;
  if (kind === 'canteen') v = peak(8, 0.8, 0.45) + peak(12.4, 0.8, 1) + peak(18.6, 1, 0.85) + peak(21, 0.8, 0.3);
  else if (kind === 'cafe') v = peak(9.5, 1.2, 0.6) + peak(14, 1.5, 0.55) + peak(16.5, 1, 0.5);
  else if (kind === 'dessert') v = peak(15, 1.2, 0.35) + peak(20.3, 1.1, 0.9);
  else v = peak(10, 0.6, 0.6) + peak(12, 0.6, 0.8) + peak(15.9, 0.6, 0.6);
  return Math.min(1, v * weekend);
}
export const crowdLabel = (v: number) => (v > 0.75 ? 'Very busy' : v > 0.5 ? 'Busy' : v > 0.25 ? 'Some queues' : 'Quiet');
export const halalLabel: Record<HalalStatus, string> = {
  certified: 'Halal',
  partial: 'Halal & non-halal stalls',
  no: 'Non-halal',
  unknown: 'Halal status unconfirmed',
};
export const priceLabel = (p: number) => (p === 1 ? 'Under RM 10' : p === 2 ? 'RM 10 – 20' : 'RM 20+');
