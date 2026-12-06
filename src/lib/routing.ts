import { campus, dist, pointInPoly, type Vec2 } from '../data/campus';
import { PLACES, type Place } from '../data/places';

export interface RouteOptions {
  avoidZones: Vec2[][];
  stepFree: boolean;
  sheltered: boolean;
  speed: number; // m/s
}

export interface Endpoint {
  label: string;
  pos: Vec2;
  placeId?: string;
}

export interface RouteStep {
  text: string;
  distance: number; // metres travelled before this instruction
  at: Vec2;
  kind: 'start' | 'left' | 'right' | 'slight-left' | 'slight-right' | 'straight' | 'arrive';
}

export interface RouteResult {
  from: Endpoint;
  to: Endpoint;
  points: Vec2[];
  distance: number;
  duration: number;
  shelteredShare: number;
  avoidedZones: number;
  usesSteps: boolean;
  steps: RouteStep[];
}

interface Edge { a: number; b: number; kind: string; len: number; sheltered: boolean }

const NODES = campus.graph.nodes;
const EDGES: Edge[] = campus.graph.edges.map(([a, b, kind]) => ({ a, b, kind, len: dist(NODES[a], NODES[b]), sheltered: false }));
const ADJ: number[][] = NODES.map(() => []);
EDGES.forEach((e, i) => { ADJ[e.a].push(i); ADJ[e.b].push(i); });

// "Sheltered" estimate: walkway runs within ~9 m of an on-campus building (covered
// corridors and overhangs hug the buildings). Good enough to prefer them when it rains.
function segPointDist(p: Vec2, a: Vec2, b: Vec2) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dz));
}
{
  const outlines = campus.buildings.filter((b) => b.campus && b.poly.length < 40).map((b) => b.poly);
  for (const e of EDGES) {
    const m: Vec2 = [(NODES[e.a][0] + NODES[e.b][0]) / 2, (NODES[e.a][1] + NODES[e.b][1]) / 2];
    e.sheltered = outlines.some((poly) =>
      poly.some((p, i) => segPointDist(m, p, poly[(i + 1) % poly.length]) < 9),
    );
  }
}

function segIntersects(p1: Vec2, p2: Vec2, p3: Vec2, p4: Vec2) {
  const d = (a: Vec2, b: Vec2, c: Vec2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const d1 = d(p3, p4, p1), d2 = d(p3, p4, p2), d3 = d(p1, p2, p3), d4 = d(p1, p2, p4);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}
export function edgeBlocked(a: Vec2, b: Vec2, zone: Vec2[]) {
  if (pointInPoly(a, zone) || pointInPoly(b, zone)) return true;
  for (let i = 0; i < zone.length; i++) if (segIntersects(a, b, zone[i], zone[(i + 1) % zone.length])) return true;
  return false;
}

/** Snap a point to the nearest spot on the network. */
function snap(p: Vec2) {
  let best = { edge: 0, t: 0, d: Infinity, point: p as Vec2 };
  EDGES.forEach((e, i) => {
    const A = NODES[e.a], B = NODES[e.b];
    const dx = B[0] - A[0], dz = B[1] - A[1];
    const l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((p[0] - A[0]) * dx + (p[1] - A[1]) * dz) / l2));
    const q: Vec2 = [A[0] + t * dx, A[1] + t * dz];
    const d = dist(p, q);
    if (d < best.d) best = { edge: i, t, d, point: q };
  });
  return best;
}

class Heap {
  private a: [number, number][] = [];
  get size() { return this.a.length; }
  push(item: [number, number]) {
    const a = this.a; a.push(item);
    let i = a.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; }
  }
  pop() {
    const a = this.a; const top = a[0]; const last = a.pop()!;
    if (a.length) {
      a[0] = last; let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < a.length && a[l][0] < a[m][0]) m = l;
        if (r < a.length && a[r][0] < a[m][0]) m = r;
        if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m;
      }
    }
    return top;
  }
}

const KIND_COST: Record<string, number> = {
  footway: 1, path: 1.05, pedestrian: 1, steps: 1.15, service: 1.06, residential: 1.08, unclassified: 1.1,
  track: 1.2, tertiary: 1.18, tertiary_link: 1.2, link: 1.35,
};

export function findRoute(from: Endpoint, to: Endpoint, opts: RouteOptions): RouteResult | null {
  const s = snap(from.pos);
  const t = snap(to.pos);
  const blocked = new Set<number>();
  const zonesHit = new Set<number>();
  EDGES.forEach((e, i) => {
    opts.avoidZones.forEach((z, zi) => {
      if (edgeBlocked(NODES[e.a], NODES[e.b], z)) { blocked.add(i); zonesHit.add(zi); }
    });
  });

  const cost = (i: number) => {
    const e = EDGES[i];
    if (blocked.has(i)) return Infinity;
    if (opts.stepFree && e.kind === 'steps') return Infinity;
    let c = e.len * (KIND_COST[e.kind] ?? 1.1);
    if (opts.sheltered && !e.sheltered) c *= 1.9;
    return c;
  };

  // virtual nodes: S = N, T = N + 1
  const N = NODES.length;
  const S = N, T = N + 1;
  const pos = (i: number): Vec2 => (i === S ? s.point : i === T ? t.point : NODES[i]);
  const extra = new Map<number, { to: number; w: number }[]>();
  const link = (v: number, snapRes: ReturnType<typeof snap>) => {
    const e = EDGES[snapRes.edge];
    if (blocked.has(snapRes.edge)) {
      // snapped onto a closed path: still allow leaving it, but at a premium
    }
    const k = KIND_COST[e.kind] ?? 1.1;
    const list = [
      { to: e.a, w: dist(snapRes.point, NODES[e.a]) * k },
      { to: e.b, w: dist(snapRes.point, NODES[e.b]) * k },
    ];
    extra.set(v, list);
    for (const l of list) {
      const arr = extra.get(l.to) ?? [];
      arr.push({ to: v, w: l.w });
      extra.set(l.to, arr);
    }
  };
  link(S, s);
  link(T, t);
  if (s.edge === t.edge) {
    const direct = dist(s.point, t.point);
    extra.get(S)!.push({ to: T, w: direct });
  }

  const g = new Map<number, number>([[S, 0]]);
  const prev = new Map<number, number>();
  const heap = new Heap();
  heap.push([dist(s.point, t.point), S]);
  const closed = new Set<number>();
  while (heap.size) {
    const [, u] = heap.pop();
    if (u === T) break;
    if (closed.has(u)) continue;
    closed.add(u);
    const gu = g.get(u)!;
    const relax = (v: number, w: number) => {
      if (!isFinite(w)) return;
      const nv = gu + w;
      if (nv < (g.get(v) ?? Infinity)) {
        g.set(v, nv);
        prev.set(v, u);
        heap.push([nv + dist(pos(v), t.point), v]);
      }
    };
    if (u < N) for (const ei of ADJ[u]) { const e = EDGES[ei]; relax(e.a === u ? e.b : e.a, cost(ei)); }
    for (const x of extra.get(u) ?? []) relax(x.to, x.w);
  }
  if (!g.has(T)) return null;

  const chain: number[] = [];
  for (let v: number | undefined = T; v !== undefined; v = prev.get(v)) chain.push(v);
  chain.reverse();
  const pts: Vec2[] = [from.pos];
  for (const v of chain) pts.push(pos(v));
  pts.push(to.pos);
  const points = dedupe(pts);

  let distance = 0, shelteredLen = 0, usesSteps = false;
  for (let i = 0; i < chain.length - 1; i++) {
    const a = chain[i], b = chain[i + 1];
    const L = dist(pos(a), pos(b));
    distance += L;
    if (a < N && b < N) {
      const ei = ADJ[a].find((k) => (EDGES[k].a === b || EDGES[k].b === b));
      if (ei !== undefined) {
        if (EDGES[ei].sheltered) shelteredLen += L;
        if (EDGES[ei].kind === 'steps') usesSteps = true;
      }
    }
  }
  distance += dist(from.pos, s.point) + dist(to.pos, t.point);

  return {
    from, to, points, distance,
    duration: distance / opts.speed + 20, // +20 s for crossings / doors
    shelteredShare: distance ? shelteredLen / distance : 0,
    avoidedZones: zonesHit.size,
    usesSteps,
    steps: buildSteps(points, from, to),
  };
}

function dedupe(pts: Vec2[]) {
  const out: Vec2[] = [];
  for (const p of pts) if (!out.length || dist(out[out.length - 1], p) > 0.5) out.push(p);
  return out;
}

function simplify(pts: Vec2[], tol: number): Vec2[] {
  if (pts.length < 3) return pts;
  let maxD = 0, idx = 0;
  const a = pts[0], b = pts[pts.length - 1];
  for (let i = 1; i < pts.length - 1; i++) {
    const d = segPointDist(pts[i], a, b);
    if (d > maxD) { maxD = d; idx = i; }
  }
  if (maxD <= tol) return [a, b];
  return [...simplify(pts.slice(0, idx + 1), tol).slice(0, -1), ...simplify(pts.slice(idx), tol)];
}

const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const bearing = (a: Vec2, b: Vec2) => ((Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI + 360) % 360;

const LANDMARKS = PLACES.filter((p) => p.listed && p.category !== 'offcampus');
function landmarkNear(p: Vec2, maxD = 70): Place | undefined {
  let best: Place | undefined, bd = maxD;
  for (const pl of LANDMARKS) {
    const d = Math.min(dist(pl.pos, p), dist(pl.door, p));
    if (d < bd) { bd = d; best = pl; }
  }
  return best;
}
const shortName = (p: Place) => p.code ?? p.name;

function buildSteps(points: Vec2[], from: Endpoint, to: Endpoint): RouteStep[] {
  const simp = simplify(points, 4);
  const steps: RouteStep[] = [];
  if (simp.length < 2) return [{ text: `Arrive at ${to.label}`, distance: 0, at: to.pos, kind: 'arrive' }];
  steps.push({ text: `Head ${COMPASS[Math.round(bearing(simp[0], simp[1]) / 45) % 8]} from ${from.label}`, distance: 0, at: simp[0], kind: 'start' });
  let acc = dist(simp[0], simp[1]);
  for (let i = 1; i < simp.length - 1; i++) {
    const b1 = bearing(simp[i - 1], simp[i]);
    const b2 = bearing(simp[i], simp[i + 1]);
    let turn = b2 - b1;
    if (turn > 180) turn -= 360;
    if (turn < -180) turn += 360;
    const next = dist(simp[i], simp[i + 1]);
    if (Math.abs(turn) >= 35 && (acc > 12 || steps.length === 1)) {
      const lm = landmarkNear(simp[i]);
      const dir = turn > 0 ? 'right' : 'left';
      const slight = Math.abs(turn) < 55;
      const kind = (slight ? `slight-${dir}` : dir) as RouteStep['kind'];
      steps.push({
        text: `${slight ? 'Bear' : 'Turn'} ${slight ? 'slightly ' : ''}${dir}${lm ? ` near ${shortName(lm)}` : ''}`,
        distance: acc, at: simp[i], kind,
      });
      acc = 0;
    }
    acc += next;
  }
  steps.push({ text: `Arrive at ${to.label}`, distance: acc, at: simp[simp.length - 1], kind: 'arrive' });
  return steps;
}

/** Straight-line + network estimate used for quick "x min walk" badges. */
export function quickWalk(from: Vec2, to: Vec2, speed = 1.3) {
  const d = dist(from, to) * 1.3;
  return { distance: d, duration: d / speed };
}

export const GRAPH_STATS = { nodes: NODES.length, edges: EDGES.length };
export function graphEdgesForDebug() { return EDGES.map((e) => [NODES[e.a], NODES[e.b], e.sheltered] as const); }
