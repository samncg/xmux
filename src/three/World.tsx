import { useMemo, useRef, useLayoutEffect, memo } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { campus, TRACK, HILL, hillHeight, pointInPoly, centroid, type Vec2 } from '../data/campus';
import { PLACE_BY_BUILDING } from '../data/places';
import { flatGeometry, ribbonGeometry, buildParts, modelFor, stadiumPath, type BuildingModel } from './geometry';
import { windowTexture, windowLightsTexture, fieldTexture } from './textures';
import { Egg, Amphitheatre, XmumLetters, Pool, Bridges, inAmphitheatre } from './Landmarks';

export function palette(night: boolean) {
  return night
    ? {
        outside: '#202a28', campus: '#2a3d31', lawn: '#324b36', park: '#2d4432', forest: '#1d2f21', parking: '#363b3d',
        asphalt: '#454a4d', paving: '#6a6458', water: '#23505e', track: '#6a3426', field: '#2c5232',
        wall: '#8c8378', roof: '#6e3326', contextWall: '#3a3d3d', contextRoof: '#2c2f30', white: '#9ea3a3',
        tree: ['#25442a', '#2b4f2f', '#213b25', '#335533'], trunk: '#3a2f25',
        sky: ['#0b1822', '#24394a'], fog: '#18292f', soil: '#3b3428', pool: '#2d6a78', hedge: '#1f3a22',
        pitch: { tennis: '#33493f', volleyball: '#45433d', soccer: '#2e4b30', basketball: '#45433d' } as Record<string, string>,
      }
    : {
        outside: '#cfd2b7', campus: '#a8c287', lawn: '#b6d293', park: '#a3c485', forest: '#5c7d47', parking: '#c8c5bc',
        asphalt: '#8f8c88', paving: '#efe4cf', water: '#5b9aa6', track: '#b8573d', field: '#6aa457',
        wall: '#efe5d3', roof: '#b5523a', contextWall: '#dad5cc', contextRoof: '#c3beb5', white: '#f4f2ec',
        tree: ['#4f7a3b', '#5c8a43', '#466e35', '#6b9550'], trunk: '#7a5a3c',
        sky: ['#9fc8e0', '#f3ede3'], fog: '#e8e6dc', soil: '#b89c74', pool: '#8fcad6', hedge: '#3d6431',
        pitch: { tennis: '#6f8c80', volleyball: '#a39d90', soccer: '#6a9a5c', basketball: '#a09a8d' } as Record<string, string>,
      };
}
export type Palette = ReturnType<typeof palette>;

// ------------------------------------------------------------ ground
export const Ground = memo(function Ground({ p }: { p: Palette }) {
  const geos = useMemo(() => {
    const byKind = (k: string) => campus.green.filter((g) => g.kind === k).map((g) => g.poly);
    const lakeArea = campus.water.reduce((a, b) => (b.poly.length > a.poly.length ? b : a));
    return {
      campus: flatGeometry([campus.boundary], 0.02),
      grass: flatGeometry(byKind('grass'), 0.06),
      park: flatGeometry(byKind('park'), 0.04),
      forest: flatGeometry(byKind('forest'), 0.05),
      parking: flatGeometry(campus.parking, 0.09),
      water: flatGeometry(campus.water.map((w) => w.poly), 0.16),
      shore: flatGeometry([lakeArea.poly.map(([x, z]) => {
        const c = centroid(lakeArea.poly);
        const d = Math.hypot(x - c[0], z - c[1]) || 1;
        return [x + ((x - c[0]) / d) * 2.5, z + ((z - c[1]) / d) * 2.5] as Vec2;
      })], 0.12),
      pitches: campus.pitches.map((pt) => ({ sport: pt.sport, geo: flatGeometry([pt.poly], 0.12) })),
    };
  }, []);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.05} receiveShadow>
        <planeGeometry args={[9000, 9000]} />
        <meshStandardMaterial color={p.outside} roughness={1} />
      </mesh>
      <mesh geometry={geos.campus} receiveShadow><meshStandardMaterial color={p.campus} roughness={1} /></mesh>
      <mesh geometry={geos.park} receiveShadow><meshStandardMaterial color={p.park} roughness={1} /></mesh>
      <mesh geometry={geos.grass} receiveShadow><meshStandardMaterial color={p.lawn} roughness={1} /></mesh>
      <mesh geometry={geos.forest} receiveShadow><meshStandardMaterial color={p.forest} roughness={1} /></mesh>
      <mesh geometry={geos.parking} receiveShadow><meshStandardMaterial color={p.parking} roughness={0.95} /></mesh>
      <mesh geometry={geos.shore}><meshStandardMaterial color={p.paving} roughness={1} /></mesh>
      <Water geo={geos.water} color={p.water} />
      {geos.pitches.map((x, i) => (
        <mesh key={i} geometry={x.geo} receiveShadow>
          <meshStandardMaterial color={p.pitch[x.sport] ?? p.field} roughness={0.9} />
        </mesh>
      ))}
      <Track p={p} />
      <Hill p={p} />
      <Amphitheatre p={p} />
      <XmumLetters p={p} />
      <Pool p={p} />
      <Bridges p={p} />
    </group>
  );
});

function Water({ geo, color }: { geo: THREE.BufferGeometry; color: string }) {
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => {
    if (mat.current) mat.current.roughness = 0.12 + Math.sin(clock.elapsedTime * 0.6) * 0.04;
  });
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial ref={mat} color={color} roughness={0.12} metalness={0.25} envMapIntensity={1.2} />
    </mesh>
  );
}

function Track({ p }: { p: Palette }) {
  const geos = useMemo(() => {
    const [cx, cz] = TRACK.center;
    const outer = stadiumPath(cx, cz, TRACK.length, TRACK.width, TRACK.rotation, 0);
    const inner = stadiumPath(cx, cz, TRACK.length, TRACK.width, TRACK.rotation, 10);
    const lanes = [2.5, 5, 7.5].map((k) => stadiumPath(cx, cz, TRACK.length, TRACK.width, TRACK.rotation, k));
    return {
      ring: flatGeometry([outer], 0.1, [[inner]]),
      field: flatGeometry([inner], 0.11),
      lanes: ribbonGeometry(lanes.map((l) => ({ pts: [...l, l[0]], width: 0.25 })), 0.13, false),
    };
  }, []);
  const field = useMemo(() => fieldTexture(), []);
  return (
    <group>
      <mesh geometry={geos.ring} receiveShadow><meshStandardMaterial color={p.track} roughness={0.95} /></mesh>
      <mesh geometry={geos.field} receiveShadow><meshStandardMaterial map={field} color={p.field === '#6aa457' ? '#ffffff' : '#557755'} roughness={1} /></mesh>
      <mesh geometry={geos.lanes}><meshBasicMaterial color="#f6efe6" transparent opacity={0.7} /></mesh>
    </group>
  );
}

function Hill({ p }: { p: Palette }) {
  const geo = useMemo(() => {
    const g = new THREE.CircleGeometry(HILL.radius, 64, 0, Math.PI * 2);
    // add rings so the surface can bend
    const ring = new THREE.RingGeometry(0.01, HILL.radius, 64, 14);
    ring.rotateX(-Math.PI / 2);
    const pos = ring.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + HILL.center[0];
      const z = pos.getZ(i) + HILL.center[1];
      pos.setXYZ(i, x, hillHeight(x, z) + 0.07, z);
    }
    ring.computeVertexNormals();
    g.dispose();
    return ring;
  }, []);
  return (
    <mesh geometry={geo} receiveShadow castShadow>
      <meshStandardMaterial color={p.forest} roughness={1} />
    </mesh>
  );
}

// ------------------------------------------------------------ roads
const ROAD_WIDTH: Record<string, number> = {
  trunk: 14, trunk_link: 8, primary: 12, secondary: 11, tertiary: 9, tertiary_link: 6, residential: 6.5, unclassified: 6,
  service: 4.5, living_street: 5, track: 2.6, footway: 2.6, path: 1.6, steps: 2.6, pedestrian: 4, cycleway: 2,
};
export const Roads = memo(function Roads({ p }: { p: Palette }) {
  const { asphalt, paving } = useMemo(() => {
    const a: { pts: Vec2[]; width: number }[] = [];
    const f: { pts: Vec2[]; width: number }[] = [];
    for (const r of campus.roads) {
      if (r.kind === 'motorway' || r.kind === 'motorway_link' || r.kind === 'proposed' || r.kind === 'construction') continue;
      const w = ROAD_WIDTH[r.kind] ?? 4;
      const isFoot = ['footway', 'path', 'steps', 'pedestrian', 'track', 'cycleway'].includes(r.kind);
      (isFoot ? f : a).push({ pts: r.pts, width: w });
    }
    return { asphalt: ribbonGeometry(a, 0.2), paving: ribbonGeometry(f, 0.24) };
  }, []);
  return (
    <group>
      <mesh geometry={asphalt} receiveShadow><meshStandardMaterial color={p.asphalt} roughness={0.95} polygonOffset polygonOffsetFactor={-1} /></mesh>
      <mesh geometry={paving} receiveShadow><meshStandardMaterial color={p.paving} roughness={0.95} polygonOffset polygonOffsetFactor={-2} /></mesh>
    </group>
  );
});

// ------------------------------------------------------------ trees
function mulberry(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function nearRoad(p: Vec2, d: number) {
  for (const r of campus.roads) {
    for (let i = 0; i < r.pts.length - 1; i++) {
      const a = r.pts[i], b = r.pts[i + 1];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l2));
      if (Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz) < d) return true;
    }
  }
  return false;
}
const blocked = (p: Vec2) =>
  campus.buildings.some((b) => pointInPoly(p, b.poly)) ||
  campus.water.some((w) => pointInPoly(p, w.poly)) ||
  campus.pitches.some((x) => pointInPoly(p, x.poly)) ||
  inTrack(p) ||
  inAmphitheatre(p);

function inTrack([x, z]: Vec2) {
  const dx = x - TRACK.center[0], dz = z - TRACK.center[1];
  const c = Math.cos(TRACK.rotation), s = Math.sin(TRACK.rotation);
  const u = dx * c + dz * s, v = -dx * s + dz * c;
  return Math.hypot(u / (TRACK.width / 2 + 6), v / (TRACK.length / 2 + 6)) < 1;
}

function treePositions(low: boolean) {
  const rnd = mulberry(7);
  const out: { p: Vec2; s: number; forest: boolean }[] = [];
  for (const t of campus.trees) if (!blocked(t)) out.push({ p: t, s: 0.8 + rnd() * 0.5, forest: false });
  const forest = campus.green.filter((g) => g.kind === 'forest');
  const step = low ? 16 : 10.5;
  for (const f of forest) {
    const xs = f.poly.map((q) => q[0]), zs = f.poly.map((q) => q[1]);
    for (let x = Math.min(...xs); x < Math.max(...xs); x += step) {
      for (let z = Math.min(...zs); z < Math.max(...zs); z += step) {
        const q: Vec2 = [x + (rnd() - 0.5) * step * 0.9, z + (rnd() - 0.5) * step * 0.9];
        if (!pointInPoly(q, f.poly) || blocked(q) || nearRoad(q, 4)) continue;
        out.push({ p: q, s: 1.1 + rnd() * 0.8, forest: true });
      }
    }
  }
  // scattered trees in the lake park
  const park = campus.green.find((g) => g.kind === 'park' && !g.name);
  if (park) {
    let tries = 0, placed = 0;
    const xs = park.poly.map((q) => q[0]), zs = park.poly.map((q) => q[1]);
    while (placed < (low ? 70 : 170) && tries++ < 4000) {
      const q: Vec2 = [Math.min(...xs) + rnd() * (Math.max(...xs) - Math.min(...xs)), Math.min(...zs) + rnd() * (Math.max(...zs) - Math.min(...zs))];
      if (!pointInPoly(q, park.poly) || blocked(q) || nearRoad(q, 5)) continue;
      out.push({ p: q, s: 0.7 + rnd() * 0.7, forest: false });
      placed++;
    }
  }
  return out;
}

export const Trees = memo(function Trees({ p, low }: { p: Palette; low: boolean }) {
  const data = useMemo(() => treePositions(low), [low]);
  const canopy = useRef<THREE.InstancedMesh>(null);
  const trunk = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const rnd = mulberry(42);
    const col = new THREE.Color();
    data.forEach(({ p: [x, z], s, forest }, i) => {
      const y0 = hillHeight(x, z);
      const r = (forest ? 5.6 : 3.6) * s;
      const h = (forest ? 9 : 6.5) * s;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * Math.PI);
      m.compose(new THREE.Vector3(x, y0 + h * 0.62, z), q, new THREE.Vector3(r, r * (0.75 + rnd() * 0.25), r));
      canopy.current!.setMatrixAt(i, m);
      col.set(p.tree[Math.floor(rnd() * p.tree.length)]).offsetHSL(0, 0, (rnd() - 0.5) * 0.06);
      canopy.current!.setColorAt(i, col);
      m.compose(new THREE.Vector3(x, y0 + h * 0.22, z), q, new THREE.Vector3(0.5 * s, h * 0.45, 0.5 * s));
      trunk.current!.setMatrixAt(i, m);
    });
    canopy.current!.instanceMatrix.needsUpdate = true;
    if (canopy.current!.instanceColor) canopy.current!.instanceColor.needsUpdate = true;
    trunk.current!.instanceMatrix.needsUpdate = true;
    canopy.current!.computeBoundingSphere();
    trunk.current!.computeBoundingSphere();
  }, [data, p]);
  return (
    <group>
      <instancedMesh ref={canopy} args={[undefined, undefined, data.length]} castShadow receiveShadow>
        <icosahedronGeometry args={[1, low ? 0 : 1]} />
        <meshStandardMaterial roughness={0.9} flatShading />
      </instancedMesh>
      <instancedMesh ref={trunk} args={[undefined, undefined, data.length]}>
        <cylinderGeometry args={[0.6, 1, 1, 5]} />
        <meshStandardMaterial color={p.trunk} roughness={1} />
      </instancedMesh>
    </group>
  );
});

// ------------------------------------------------------------ buildings
const MODELS: BuildingModel[] = campus.buildings.map((b, i) => modelFor(b, i));
export const BUILDING_TOPS: number[] = [];

const geoCache = new Map<number, ReturnType<typeof buildParts>>();
function partsGeo(m: BuildingModel) {
  if (!geoCache.has(m.index)) geoCache.set(m.index, buildParts(m.parts));
  return geoCache.get(m.index)!;
}
MODELS.forEach((m) => {
  if (m.special === 'egg') BUILDING_TOPS[m.index] = 15;
  else if (m.special === 'tower') BUILDING_TOPS[m.index] = 34 + hillHeight(...centroid(campus.buildings[m.index].poly));
  else BUILDING_TOPS[m.index] = m.parts.length ? partsGeo(m).top + 4 : 6;
});

interface BuildingsProps {
  p: Palette;
  night: boolean;
  selected: number | null;
  hovered: number | null;
  onSelect: (index: number) => void;
  onHover: (index: number | null) => void;
}

export function Buildings({ p, night, selected, hovered, onSelect, onHover }: BuildingsProps) {
  const tex = useMemo(() => ({ day: windowTexture(), lights: windowLightsTexture(), white: windowTexture('#f4f2ec', '#7b8c95') }), []);
  const context = useMemo(() => {
    const ms = MODELS.filter((m) => m.style === 'context');
    const { walls, roofs } = buildParts(ms.flatMap((m) => m.parts));
    return { walls, roofs };
  }, []);
  const campusModels = MODELS.filter((m) => m.style !== 'context');

  const click = (i: number) => (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    e.stopPropagation();
    onSelect(i);
  };

  return (
    <group>
      <mesh geometry={context.walls} castShadow receiveShadow>
        <meshStandardMaterial color={p.contextWall} roughness={0.9} />
      </mesh>
      <mesh geometry={context.roofs} receiveShadow>
        <meshStandardMaterial color={p.contextRoof} roughness={0.9} />
      </mesh>
      {campusModels.map((m) => {
        const b = campus.buildings[m.index];
        const isSel = selected === m.index;
        const isHov = hovered === m.index;
        const interactive = PLACE_BY_BUILDING.has(m.index);
        const handlers = interactive
          ? {
              onClick: click(m.index),
              onPointerOver: (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); onHover(m.index); document.body.style.cursor = 'pointer'; },
              onPointerOut: () => { onHover(null); document.body.style.cursor = ''; },
            }
          : {};
        const emissive = isSel ? '#e0603f' : isHov ? '#c88a5a' : '#000000';
        const emissiveIntensity = isSel ? 0.35 : isHov ? 0.18 : 0;
        if (m.special === 'egg') {
          return (
            <group key={m.index} {...handlers}>
              <Egg emissive={emissive} emissiveIntensity={emissiveIntensity} night={night} />
            </group>
          );
        }
        if (m.special === 'tower') {
          const c = centroid(b.poly);
          const y0 = hillHeight(c[0], c[1]);
          return (
            <group key={m.index} position={[c[0], y0, c[1]]} {...handlers}>
              <mesh position-y={13} castShadow>
                <cylinderGeometry args={[4.2, 6, 26, 12]} />
                <meshStandardMaterial color="#b8412c" roughness={0.6} emissive={emissive} emissiveIntensity={emissiveIntensity} />
              </mesh>
              <mesh position-y={29} castShadow>
                <coneGeometry args={[6.5, 7, 12]} />
                <meshStandardMaterial color={p.roof} roughness={0.7} />
              </mesh>
              <mesh position-y={33.2}>
                <sphereGeometry args={[0.9, 12, 8]} />
                <meshStandardMaterial color="#f2c14e" emissive="#f2a33a" emissiveIntensity={night ? 2 : 0.3} />
              </mesh>
            </group>
          );
        }
        const g = partsGeo(m);
        const wallColor = m.style === 'white' || m.style === 'tank' ? p.white : p.wall;
        const roofColor = m.style === 'glass' ? '#4f86b0' : m.style === 'white' ? '#e6e4de' : m.style === 'tank' ? '#b9b6ad' : p.roof;
        return (
          <group key={m.index} {...handlers}>
            <mesh geometry={g.walls} castShadow receiveShadow>
              <meshStandardMaterial
                key={night ? 'night' : 'day'}
                color={m.style === 'tank' ? wallColor : night ? '#8f877c' : '#ffffff'}
                map={m.style === 'tank' ? null : m.style === 'white' ? tex.white : tex.day}
                roughness={0.85}
                emissive={night ? (isSel ? '#ffd29a' : '#ffb866') : emissive}
                emissiveMap={night ? tex.lights : null}
                emissiveIntensity={night ? (isSel ? 2.2 : 1.1) : emissiveIntensity}
              />
            </mesh>
            <mesh geometry={g.roofs} castShadow receiveShadow>
              <meshStandardMaterial color={roofColor} roughness={m.style === 'glass' ? 0.3 : 0.72} metalness={m.style === 'glass' ? 0.3 : 0} emissive={emissive} emissiveIntensity={emissiveIntensity} flatShading />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
