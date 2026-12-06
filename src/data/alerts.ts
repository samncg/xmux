import type { Vec2 } from './campus';
import { dayOffset } from '../lib/time';

export type AlertKind = 'construction' | 'maintenance' | 'notice';
export type Severity = 'info' | 'minor' | 'major';

export interface CampusAlert {
  id: string;
  kind: AlertKind;
  title: string;
  summary: string;
  detail: string;
  placeId?: string;
  zone?: Vec2[];
  start: number;
  end: number;
  severity: Severity;
  blocksPaths: boolean;
  detour?: string;
  updated: number;
  contractor?: string;
  hours?: string;
}

const d = (n: number, h = 8) => {
  const x = dayOffset(n);
  x.setHours(h);
  return x.getTime();
};

/**
 * SAMPLE construction & maintenance notices.
 * Zones are polygons in campus metres (x east, z south) — see src/data/campus.ts.
 * Replace with your facilities office feed; anything with `blocksPaths` is avoided by the router.
 */
export const ALERTS: CampusAlert[] = [
  {
    id: 'c-east-lake-path',
    kind: 'construction',
    title: 'East lakeside path resurfacing',
    summary: 'Path between the lake and B1 closed for new paving and drainage.',
    detail:
      'The footpath along the east shore of Furong Lake is being re-paved with permeable blocks and new drainage to stop the puddling after afternoon storms. The stretch from the Musical Island bridge junction to the B1 courts is fenced off.',
    placeId: 'b1',
    zone: [[210, -36], [234, -36], [236, 14], [214, 16]],
    start: d(-6),
    end: d(12, 18),
    severity: 'major',
    blocksPaths: true,
    detour: 'Use the service road behind B1, or the A5 side of the lake. Routes in XMUX already avoid it.',
    updated: d(-1, 15),
    contractor: 'Facilities contractor',
    hours: 'Works 8 am – 6 pm, Mon – Sat',
  },
  {
    id: 'c-ly-link',
    kind: 'construction',
    title: 'New covered link at Ling Yun',
    summary: 'Building a covered walkway from LY4/LY5 down to the lake path.',
    detail:
      'A covered walkway is going up between the Ling Yun residences and the north lake path, so the walk to class stays dry. The existing path below LY4 is closed while the roof columns are installed.',
    placeId: 'ly4',
    zone: [[-4, -160], [52, -160], [52, -138], [-4, -138]],
    start: d(-20),
    end: d(30, 18),
    severity: 'major',
    blocksPaths: true,
    detour: 'Walk round via the LY3 service road or the LY5 east path.',
    updated: d(-3, 10),
    contractor: 'Facilities contractor',
    hours: 'Works 8 am – 7 pm daily; noisy drilling 9 am – 12 pm',
  },
  {
    id: 'c-a3-courtyard',
    kind: 'construction',
    title: 'A3 courtyard waterproofing',
    summary: 'Part of the A3 courtyard is fenced; building entrances stay open.',
    detail:
      'Waterproofing works on the A3 courtyard deck. The courtyard benches are out of use, but every A3 entrance and the library stay open as usual.',
    placeId: 'a3',
    zone: [[-38, 86], [0, 86], [0, 116], [-38, 116]],
    start: d(-2),
    end: d(9, 18),
    severity: 'minor',
    blocksPaths: false,
    updated: d(-2, 9),
    hours: 'Works 7 pm – 11 pm to avoid class hours',
  },
  {
    id: 'm-track',
    kind: 'maintenance',
    title: 'Running track line re-marking',
    summary: 'Track lanes 1–4 closed on Saturday morning.',
    detail: 'Lanes 1–4 of the running track are being re-marked. The football field and lanes 5–8 stay open.',
    placeId: 'track',
    zone: [[262, 110], [350, 110], [350, 262], [262, 262]],
    start: d(5, 7),
    end: d(5, 13),
    severity: 'info',
    blocksPaths: false,
    updated: d(-1, 11),
  },
  {
    id: 'm-water-d',
    kind: 'maintenance',
    title: 'Water supply interruption · D1 – D3',
    summary: 'Water off 10 am – 2 pm for pump servicing.',
    detail:
      'Water to D1, D2 and D3 will be off from 10 am to 2 pm while the booster pumps are serviced. Please store some water the night before. Canteen D6 is not affected.',
    placeId: 'd1',
    start: d(2, 10),
    end: d(2, 14),
    severity: 'minor',
    blocksPaths: false,
    updated: d(0, 9),
  },
  {
    id: 'n-lawn-event',
    kind: 'notice',
    title: 'Main lawn set-up for weekend fair',
    summary: 'Tents on the main lawn from Thursday; paths stay open.',
    detail: 'Tents and a stage are going up on the main lawn by the Tan Kah Kee statue for the weekend club fair. Expect vans on the lawn path in the mornings.',
    placeId: 'tan-kah-kee',
    start: d(3, 8),
    end: d(6, 22),
    severity: 'info',
    blocksPaths: false,
    updated: d(-1, 16),
  },
];

export const alertActive = (a: CampusAlert, now = Date.now()) => a.start <= now && a.end >= now;
export const alertUpcoming = (a: CampusAlert, now = Date.now()) => a.start > now;
export const activeZones = (now = Date.now()) =>
  ALERTS.filter((a) => a.blocksPaths && a.zone && alertActive(a, now)).map((a) => a.zone!);
