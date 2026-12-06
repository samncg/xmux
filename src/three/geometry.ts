import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { campus, orientedRect, polyArea, polyPerimeter, hillHeight, centroid, type Vec2, type RawBuilding } from '../data/campus';

export const v2 = ([x, z]: Vec2) => new THREE.Vector2(x, -z);

export function shapeOf(poly: Vec2[], holes: Vec2[][] = []) {
  const s = new THREE.Shape(poly.map(v2));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(v2)));
  return s;
}

/** Flat polygons at height y, merged into one geometry. */
export function flatGeometry(polys: Vec2[][], y: number, holes: Vec2[][][] = []) {
  const parts = polys.map((p, i) => {
    const g = new THREE.ShapeGeometry(shapeOf(p, holes[i] ?? []), 1);
    g.rotateX(-Math.PI / 2);
    g.translate(0, y, 0);
    return g;
  });
  if (!parts.length) return new THREE.BufferGeometry();
  return mergeGeometries(parts, false)!;
}

export interface Part {
  poly: Vec2[];
  holes?: Vec2[][];
  height: number;
  roof: 'hip' | 'flat' | 'steep' | 'low';
  base?: number;
}

/** Walls: plain prism. */
function wallGeometry(p: Part) {
  const g = new THREE.ExtrudeGeometry(shapeOf(p.poly, p.holes), { depth: p.height, bevelEnabled: false, steps: 1 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, p.base ?? 0, 0);
  return g;
}

/**
 * Hipped roof for any footprint: an extrusion whose bevel is offset inwards at the top
 * cap and outwards at the eave. Gives the sloped, overhanging tiled roofs of Jiageng
 * architecture without a straight-skeleton solver.
 */
function roofGeometry(p: Part) {
  const area = polyArea(p.poly) - (p.holes ?? []).reduce((s, h) => s + polyArea(h), 0);
  const perim = polyPerimeter(p.poly) + (p.holes ?? []).reduce((s, h) => s + polyPerimeter(h), 0);
  const halfWidth = area / perim; // ≈ half of the narrowest wing width for elongated shapes
  if (p.roof === 'flat') {
    const g = new THREE.ExtrudeGeometry(shapeOf(p.poly, p.holes), { depth: 0.8, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    g.translate(0, (p.base ?? 0) + p.height, 0);
    return g;
  }
  const pitch = p.roof === 'steep' ? 0.95 : p.roof === 'low' ? 0.28 : 0.62;
  const inset = Math.max(1.2, Math.min(p.roof === 'steep' ? 14 : 10, halfWidth * 0.82));
  const overhang = p.roof === 'low' ? 0.6 : 1.6;
  const rise = inset * pitch;
  const g = new THREE.ExtrudeGeometry(shapeOf(p.poly, p.holes), {
    depth: 0.01,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: rise,
    bevelSize: inset + overhang,
    bevelOffset: -inset,
    bevelSegments: 1,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, (p.base ?? 0) + p.height - 0.2, 0);
  return g;
}

export function buildParts(parts: Part[]) {
  const walls = mergeGeometries(parts.map(wallGeometry), false)!;
  const roofs = mergeGeometries(parts.map(roofGeometry), false)!;
  walls.computeBoundingBox();
  const top = Math.max(...parts.map((p) => (p.base ?? 0) + p.height));
  return { walls, roofs, top };
}

// ---------- footprints in an oriented frame ----------
type Frame = ReturnType<typeof orientedRect>;
const toWorld = (f: Frame, u: number, v: number): Vec2 => {
  const c = Math.cos(f.angle), s = Math.sin(f.angle);
  return [f.center[0] + u * c - v * s, f.center[1] + u * s + v * c];
};
const rectAt = (f: Frame, cu: number, cv: number, hu: number, hv: number, rot = 0): Vec2[] => {
  const c = Math.cos(rot), s = Math.sin(rot);
  return [[-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]].map(([a, b]) => toWorld(f, cu + a * c - b * s, cv + a * s + b * c));
};
const LEVEL = 3.7;

/** Local unit axis of the frame that points most towards the lawn (south, +z in world). */
function southAxis(f: Frame): [number, number] {
  const c = Math.cos(f.angle), s = Math.sin(f.angle);
  // world z of local (du, dv) = du * s + dv * c
  return ([[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]).reduce((best, d) =>
    d[0] * s + d[1] * c > best[0] * s + best[1] * c ? d : best);
}

/**
 * A1 / A2 / A4 / A5: square blocks whose four sides bow inwards, with a pavilion
 * at each corner and a small atrium in the middle. Seen from above the roofs read
 * as four curved terracotta bands around a grey skylight.
 */
function concaveBlock(b: RawBuilding): Part[] {
  const f = orientedRect(b.poly);
  const h = Math.min(f.hu, f.hv) * 0.94;
  const sag = h * 0.13;
  const corners: [number, number][] = [[-h, -h], [h, -h], [h, h], [-h, h]];
  const outline: Vec2[] = [];
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = corners[i], [bx, by] = corners[(i + 1) % 4];
    for (let k = 0; k < 14; k++) {
      const t = k / 14;
      const x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
      const bow = sag * Math.sin(Math.PI * t);
      // inward = towards the centre, perpendicular to this side
      const ix = (ax + bx) === 0 ? 0 : -Math.sign(ax + bx);
      const iy = (ay + by) === 0 ? 0 : -Math.sign(ay + by);
      outline.push(toWorld(f, x + ix * bow, y + iy * bow));
    }
  }
  // The hipped roof rises to a point over the atrium; a low lantern marks the skylight.
  const parts: Part[] = [
    { poly: outline, height: 6 * LEVEL, roof: 'hip' },
    { poly: rectAt(f, 0, 0, h * 0.14, h * 0.14, Math.PI / 4), height: 6 * LEVEL + 6.5, roof: 'low' },
  ];
  const t = h * 0.17;
  for (const [cx, cy] of corners) parts.push({ poly: rectAt(f, cx * 0.93, cy * 0.93, t, t), height: 7.5 * LEVEL, roof: 'steep' });
  // entrance canopy on the lawn side
  const [su, sv] = southAxis(f);
  parts.push({ poly: rectAt(f, su * (h + 3), sv * (h + 3), su ? 4 : h * 0.3, sv ? 4 : h * 0.3), height: 2 * LEVEL, roof: 'low' });
  return parts;
}

/**
 * A3 (library): a square two-tier block around a small light well, with a lower
 * colonnaded podium facing the lawn.
 */
function courtyardBlock(b: RawBuilding): Part[] {
  const f = orientedRect(b.poly);
  const [su, sv] = southAxis(f);
  const depthHalf = su ? f.hu : f.hv;
  const podium = depthHalf * 0.3; // podium depth along the south axis
  const shift = podium / 2;
  const mu = -su * shift, mv = -sv * shift; // main block shifted away from the lawn
  const hu = su ? f.hu - shift : f.hu, hv = sv ? f.hv - shift : f.hv;
  const well = Math.min(hu, hv) * 0.3;
  // A ring is four wings around the light well (the bevelled roof cannot keep a hole open).
  const ring = (ou: number, ov: number, height: number): Part[] => {
    const d = (o: number) => (o - well) / 2;
    return [
      { poly: rectAt(f, mu, mv - (well + d(ov)), ou, d(ov)), height, roof: 'hip' },
      { poly: rectAt(f, mu, mv + (well + d(ov)), ou, d(ov)), height, roof: 'hip' },
      { poly: rectAt(f, mu - (well + d(ou)), mv, d(ou), ov), height, roof: 'hip' },
      { poly: rectAt(f, mu + (well + d(ou)), mv, d(ou), ov), height, roof: 'hip' },
    ];
  };
  return [
    ...ring(hu, hv, 6 * LEVEL),
    ...ring(well + (hu - well) * 0.6, well + (hv - well) * 0.6, 9 * LEVEL),
    {
      poly: rectAt(f, su * (depthHalf - podium / 2), sv * (depthHalf - podium / 2), su ? podium / 2 : f.hu * 0.62, sv ? podium / 2 : f.hv * 0.62),
      height: 2.5 * LEVEL,
      roof: 'low',
    },
  ];
}

/** The four food-court blocks west of A1, linked by low corridors along the curve. */
const WEST_CHAIN = [1500957365, 1500957366, 1500957367, 1500957368];
function westChainBlock(b: RawBuilding): Part[] {
  const parts: Part[] = [{ poly: b.poly, height: 4 * LEVEL, roof: 'hip' }];
  const i = WEST_CHAIN.indexOf(b.osm);
  const next = campus.buildings.find((x) => x.osm === WEST_CHAIN[i + 1]);
  if (next) {
    const a = centroid(b.poly), c = centroid(next.poly);
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (len < 45) {
      const ang = Math.atan2(c[1] - a[1], c[0] - a[0]);
      const f = { center: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2] as Vec2, angle: ang, hu: len / 2, hv: 5 };
      parts.push({ poly: rectAt(f as Frame, 0, 0, len / 2, 5), height: 2.5 * LEVEL, roof: 'hip' });
    }
  }
  return parts;
}

const AUDITORIUM = 544542216;
function auditorium(b: RawBuilding): Part[] {
  const f = orientedRect(b.poly);
  return [
    { poly: b.poly, height: 12, roof: 'flat' },
    { poly: rectAt(f, 0, 0, f.hu * 0.5, f.hv * 0.45), height: 18, roof: 'flat' },
  ];
}

export type BuildingStyle = 'campus' | 'glass' | 'white' | 'context' | 'tank';
export interface BuildingModel {
  index: number;
  parts: Part[];
  style: BuildingStyle;
  special?: 'egg' | 'tower';
}

export function modelFor(b: RawBuilding, index: number): BuildingModel {
  const n = b.name ?? '';
  if (n === 'A3') return { index, parts: courtyardBlock(b), style: 'campus' };
  if (n === 'A1' || n === 'A2' || n === 'A4' || n === 'A5') return { index, parts: concaveBlock(b), style: 'campus' };
  if (n === 'Musical Island') return { index, parts: [], style: 'white', special: 'egg' };
  if (b.osm === AUDITORIUM) return { index, parts: auditorium(b), style: 'white' };
  if (WEST_CHAIN.includes(b.osm)) return { index, parts: westChainBlock(b), style: 'campus' };
  if (b.campus && !n && b.poly.length > 40) return { index, parts: [], style: 'campus', special: 'tower' };

  const levels = b.levels;
  if (!b.campus) {
    const h = (levels ?? (b.kind === 'apartments' ? 12 : b.kind === 'terrace' ? 2 : b.kind === 'commercial' ? 4 : 3)) * 3.3;
    return { index, parts: [{ poly: b.poly, height: h, roof: 'flat' }], style: 'context' };
  }
  if (n === 'B1') return { index, parts: [{ poly: b.poly, height: 16, roof: 'low' }], style: 'white' };
  if (b.kind === 'stadium') return { index, parts: [{ poly: b.poly, height: 9, roof: 'low' }], style: 'white' };
  if (b.kind === 'yes' && !n) return { index, parts: [{ poly: b.poly, height: 5, roof: 'flat' }], style: 'tank' };
  if (n === 'Guard House') return { index, parts: [{ poly: b.poly, height: 4, roof: 'hip' }], style: 'campus' };

  const defaultLevels = b.kind === 'dormitory' ? (n.startsWith('LY') ? 10 : 7) : b.amenity ? 3 : 5;
  const h = (levels ?? defaultLevels) * LEVEL;
  return { index, parts: [{ poly: b.poly, height: h, roof: 'hip' }], style: 'campus' };
}

// ---------- roads ----------
export function ribbonGeometry(lines: { pts: Vec2[]; width: number }[], y: number, followHill = true) {
  const pos: number[] = [];
  const idx: number[] = [];
  for (const { pts, width } of lines) {
    if (pts.length < 2) continue;
    const base = pos.length / 3;
    const w = width / 2;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(pts.length - 1, i + 1)];
      let dx = b[0] - a[0], dz = b[1] - a[1];
      const L = Math.hypot(dx, dz) || 1;
      dx /= L; dz /= L;
      // miter (clamped) using neighbouring segments
      let nx = -dz, nz = dx;
      let scale = 1;
      if (i > 0 && i < pts.length - 1) {
        const d1x = p[0] - a[0], d1z = p[1] - a[1];
        const l1 = Math.hypot(d1x, d1z) || 1;
        const n1x = -d1z / l1, n1z = d1x / l1;
        const dot = nx * n1x + nz * n1z;
        scale = Math.min(2.5, 1 / Math.max(0.4, dot));
        nx = (nx + n1x) / 2; nz = (nz + n1z) / 2;
        const nl = Math.hypot(nx, nz) || 1;
        nx /= nl; nz /= nl;
      }
      const hy = followHill ? hillHeight(p[0], p[1]) : 0;
      pos.push(p[0] + nx * w * scale, y + hy, p[1] + nz * w * scale);
      pos.push(p[0] - nx * w * scale, y + hy, p[1] - nz * w * scale);
      if (i < pts.length - 1) {
        const k = base + i * 2;
        // Which side is "left" depends on the line's direction; choose the winding that
        // faces up so no ribbon gets back-face culled.
        const ex = pts[i + 1][0] - p[0], ez = pts[i + 1][1] - p[1];
        const up = nx * ez - nz * ex > 0;
        if (up) idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        else idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // make sure normals point up regardless of winding
  const n = g.getAttribute('normal') as THREE.BufferAttribute;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}

/** Stadium (running track) outline. */
export function stadiumPath(cx: number, cz: number, length: number, width: number, rot: number, inset = 0, seg = 24): Vec2[] {
  const r = width / 2 - inset;
  const straight = length - width;
  const pts: Vec2[] = [];
  const c = Math.cos(rot), s = Math.sin(rot);
  const push = (u: number, v: number) => pts.push([cx + u * c - v * s, cz + u * s + v * c]);
  for (let i = 0; i <= seg; i++) { const a = Math.PI + (i / seg) * Math.PI; push(r * Math.cos(a), -straight / 2 + r * Math.sin(a)); }
  for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI; push(r * Math.cos(a), straight / 2 + r * Math.sin(a)); }
  return pts.reverse();
}
