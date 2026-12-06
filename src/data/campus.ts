import raw from './campus.json';

export type Vec2 = [number, number]; // [x (east), z (south)] in metres

export interface RawBuilding {
  osm: number;
  name: string | null;
  nameZh: string | null;
  kind: string;
  amenity: string | null;
  levels: number | null;
  campus: boolean;
  poly: Vec2[];
  node: number;
  door: Vec2;
}

export interface RawPoi {
  kind: string;
  name: string | null;
  nameZh?: string | null;
  pos: Vec2;
  cuisine?: string;
  hours?: string;
  halal?: string;
}

export interface CampusData {
  attribution: string;
  origin: { lat: number; lon: number };
  metresPerDegree: { lat: number; lon: number };
  boundary: Vec2[];
  buildings: RawBuilding[];
  water: { name: string | null; poly: Vec2[] }[];
  green: { kind: 'grass' | 'park' | 'forest'; name: string | null; poly: Vec2[] }[];
  pitches: { sport: string; poly: Vec2[] }[];
  parking: Vec2[][];
  roads: { kind: string; name: string | null; private: boolean; bridge: boolean; pts: Vec2[] }[];
  trees: Vec2[];
  pois: RawPoi[];
  graph: { nodes: Vec2[]; edges: [number, number, string][] };
}

export const campus = raw as unknown as CampusData;

/** Running track — visible on satellite imagery in the SE corner, not mapped in OSM. */
// Centred on the OSM football pitch and turned to match it (about 10.5° off north-south).
export const TRACK = { center: [309.4, 202.3] as Vec2, length: 174, width: 96, rotation: 0.1845 };

/** Hill under the western forest ("Red Tower Hill"). Used to lift trees + tower. */
export const HILL = { center: [-372, -45] as Vec2, radius: 300, height: 26 };
export function hillHeight(x: number, z: number) {
  const d = Math.hypot(x - HILL.center[0], z - HILL.center[1]) / HILL.radius;
  if (d >= 1) return 0;
  const t = 1 - d * d;
  return HILL.height * t * t;
}

export function toLocal(lat: number, lon: number): Vec2 {
  return [
    (lon - campus.origin.lon) * campus.metresPerDegree.lon,
    -(lat - campus.origin.lat) * campus.metresPerDegree.lat,
  ];
}
export function toLatLon([x, z]: Vec2) {
  return {
    lat: campus.origin.lat - z / campus.metresPerDegree.lat,
    lon: campus.origin.lon + x / campus.metresPerDegree.lon,
  };
}

export function centroid(poly: Vec2[]): Vec2 {
  // area-weighted centroid; falls back to vertex mean for degenerate rings
  let a = 0, cx = 0, cz = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, z1] = poly[i];
    const [x2, z2] = poly[(i + 1) % poly.length];
    const f = x1 * z2 - x2 * z1;
    a += f; cx += (x1 + x2) * f; cz += (z1 + z2) * f;
  }
  if (Math.abs(a) < 1e-6) {
    return [poly.reduce((s, p) => s + p[0], 0) / poly.length, poly.reduce((s, p) => s + p[1], 0) / poly.length];
  }
  return [cx / (3 * a), cz / (3 * a)];
}

export function polyArea(poly: Vec2[]) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, z1] = poly[i];
    const [x2, z2] = poly[(i + 1) % poly.length];
    a += x1 * z2 - x2 * z1;
  }
  return Math.abs(a / 2);
}
export function polyPerimeter(poly: Vec2[]) {
  let p = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, z1] = poly[i];
    const [x2, z2] = poly[(i + 1) % poly.length];
    p += Math.hypot(x2 - x1, z2 - z1);
  }
  return p;
}

export function pointInPoly([x, z]: Vec2, poly: Vec2[]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i];
    const [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

export const dist = (a: Vec2, b: Vec2) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Oriented rectangle of a 4/5-point footprint: centre, half-sizes and angle of its first edge. */
export function orientedRect(poly: Vec2[]) {
  const c = centroid(poly);
  let best = { len: 0, ang: 0 };
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const len = dist(a, b);
    if (len > best.len) best = { len, ang: Math.atan2(b[1] - a[1], b[0] - a[0]) };
  }
  // snap angle so that "u" is the more east-west axis
  let ang = best.ang;
  while (ang > Math.PI / 4) ang -= Math.PI / 2;
  while (ang < -Math.PI / 4) ang += Math.PI / 2;
  const cos = Math.cos(ang), sin = Math.sin(ang);
  let hu = 0, hv = 0;
  for (const [x, z] of poly) {
    const dx = x - c[0], dz = z - c[1];
    hu = Math.max(hu, Math.abs(dx * cos + dz * sin));
    hv = Math.max(hv, Math.abs(-dx * sin + dz * cos));
  }
  return { center: c, hu, hv, angle: ang };
}

export const CAMPUS_CENTER: Vec2 = [-10, -20];
