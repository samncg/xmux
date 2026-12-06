import { memo, useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { campus, centroid, hillHeight, type Vec2 } from '../data/campus';
import { flatGeometry, ribbonGeometry, shapeOf } from './geometry';
import type { Palette } from './World';

// ------------------------------------------------------------ Musical Island (厦门小巨蛋)
const eggBuilding = campus.buildings.find((b) => b.name === 'Musical Island');
export const EGG = (() => {
  const poly = eggBuilding?.poly ?? [[-95, -112]];
  const c = centroid(poly);
  const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
  return { center: c, rx: (Math.max(...xs) - Math.min(...xs)) / 2, rz: (Math.max(...zs) - Math.min(...zs)) / 2 };
})();

/** Meridian ribs: thin warm lines on an off-white shell. */
function ribTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 4;
  const g = c.getContext('2d')!;
  g.fillStyle = '#efe4de';
  g.fillRect(0, 0, 256, 4);
  g.fillStyle = '#b97f73';
  for (let i = 0; i < 28; i++) g.fillRect(i * (256 / 28), 0, 3.5, 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/**
 * The ribbed egg lies on its side along north-south, its ribs running pole to pole,
 * half sunk into a stone platform on the west shore of Furong Lake.
 */
export function Egg({ emissive, emissiveIntensity, night }: { emissive: string; emissiveIntensity: number; night: boolean }) {
  const ribs = useMemo(ribTexture, []);
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(1, 64, 32);
    g.rotateX(Math.PI / 2); // poles to north / south
    return g;
  }, []);
  const [x, z] = EGG.center;
  const y0 = hillHeight(x, z);
  return (
    <group position={[x, y0, z]}>
      <mesh position-y={0.3} receiveShadow>
        <cylinderGeometry args={[Math.max(EGG.rx, EGG.rz) + 4, Math.max(EGG.rx, EGG.rz) + 5, 0.8, 48]} />
        <meshStandardMaterial color="#d9d4cb" roughness={0.95} />
      </mesh>
      <mesh geometry={geo} scale={[EGG.rx, 14, EGG.rz]} position-y={-1.5} castShadow>
        <meshStandardMaterial
          map={ribs}
          roughness={0.45}
          emissive={night ? '#ffcf9e' : emissive}
          emissiveIntensity={night ? 0.35 + emissiveIntensity : emissiveIntensity}
        />
      </mesh>
    </group>
  );
}

// ------------------------------------------------------------ amphitheatre
// Stepped seating on the west side of the egg, facing the lake.
const AMPHI = { rIn: EGG.rz + 7, rOut: EGG.rz + 30, from: Math.PI * 0.56, to: Math.PI * 1.44, steps: 8 };
export function inAmphitheatre([x, z]: Vec2) {
  const dx = x - EGG.center[0], dz = z - EGG.center[1];
  const r = Math.hypot(dx, dz);
  let a = Math.atan2(dz, dx);
  if (a < 0) a += Math.PI * 2;
  return r > AMPHI.rIn - 2 && r < AMPHI.rOut + 3 && a > AMPHI.from - 0.1 && a < AMPHI.to + 0.1;
}

function sector(r0: number, r1: number, a0: number, a1: number) {
  const pts: Vec2[] = [];
  const n = 40;
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push([Math.cos(a) * r1, Math.sin(a) * r1]); }
  for (let i = n; i >= 0; i--) { const a = a0 + ((a1 - a0) * i) / n; pts.push([Math.cos(a) * r0, Math.sin(a) * r0]); }
  return pts;
}

export const Amphitheatre = memo(function Amphitheatre({ p }: { p: Palette }) {
  const { stone, grass } = useMemo(() => {
    const stone: THREE.BufferGeometry[] = [];
    const grass: THREE.BufferGeometry[] = [];
    const w = (AMPHI.rOut - AMPHI.rIn) / AMPHI.steps;
    for (let k = 0; k < AMPHI.steps; k++) {
      const r0 = AMPHI.rIn + k * w;
      const h = 0.45 + k * 0.5;
      // the riser edge in stone, the tread behind it in grass, like the real terraces
      for (const [list, a, b] of [[stone, r0, r0 + w * 0.45], [grass, r0 + w * 0.45, r0 + w]] as const) {
        const g = new THREE.ExtrudeGeometry(shapeOf(sector(a, b, AMPHI.from, AMPHI.to)), { depth: h, bevelEnabled: false });
        g.rotateX(-Math.PI / 2);
        list.push(g);
      }
    }
    const merge = (l: THREE.BufferGeometry[]) => {
      const m = mergeGeometries(l, false)!;
      // sector() is built around the origin in (x, -z); move it under the egg
      m.translate(EGG.center[0], hillHeight(...EGG.center), EGG.center[1]);
      return m;
    };
    return { stone: merge(stone), grass: merge(grass) };
  }, []);
  return (
    <group>
      <mesh geometry={stone} castShadow receiveShadow><meshStandardMaterial color={p.paving} roughness={0.95} /></mesh>
      <mesh geometry={grass} receiveShadow><meshStandardMaterial color={p.lawn} roughness={1} /></mesh>
    </group>
  );
});

// ------------------------------------------------------------ XMUM hedge letters
// Clipped hedges spelling XMUM on a bare lawn north of the lake's west lobe.
const LETTERS: Record<string, [number, number][][]> = {
  X: [[[0, 0], [8, 11]], [[0, 11], [8, 0]]],
  M: [[[0, 0], [0, 11], [4, 5], [8, 11], [8, 0]]],
  U: [[[0, 11], [0, 2], [1.6, 0], [6.4, 0], [8, 2], [8, 11]]],
};
const WORD = { center: [-58, -150] as Vec2, angle: -0.14 };

export const XmumLetters = memo(function XmumLetters({ p }: { p: Palette }) {
  const { hedge, bed } = useMemo(() => {
    const strokes: { pts: Vec2[]; width: number }[] = [];
    const total = 4 * 8 + 3 * 3.2;
    const c = Math.cos(WORD.angle), s = Math.sin(WORD.angle);
    const place = (u: number, w: number): Vec2 => {
      const x = u - total / 2, y = w - 5.5;
      // letters read from the south: +u east, +w north (−z)
      return [WORD.center[0] + x * c + y * s, WORD.center[1] + x * s - y * c];
    };
    [...'XMUM'].forEach((ch, i) => {
      const off = i * (8 + 3.2);
      for (const line of LETTERS[ch]) strokes.push({ pts: line.map(([u, w]) => place(off + u, w)), width: 3 });
    });
    const pad = 5;
    const bedPoly: Vec2[] = [place(-pad, -pad), place(total + pad, -pad), place(total + pad, 11 + pad), place(-pad, 11 + pad)];
    return { hedge: ribbonGeometry(strokes, 0.9), bed: flatGeometry([bedPoly], 0.3) };
  }, []);
  return (
    <group>
      <mesh geometry={bed} receiveShadow><meshStandardMaterial color={p.soil} roughness={1} /></mesh>
      <mesh geometry={hedge}><meshStandardMaterial color={p.hedge} roughness={1} side={THREE.DoubleSide} /></mesh>
    </group>
  );
});

// ------------------------------------------------------------ pool behind the west food court
const POOL = { center: [-306, 126] as Vec2, hu: 17, hv: 8, angle: -0.24 };
export const Pool = memo(function Pool({ p }: { p: Palette }) {
  const { deck, water } = useMemo(() => {
    const rect = (hu: number, hv: number): Vec2[] => {
      const c = Math.cos(POOL.angle), s = Math.sin(POOL.angle);
      return [[-hu, -hv], [hu, -hv], [hu, hv], [-hu, hv]].map(([u, v]) => [POOL.center[0] + u * c - v * s, POOL.center[1] + u * s + v * c] as Vec2);
    };
    const y = hillHeight(...POOL.center);
    return { deck: flatGeometry([rect(POOL.hu + 5, POOL.hv + 5)], y + 0.3), water: flatGeometry([rect(POOL.hu, POOL.hv)], y + 0.36) };
  }, []);
  return (
    <group>
      <mesh geometry={deck} receiveShadow><meshStandardMaterial color={p.paving} roughness={0.9} /></mesh>
      <mesh geometry={water}><meshStandardMaterial color={p.pool} roughness={0.15} metalness={0.1} /></mesh>
    </group>
  );
});

// ------------------------------------------------------------ footbridge decks
export const Bridges = memo(function Bridges({ p }: { p: Palette }) {
  const geo = useMemo(() => {
    const lines = campus.roads.filter((r) => r.bridge).map((r) => ({ pts: r.pts, width: 3.4 }));
    const rails = campus.roads.filter((r) => r.bridge).map((r) => ({ pts: r.pts, width: 4.2 }));
    return { deck: ribbonGeometry(lines, 1.3, false), rails: ribbonGeometry(rails, 1.1, false) };
  }, []);
  return (
    <group>
      <mesh geometry={geo.rails} castShadow><meshStandardMaterial color={p.asphalt} roughness={0.9} /></mesh>
      <mesh geometry={geo.deck} castShadow receiveShadow><meshStandardMaterial color={p.paving} roughness={0.9} /></mesh>
    </group>
  );
});
