import { campus, centroid, dist, TRACK, HILL, type Vec2, type RawBuilding } from './campus';

export type Category =
  | 'academic'
  | 'residential'
  | 'food'
  | 'sports'
  | 'facility'
  | 'landmark'
  | 'gate'
  | 'transport'
  | 'offcampus';

/** Opening hours: list of rules; days use 0 = Sunday … 6 = Saturday. */
export type Hours = { d: number[]; o: string; c: string }[];

export interface Place {
  id: string;
  code?: string;
  name: string;
  nameZh?: string;
  category: Category;
  description: string;
  pos: Vec2;
  door: Vec2;
  node: number;
  building?: number; // index into campus.buildings
  floors?: number;
  facilities?: string[];
  hours?: Hours;
  keywords: string[];
  parent?: string;
  listed: boolean; // shown in the directory / search
}

export const CATEGORY_INFO: Record<Category, { label: string; color: string }> = {
  academic: { label: 'Academic', color: '#1E5F63' },
  residential: { label: 'Residence', color: '#4E7D4A' },
  food: { label: 'Food & drink', color: '#B8492F' },
  sports: { label: 'Sports', color: '#C8932E' },
  facility: { label: 'Facility', color: '#2F6DB3' },
  landmark: { label: 'Landmark', color: '#8A5A9E' },
  gate: { label: 'Gate', color: '#5B5047' },
  transport: { label: 'Transport', color: '#2F6DB3' },
  offcampus: { label: 'Nearby', color: '#7A6E64' },
};

const WEEKDAYS = [1, 2, 3, 4, 5];
const ALLDAYS = [0, 1, 2, 3, 4, 5, 6];
const ACADEMIC_HOURS: Hours = [
  { d: WEEKDAYS, o: '07:30', c: '22:00' },
  { d: [6], o: '08:00', c: '18:00' },
];

type Meta = Partial<Omit<Place, 'pos' | 'door' | 'node' | 'building'>> & { id: string };

/** Curated details keyed by OSM name (or osm id for unnamed footprints). */
const META: Record<string, Meta> = {
  A1: {
    id: 'a1', code: 'A1', name: 'Academic Building A1', category: 'academic',
    description: 'Western end of the academic arc, next to Tan Hua Choon Auditorium. Lecture theatres, classrooms and offices.',
    facilities: ['Lecture theatres', 'Classrooms', 'Offices', 'Restrooms'], hours: ACADEMIC_HOURS,
  },
  '544542216': {
    id: 'auditorium', name: 'Tan Hua Choon Auditorium', category: 'facility',
    description: 'Auditorium hall beside A1 used for convocations, talks and performances.',
    facilities: ['Auditorium', 'Stage', 'Foyer'], keywords: ['hall', 'convocation', 'auditorium', 'thc'],
  },
  A2: {
    id: 'a2', code: 'A2', name: 'Academic Building A2', category: 'academic',
    description: 'Academic block between A1 and A3 with classrooms and computer labs.',
    facilities: ['Classrooms', 'Computer labs', 'Study corners'], hours: ACADEMIC_HOURS,
  },
  A3: {
    id: 'a3', code: 'A3', name: 'A3 · Baixing Building', nameZh: '百姓大楼', category: 'academic', floors: 9,
    description: 'The 9-storey courtyard building at the centre of the academic arc. Home of the library, with ZUS Coffee on the lake side.',
    facilities: ['Library', 'Classrooms', 'Courtyard', 'ZUS Coffee', 'Food corner'], hours: ACADEMIC_HOURS,
    keywords: ['library', 'baixing', 'main', 'courtyard', 'zus'],
  },
  A4: {
    id: 'a4', code: 'A4', name: 'Academic Building A4', category: 'academic',
    description: 'Academic block east of A3 facing Furong Lake.',
    facilities: ['Classrooms', 'Labs', 'Offices'], hours: ACADEMIC_HOURS,
  },
  A5: {
    id: 'a5', code: 'A5', name: 'Academic Building A5', category: 'academic',
    description: 'Eastern end of the academic arc, closest to the sports fields.',
    facilities: ['Classrooms', 'Labs', 'Offices'], hours: ACADEMIC_HOURS,
  },
  B1: {
    id: 'b1', code: 'B1', name: 'B1 · Student Activity Centre', nameZh: '学生活动中心', category: 'sports',
    description: 'Student activity centre east of the lake: indoor sports hall, club rooms and event space. Outdoor courts are just south.',
    facilities: ['Sports hall', 'Club rooms', 'Event space', 'Gym'],
    hours: [{ d: ALLDAYS, o: '08:00', c: '22:00' }], keywords: ['gym', 'hall', 'activity', 'club', 'sac'],
  },
  'Canteen D6': {
    id: 'd6', code: 'D6', name: 'Canteen D6', nameZh: 'D6食堂', category: 'food', floors: 3,
    description: 'Three-storey halal canteen in the D residences with Chinese, Malaysian and Asian stalls. Momoyo is here too.',
    facilities: ['Food court', 'Halal', 'Takeaway', 'Momoyo'],
    hours: [{ d: ALLDAYS, o: '07:00', c: '22:00' }], keywords: ['canteen', 'food', 'halal', 'makan', 'momoyo', 'dining'],
  },
  LY3: {
    id: 'ly3', code: 'LY3', name: 'LY3 Canteen', nameZh: 'LY3食堂', category: 'food', floors: 2,
    description: 'Two-storey food court in the middle of the Ling Yun residences.',
    facilities: ['Food court', 'Groceries', 'Seating'],
    hours: [{ d: ALLDAYS, o: '07:00', c: '22:30' }], keywords: ['canteen', 'food', 'ling yun', 'makan', 'dining'],
  },
  'Musical Island': {
    id: 'musical-island', name: 'Musical Island', nameZh: '水上音乐厅 · 小巨蛋', category: 'food',
    description: 'The little dome on the edge of Furong Lake: an open-air stage with LakeFront Café beside it.',
    facilities: ['LakeFront Café', 'Open-air stage', 'Lake view'],
    hours: [{ d: ALLDAYS, o: '08:00', c: '22:00' }], keywords: ['cafe', 'lakefront', 'dome', 'concert', 'stage'],
  },
  'Guard House': {
    id: 'guard-house', name: 'Guard House · East Gate', category: 'gate',
    description: 'Security post at the East Gate on Persiaran Sunsuria. Visitor passes and lost-and-found drop-off.',
    facilities: ['Security', 'Visitor registration'], hours: [{ d: ALLDAYS, o: '00:00', c: '24:00' }],
    keywords: ['security', 'guard', 'gate', 'pass'],
  },
  '544590723': {
    id: 'reservoir', name: 'Service Reservoir', category: 'facility',
    description: 'Water reservoir on the north-west edge of campus. Not open to students.', listed: false,
  },
  '616496734': {
    id: 'grandstand', name: 'Stadium Grandstand', category: 'sports',
    description: 'Covered grandstand along the running track.', listed: false,
  },
};

for (let i = 1; i <= 5; i++) {
  META[`D${i}`] = {
    id: `d${i}`, code: `D${i}`, name: `D${i} Residence`, category: 'residential', floors: 7,
    description: `Student residence block D${i} in the north-east hostel cluster, a short walk to Canteen D6.`,
    facilities: ['Rooms', 'Laundry', 'Wi-Fi', 'Study lounge'], keywords: ['hostel', 'dorm', 'residence', 'kolej'],
  };
}
for (const n of [1, 2, 4, 5, 6, 7, 8, 9]) {
  META[`LY${n}`] = {
    id: `ly${n}`, code: `LY${n}`, name: `Ling Yun ${n} Residence`, category: 'residential',
    description: `Ling Yun (LY) residence block ${n} on the north side of campus, around the LY3 canteen.`,
    facilities: ['Rooms', 'Laundry', 'Wi-Fi'], keywords: ['hostel', 'dorm', 'ling yun', 'lingyun', 'residence'],
  };
}

function nearestNode(p: Vec2) {
  let best = 0, bd = Infinity;
  campus.graph.nodes.forEach((n, i) => {
    const d = dist(n, p);
    if (d < bd) { bd = d; best = i; }
  });
  return best;
}

function buildPlaces(): Place[] {
  const out: Place[] = [];
  campus.buildings.forEach((b: RawBuilding, i) => {
    if (!b.campus) return;
    const meta = META[b.name ?? ''] ?? META[String(b.osm)];
    if (!meta) return;
    out.push({
      listed: true,
      keywords: [],
      ...meta,
      name: meta.name ?? b.name ?? 'Building',
      category: meta.category ?? 'facility',
      description: meta.description ?? '',
      nameZh: meta.nameZh ?? b.nameZh ?? undefined,
      pos: centroid(b.poly),
      door: b.door,
      node: b.node,
      building: i,
      floors: meta.floors ?? b.levels ?? undefined,
    });
  });

  // Red tower on the hill (60-vertex circle, no name in OSM)
  const tower = campus.buildings.findIndex((b) => b.campus && !b.name && b.poly.length > 40);
  const add = (p: Omit<Place, 'node' | 'door' | 'keywords' | 'listed'> & Partial<Pick<Place, 'door' | 'keywords' | 'listed'>>) =>
    out.push({ keywords: [], listed: true, door: p.pos, node: nearestNode(p.door ?? p.pos), ...p });

  if (tower >= 0) {
    add({
      id: 'red-tower', name: 'Red Tower Hill', category: 'landmark', pos: centroid(campus.buildings[tower].poly), building: tower,
      description: 'Forest hill on the west side of campus, crowned by the red tower. Good for a sunset walk; trails can be muddy after rain.',
      facilities: ['Trail', 'Viewpoint'], keywords: ['hill', 'forest', 'hike', 'country park', 'tower'],
    });
  } else {
    add({ id: 'red-tower', name: 'Red Tower Hill', category: 'landmark', pos: HILL.center, description: 'Forest hill on the west side of campus.' });
  }

  const lake = campus.water.reduce((a, b) => (b.poly.length > a.poly.length ? b : a));
  add({
    id: 'furong-lake', name: 'Furong Lake', nameZh: '芙蓉湖', category: 'landmark', pos: centroid(lake.poly),
    description: 'The lake at the heart of campus, named after Furong Lake at XMU in Xiamen. A loop path runs around it.',
    facilities: ['Lakeside path', 'Benches'], keywords: ['lake', 'furong', 'jog', 'walk'],
  });

  const statue = campus.pois.find((p) => p.kind === 'memorial');
  if (statue) {
    add({
      id: 'tan-kah-kee', name: 'Tan Kah Kee Statue', nameZh: '陈嘉庚纪念碑', category: 'landmark', pos: statue.pos,
      description: 'Statue of Tan Kah Kee, founder of Xiamen University, on the main lawn in front of A3.',
      keywords: ['statue', 'founder', 'lawn', 'photo'],
    });
  }
  const library = campus.pois.find((p) => p.kind === 'library');
  if (library) {
    add({
      id: 'library', name: 'Library', category: 'facility', pos: library.pos, parent: 'a3',
      description: 'Main library inside A3. Quiet floors, discussion rooms and printing.',
      facilities: ['Quiet study', 'Discussion rooms', 'Printing', 'Wi-Fi'],
      hours: [{ d: WEEKDAYS, o: '08:00', c: '22:00' }, { d: [6, 0], o: '09:00', c: '17:00' }],
      keywords: ['library', 'books', 'study', 'print', 'perpustakaan'],
    });
  }
  const gates = campus.pois.filter((p) => p.kind === 'gate' && p.name === 'East Gate');
  if (gates.length) {
    const gp: Vec2 = [gates.reduce((s, g) => s + g.pos[0], 0) / gates.length, gates.reduce((s, g) => s + g.pos[1], 0) / gates.length];
    add({ id: 'east-gate', name: 'East Gate', category: 'gate', pos: gp, description: 'Main vehicle and pedestrian gate on Persiaran Sunsuria.', keywords: ['gate', 'entrance', 'grab', 'pickup'] });
  }
  const bus = campus.pois.find((p) => p.kind === 'bus_stop' && p.name === 'Universiti Xiamen');
  if (bus) {
    add({
      id: 'bus-stop', name: 'Universiti Xiamen bus stop', category: 'transport', pos: bus.pos,
      description: 'Bus stop on Persiaran Sunsuria outside the East Gate.', keywords: ['bus', 'stop', 'shuttle', 'erl'],
    });
  }

  // Sports pitches
  const sportName: Record<string, string> = { tennis: 'Tennis Court', volleyball: 'Volleyball Court', soccer: 'Futsal Pitch', basketball: 'Basketball Court' };
  const seen = new Set<string>();
  for (const p of campus.pitches) {
    if (seen.has(p.sport)) continue;
    seen.add(p.sport);
    add({
      id: `pitch-${p.sport}`, name: sportName[p.sport] ?? 'Sports pitch', category: 'sports', pos: centroid(p.poly),
      description: 'Outdoor court south of the Student Activity Centre. Floodlit in the evening.',
      hours: [{ d: ALLDAYS, o: '07:00', c: '23:00' }], keywords: ['court', 'sport', p.sport],
    });
  }
  add({
    id: 'track', name: 'Running Track & Field', category: 'sports', pos: TRACK.center,
    description: '400 m athletics track with a football field and covered grandstand in the south-east corner of campus.',
    facilities: ['400 m track', 'Football field', 'Grandstand'],
    hours: [{ d: ALLDAYS, o: '06:30', c: '22:00' }], keywords: ['track', 'stadium', 'running', 'football', 'field', 'jog'],
  });

  // Bell Avenue — shops and restaurants across Jalan Sunsuria (from OSM)
  const FOODISH = new Set(['restaurant', 'cafe', 'fast_food', 'ice_cream', 'convenience', 'food_court']);
  campus.pois.forEach((p, i) => {
    if (!p.name || !FOODISH.has(p.kind) || p.pos[1] < 300) return;
    add({
      id: `bell-${i}`, name: p.name, category: 'offcampus', pos: p.pos,
      description: `${p.kind === 'convenience' ? 'Convenience store' : 'Food & drink'} at Bell Avenue, across Jalan Sunsuria from the main lawn.`,
      keywords: ['bell avenue', 'sunsuria', 'off campus', p.kind, ...(p.cuisine ? p.cuisine.split(';') : [])],
      listed: false,
    });
  });

  return out;
}

export const PLACES: Place[] = buildPlaces();
export const PLACE_BY_ID = new Map(PLACES.map((p) => [p.id, p]));
export const PLACE_BY_BUILDING = new Map(PLACES.filter((p) => p.building !== undefined && !p.parent).map((p) => [p.building!, p]));

export function getPlace(id: string | null | undefined) {
  return id ? PLACE_BY_ID.get(id) : undefined;
}

/** Find a place from free text such as "A3#305", "LY3 canteen", "B1-102", "Library". */
export function resolveLocation(text: string): Place | undefined {
  if (!text) return undefined;
  const t = text.toUpperCase();
  const m = t.match(/\b(A[1-5]|B1|D[1-6]|LY\s?[1-9])(?=$|[^0-9A-Z]|[#\-_. ]|G?\d)/);
  if (m) {
    const code = m[1].replace(/\s/g, '');
    const p = PLACES.find((pl) => pl.code === code);
    if (p) return p;
  }
  const lower = text.toLowerCase();
  return PLACES.find((p) => p.name.toLowerCase() === lower) ??
    PLACES.find((p) => lower.includes(p.name.toLowerCase())) ??
    PLACES.find((p) => p.keywords.some((k) => k.length > 3 && lower.includes(k)));
}

export function searchPlaces(q: string, limit = 12): Place[] {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  const scored: { p: Place; score: number }[] = [];
  for (const p of PLACES) {
    const hay = [p.code ?? '', p.name, p.nameZh ?? '', ...p.keywords, CATEGORY_INFO[p.category].label].join(' ').toLowerCase();
    let score = 0;
    if (p.code?.toLowerCase() === s) score = 100;
    else if (p.name.toLowerCase().startsWith(s)) score = 60;
    else if (p.code?.toLowerCase().startsWith(s)) score = 55;
    else if (hay.includes(s)) score = 30;
    else {
      const words = s.split(/\s+/);
      if (words.every((w) => hay.includes(w))) score = 20;
    }
    if (!p.listed) score -= 8;
    if (score > 0) scored.push({ p, score });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit).map((x) => x.p);
}
