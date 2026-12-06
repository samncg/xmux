// Converts the OpenStreetMap extract in data/osm/campus.osm into a compact,
// metre-based campus model the app renders in 3D and routes over.
//
//   npm run campus:build
//
// Map data © OpenStreetMap contributors, available under the ODbL.
// To refresh: download https://api.openstreetmap.org/api/0.6/map?bbox=101.695,2.822,101.718,2.842
// into data/osm/campus.osm and re-run this script.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const xml = readFileSync(join(root, 'data/osm/campus.osm'), 'utf8');

// Local tangent-plane projection, origin roughly at Furong Lake / A3.
const ORIGIN = { lat: 2.8322, lon: 101.704 };
const M_LAT = 110574;
const M_LON = 111320 * Math.cos((ORIGIN.lat * Math.PI) / 180);
const project = (lat, lon) => [
  +((lon - ORIGIN.lon) * M_LON).toFixed(1),
  +(-(lat - ORIGIN.lat) * M_LAT).toFixed(1), // three.js: +z is south
];

// Area we keep: campus plus a ring of context (roads, neighbours, forest hill).
const AOI = { minLat: 2.8262, maxLat: 2.8382, minLon: 101.6948, maxLon: 101.7112 };
const inAOI = ([lat, lon]) =>
  lat > AOI.minLat && lat < AOI.maxLat && lon > AOI.minLon && lon < AOI.maxLon;

// ---------- tiny OSM XML reader (cgimap output is regular) ----------
const decode = (s) =>
  s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const tagsOf = (body) => {
  const t = {};
  for (const m of body.matchAll(/<tag k="([^"]*)" v="([^"]*)"\/>/g)) t[decode(m[1])] = decode(m[2]);
  return t;
};

const nodes = new Map();
const nodeTags = new Map();
for (const m of xml.matchAll(/<node id="(\d+)"[^>]*?lat="([-\d.]+)" lon="([-\d.]+)"[^>]*?(\/>|>([\s\S]*?)<\/node>)/g)) {
  nodes.set(m[1], [+m[2], +m[3]]);
  if (m[5]) nodeTags.set(m[1], tagsOf(m[5]));
}
const ways = [];
for (const m of xml.matchAll(/<way id="(\d+)"[^>]*>([\s\S]*?)<\/way>/g)) {
  const refs = [...m[2].matchAll(/<nd ref="(\d+)"\/>/g)].map((r) => r[1]);
  ways.push({ id: m[1], refs, tags: tagsOf(m[2]) });
}

// ---------- geometry helpers ----------
const ringOf = (refs) => {
  const pts = refs.filter((r) => nodes.has(r)).map((r) => nodes.get(r));
  if (pts.length > 2 && pts[0][0] === pts.at(-1)[0] && pts[0][1] === pts.at(-1)[1]) pts.pop();
  return pts;
};
const centroidLL = (pts) => [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
const signedArea = (poly) => {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, z1] = poly[i];
    const [x2, z2] = poly[(i + 1) % poly.length];
    a += x1 * z2 - x2 * z1;
  }
  return a / 2;
};
// Store rings counter-clockwise in (x, -z) i.e. as seen on a north-up map.
const normalise = (poly) => (signedArea(poly.map(([x, z]) => [x, -z])) < 0 ? poly.slice().reverse() : poly);
const pointInPoly = ([x, z], poly) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i];
    const [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// ---------- campus boundary ----------
const uniWay = ways.find((w) => w.tags['name:en'] === 'Xiamen University Malaysia' && w.tags.amenity === 'university');
const boundary = normalise(ringOf(uniWay.refs).map(([la, lo]) => project(la, lo)));

// ---------- areas ----------
const buildings = [];
const water = [];
const green = [];
const pitches = [];
const parking = [];
const roads = [];
const treeRows = [];
const walkWays = [];

const WALKABLE = new Set([
  'footway', 'path', 'pedestrian', 'steps', 'service', 'residential', 'unclassified',
  'living_street', 'track', 'tertiary', 'tertiary_link', 'secondary', 'cycleway',
]);

for (const w of ways) {
  const t = w.tags;
  const ll = ringOf(w.refs);
  if (ll.length < 2) continue;
  const c = centroidLL(ll);
  if (!inAOI(c)) continue;
  const pts = ll.map(([la, lo]) => project(la, lo));
  if (w.id === uniWay.id) continue;

  if (t.building) {
    if (pts.length < 3) continue;
    const poly = normalise(pts);
    const cx = project(c[0], c[1]);
    buildings.push({
      osm: +w.id,
      name: t.name ?? null,
      nameZh: t['name:zh'] ?? null,
      kind: t.building,
      amenity: t.amenity ?? null,
      levels: t['building:levels'] ? +t['building:levels'] : null,
      campus: pointInPoly(cx, boundary),
      poly,
    });
  } else if (t.natural === 'water') {
    water.push({ name: t.name ?? null, poly: normalise(pts) });
  } else if (t.leisure === 'pitch') {
    pitches.push({ sport: t.sport ?? 'field', poly: normalise(pts) });
  } else if (t.amenity === 'parking') {
    parking.push(normalise(pts));
  } else if (t.landuse === 'grass' || t.leisure === 'park' || t.landuse === 'orchard' || t.natural === 'wood' || t.landuse === 'forest' || t.natural === 'scrub') {
    const kind = t.landuse === 'orchard' || t.natural === 'wood' || t.landuse === 'forest' ? 'forest' : t.leisure === 'park' ? 'park' : 'grass';
    green.push({ kind, name: t.name ?? null, poly: normalise(pts) });
  } else if (t.natural === 'tree_row') {
    treeRows.push(pts);
  }

  if (t.highway) {
    roads.push({ kind: t.highway, name: t.name ?? null, private: t.access === 'private', bridge: t.bridge === 'yes', pts });
    if (WALKABLE.has(t.highway)) walkWays.push({ kind: t.highway, refs: w.refs.filter((r) => nodes.has(r)) });
  }
}

// ---------- walking graph ----------
const nodeIndex = new Map();
const gNodes = [];
const gEdges = [];
const idx = (ref) => {
  if (!nodeIndex.has(ref)) {
    const [la, lo] = nodes.get(ref);
    nodeIndex.set(ref, gNodes.length);
    gNodes.push(project(la, lo));
  }
  return nodeIndex.get(ref);
};
const edgeSet = new Set();
const addEdge = (a, b, kind) => {
  if (a === b) return;
  const k = a < b ? `${a}-${b}` : `${b}-${a}`;
  if (edgeSet.has(k)) return;
  edgeSet.add(k);
  gEdges.push([a, b, kind]);
};
for (const w of walkWays) {
  for (let i = 0; i < w.refs.length - 1; i++) {
    const p = nodes.get(w.refs[i]);
    const q = nodes.get(w.refs[i + 1]);
    if (!inAOI(p) && !inAOI(q)) continue;
    addEdge(idx(w.refs[i]), idx(w.refs[i + 1]), w.kind);
  }
}

// Stitch disconnected fragments (OSM footways often stop a few metres short).
const components = () => {
  const adj = gNodes.map(() => []);
  for (const [a, b] of gEdges) { adj[a].push(b); adj[b].push(a); }
  const comp = new Array(gNodes.length).fill(-1);
  let n = 0;
  for (let s = 0; s < gNodes.length; s++) {
    if (comp[s] !== -1) continue;
    const stack = [s];
    comp[s] = n;
    while (stack.length) {
      const u = stack.pop();
      for (const v of adj[u]) if (comp[v] === -1) { comp[v] = n; stack.push(v); }
    }
    n++;
  }
  return { comp, n };
};
for (let pass = 0; pass < 40; pass++) {
  const { comp, n } = components();
  if (n <= 1) break;
  const sizes = new Array(n).fill(0);
  comp.forEach((c) => sizes[c]++);
  const main = sizes.indexOf(Math.max(...sizes));
  let joined = 0;
  for (let c = 0; c < n; c++) {
    if (c === main) continue;
    let best = null;
    for (let i = 0; i < gNodes.length; i++) {
      if (comp[i] !== c) continue;
      for (let j = 0; j < gNodes.length; j++) {
        if (comp[j] === c) continue;
        const d = dist(gNodes[i], gNodes[j]);
        if (!best || d < best.d) best = { i, j, d };
      }
    }
    if (best && best.d < 45) { addEdge(best.i, best.j, 'link'); joined++; }
  }
  if (!joined) break;
}
// Drop fragments that still are not connected to the main network.
{
  const { comp, n } = components();
  const sizes = new Array(n).fill(0);
  comp.forEach((c) => sizes[c]++);
  const main = sizes.indexOf(Math.max(...sizes));
  const remap = new Map();
  const keptNodes = [];
  gNodes.forEach((p, i) => { if (comp[i] === main) { remap.set(i, keptNodes.length); keptNodes.push(p); } });
  const keptEdges = gEdges.filter(([a, b]) => remap.has(a) && remap.has(b)).map(([a, b, k]) => [remap.get(a), remap.get(b), k]);
  gNodes.length = 0; gNodes.push(...keptNodes);
  gEdges.length = 0; gEdges.push(...keptEdges);
}

// Door of each building: nearest point of its outline to the walking network.
const closestOnSeg = (p, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const l2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2));
  return [a[0] + t * dx, a[1] + t * dz];
};
for (const b of buildings) {
  let best = null;
  for (let i = 0; i < gNodes.length; i++) {
    for (let k = 0; k < b.poly.length; k++) {
      const q = closestOnSeg(gNodes[i], b.poly[k], b.poly[(k + 1) % b.poly.length]);
      const d = dist(q, gNodes[i]);
      if (!best || d < best.d) best = { d, node: i, door: q };
    }
  }
  b.node = best.node;
  b.door = best.door.map((v) => +v.toFixed(1));
}

// ---------- points of interest ----------
const pois = [];
for (const [id, t] of nodeTags) {
  const ll = nodes.get(id);
  if (!inAOI(ll)) continue;
  if (!(t.name || t.amenity || t.historic || t.barrier === 'gate')) continue;
  if (t.highway === 'bus_stop' || t.public_transport) {
    pois.push({ kind: 'bus_stop', name: t.name ?? 'Bus stop', pos: project(...ll) });
    continue;
  }
  const kind = t.historic ? 'memorial' : t.amenity ?? t.shop ?? t.barrier ?? t.leisure ?? 'place';
  const poi = { kind, name: t.name ?? null, nameZh: t['name:zh'] ?? null, pos: project(...ll) };
  if (t.cuisine) poi.cuisine = t.cuisine;
  if (t.opening_hours) poi.hours = t.opening_hours;
  if (t['diet:halal']) poi.halal = t['diet:halal'];
  if (t['diet:vegetarian']) poi.vegetarian = t['diet:vegetarian'];
  pois.push(poi);
}

// Trees along mapped tree rows (one every ~7 m).
const trees = [];
for (const row of treeRows) {
  for (let i = 0; i < row.length - 1; i++) {
    const L = dist(row[i], row[i + 1]);
    const n = Math.max(1, Math.round(L / 7));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      trees.push([+(row[i][0] + (row[i + 1][0] - row[i][0]) * t).toFixed(1), +(row[i][1] + (row[i + 1][1] - row[i][1]) * t).toFixed(1)]);
    }
  }
  trees.push(row.at(-1));
}

const out = {
  attribution: 'Map data © OpenStreetMap contributors (ODbL)',
  origin: ORIGIN,
  metresPerDegree: { lat: M_LAT, lon: +M_LON.toFixed(2) },
  boundary,
  buildings,
  water,
  green,
  pitches,
  parking,
  roads,
  trees,
  pois,
  graph: { nodes: gNodes, edges: gEdges },
};
writeFileSync(join(root, 'src/data/campus.json'), JSON.stringify(out));
console.log(
  `campus.json: ${buildings.length} buildings (${buildings.filter((b) => b.campus).length} on campus), ` +
    `${roads.length} roads, ${trees.length} trees, ${pois.length} POIs, graph ${gNodes.length} nodes / ${gEdges.length} edges`,
);
