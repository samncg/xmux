import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import { HardHat } from 'lucide-react';
import { campus, hillHeight, centroid, type Vec2 } from '../data/campus';
import { PLACES, type Place } from '../data/places';
import { ALERTS, alertActive } from '../data/alerts';
import { useStore } from '../lib/store';
import { openAlert } from '../lib/nav';
import { BUILDING_TOPS } from './World';
import { hazardTexture, puffTexture } from './textures';
import { flatGeometry } from './geometry';
import { useCamInfo } from './CameraRig';

// ------------------------------------------------------------ labels
const LABELLED = PLACES.filter((p) => p.listed && p.category !== 'offcampus' && p.id !== 'library' && !p.id.startsWith('pitch-volleyball') && !p.id.startsWith('pitch-tennis') && !p.id.startsWith('pitch-soccer'));
const MINOR = new Set(['residential', 'sports', 'gate', 'transport']);

/** Name without its building code, e.g. "A3 · Baixing Building" → "Baixing Building". */
function nameText(p: Place) {
  if (p.id === 'pitch-basketball') return 'Courts';
  const base = p.code ? p.name.replace(p.code, '') : p.name.replace(/ · .*/, '');
  return base.replace(/^[\s·]+|[\s·]+$/g, '');
}

export function Labels() {
  const show = useStore((s) => s.settings.labels);
  const mapView = useStore((s) => s.mapView);
  const hover = useStore((s) => s.hoverPlaceId);
  const openPlace = useStore((s) => s.openPlace);
  const intro = useStore((s) => s.introPhase);
  const distance = useCamInfo((s) => s.distance);
  const selectedId = mapView.kind === 'place' ? mapView.id : mapView.kind === 'directions' ? mapView.toId : null;
  if (!show || intro !== 'done') return null;
  return (
    <group>
      {LABELLED.map((p) => {
        const minor = MINOR.has(p.category);
        const active = p.id === selectedId || p.id === hover;
        if (!active && minor && distance > 1250) return null;
        if (!active && distance > 2300 && p.category !== 'academic' && p.category !== 'food') return null;
        const y = (p.building !== undefined ? BUILDING_TOPS[p.building] : 3) + hillHeight(p.pos[0], p.pos[1]) * (p.building !== undefined ? 0 : 1);
        // Coded buildings show their plaque; the name joins it when selected or for food and landmarks.
        const name = nameText(p);
        const showName = !!name && (!p.code || active || (p.category !== 'academic' && p.category !== 'residential'));
        return (
          <Html key={p.id} position={[p.pos[0], y, p.pos[1]]} zIndexRange={active ? [30, 20] : [10, 0]} style={{ pointerEvents: 'none' }}>
            <button
              className={`map-label${minor ? ' minor' : ''}${active ? ' active' : ''}`}
              style={{ pointerEvents: 'auto' }}
              onClick={() => openPlace(p.id)}
              aria-label={p.name}
            >
              <span className={`pill${p.code ? '' : ' plain'}${showName ? '' : ' code-only'}`}>
                {p.code ? <span className="code">{p.code}</span> : <span className="dot" style={{ marginLeft: 0 }} />}
                {showName && name}
              </span>
              <span className="stem" />
            </button>
          </Html>
        );
      })}
    </group>
  );
}

// ------------------------------------------------------------ construction zones
export function Zones() {
  const showC = useStore((s) => s.settings.showConstruction);
  const intro = useStore((s) => s.introPhase);
  const tex = useMemo(() => hazardTexture(), []);
  const zones = useMemo(
    () =>
      ALERTS.filter((a) => a.zone && alertActive(a) && (a.kind === 'construction' || a.kind === 'maintenance')).map((a) => {
        const c = centroid(a.zone!);
        const geo = flatGeometry([a.zone!], 0.32);
        // world-space UVs so stripes stay the same size everywhere
        const pos = geo.getAttribute('position') as THREE.BufferAttribute;
        const uv = new Float32Array(pos.count * 2);
        for (let i = 0; i < pos.count; i++) { uv[i * 2] = pos.getX(i); uv[i * 2 + 1] = pos.getZ(i); }
        geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        const posts: Vec2[] = [];
        a.zone!.forEach((p, i) => {
          const q = a.zone![(i + 1) % a.zone!.length];
          const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
          const n = Math.max(1, Math.round(L / 4));
          for (let k = 0; k < n; k++) posts.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]);
        });
        return { a, c, geo, posts };
      }),
    [],
  );
  if (!showC || intro !== 'done') return null;
  return (
    <group>
      {zones.map(({ a, c, geo, posts }) => (
        <group key={a.id}>
          <mesh geometry={geo} receiveShadow>
            <meshStandardMaterial map={tex} transparent opacity={a.kind === 'construction' ? 0.92 : 0.6} roughness={0.9} polygonOffset polygonOffsetFactor={-4} />
          </mesh>
          {posts.map((p, i) => (
            <mesh key={i} position={[p[0], 0.9, p[1]]} castShadow>
              <boxGeometry args={[0.35, 1.8, 0.35]} />
              <meshStandardMaterial color={i % 2 ? '#f2b233' : '#e9e4da'} />
            </mesh>
          ))}
          {a.severity === 'major' && <Crane at={c} />}
          <Html position={[c[0], a.severity === 'major' ? 40 : 8, c[1]]} zIndexRange={[25, 15]}>
            <button className="map-pin-alert" onClick={() => openAlert(a.id)} aria-label={a.title}>
              <HardHat />
            </button>
          </Html>
        </group>
      ))}
    </group>
  );
}

function Crane({ at }: { at: Vec2 }) {
  const jib = useRef<THREE.Group>(null);
  useFrame(({ clock }) => { if (jib.current) jib.current.rotation.y = Math.sin(clock.elapsedTime * 0.15) * 0.9; });
  const yellow = '#f0b429';
  return (
    <group position={[at[0] + 6, 0, at[1]]}>
      <mesh position-y={15} castShadow><boxGeometry args={[1.6, 30, 1.6]} /><meshStandardMaterial color={yellow} roughness={0.6} /></mesh>
      <group ref={jib} position-y={30}>
        <mesh position-x={9} castShadow><boxGeometry args={[26, 1.2, 1.2]} /><meshStandardMaterial color={yellow} roughness={0.6} /></mesh>
        <mesh position-x={-6} position-y={-0.6}><boxGeometry args={[4, 2.4, 2.4]} /><meshStandardMaterial color="#6b6b6b" /></mesh>
        <mesh position-x={18} position-y={-6}><boxGeometry args={[0.1, 12, 0.1]} /><meshBasicMaterial color="#333" /></mesh>
      </group>
    </group>
  );
}

// ------------------------------------------------------------ route
export function RouteLine() {
  const route = useStore((s) => s.route);
  const line = useRef<{ material: { dashOffset: number } } | null>(null);
  const walker = useRef<THREE.Mesh>(null);
  const pts = useMemo(() => (route ? route.points.map(([x, z]) => new THREE.Vector3(x, 1.4 + hillHeight(x, z), z)) : []), [route]);
  const cum = useMemo(() => {
    const c = [0];
    for (let i = 1; i < pts.length; i++) c.push(c[i - 1] + pts[i].distanceTo(pts[i - 1]));
    return c;
  }, [pts]);
  useFrame(({ clock }, delta) => {
    if (line.current) line.current.material.dashOffset -= delta * 14;
    if (walker.current && cum.length > 1) {
      const total = cum[cum.length - 1];
      const d = (clock.elapsedTime * 45) % (total + 60);
      const dd = Math.min(d, total);
      let i = cum.findIndex((c) => c >= dd);
      if (i <= 0) i = 1;
      const t = (dd - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
      walker.current.position.lerpVectors(pts[i - 1], pts[i], t).setY(2.2 + pts[i].y - 1.4);
      walker.current.visible = d <= total;
    }
  });
  if (!route || pts.length < 2) return null;
  const end = pts[pts.length - 1];
  const start = pts[0];
  return (
    <group>
      {/* All three lines are opaque so renderOrder alone decides stacking (transparent objects would draw last). */}
      <Line points={pts} color="#ffffff" lineWidth={11} depthTest={false} renderOrder={5} />
      <Line points={pts} color="#1E5F63" lineWidth={6.5} depthTest={false} renderOrder={6} />
      <Line ref={line as never} points={pts} color="#7fd3cc" lineWidth={3} dashed dashSize={4} gapSize={6} depthTest={false} renderOrder={7} />
      <mesh ref={walker} renderOrder={8}>
        <sphereGeometry args={[2.4, 16, 12]} />
        <meshBasicMaterial color="#ffffff" depthTest={false} />
      </mesh>
      <mesh position={[start.x, start.y + 0.2, start.z]} rotation-x={-Math.PI / 2} renderOrder={8}>
        <ringGeometry args={[3, 5.5, 32]} />
        <meshBasicMaterial color="#1E5F63" depthTest={false} />
      </mesh>
      <group position={[end.x, end.y - 1.4, end.z]}>
        <mesh position-y={9} castShadow>
          <sphereGeometry args={[4, 24, 16]} />
          <meshStandardMaterial color="#B8492F" emissive="#B8492F" emissiveIntensity={0.3} />
        </mesh>
        <mesh position-y={4}>
          <coneGeometry args={[2.6, 8, 16]} />
          <meshStandardMaterial color="#B8492F" />
        </mesh>
      </group>
    </group>
  );
}

// ------------------------------------------------------------ user location
export function UserDot() {
  const user = useStore((s) => s.userPos);
  const ring = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ring.current) return;
    const t = (clock.elapsedTime % 1.8) / 1.8;
    ring.current.scale.setScalar(1 + t * 3);
    (ring.current.material as THREE.MeshBasicMaterial).opacity = 0.6 * (1 - t);
  });
  if (!user?.onCampus) return null;
  const [x, z] = user.pos;
  const y = hillHeight(x, z) + 1.2;
  return (
    <group position={[x, y, z]}>
      <mesh ref={ring} rotation-x={-Math.PI / 2} renderOrder={9}>
        <ringGeometry args={[4, 6, 32]} />
        <meshBasicMaterial color="#2F6DB3" transparent depthTest={false} />
      </mesh>
      <mesh renderOrder={10}>
        <sphereGeometry args={[3.2, 20, 14]} />
        <meshBasicMaterial color="#2F6DB3" depthTest={false} />
      </mesh>
      <mesh renderOrder={9} scale={1.3}>
        <sphereGeometry args={[3.2, 20, 14]} />
        <meshBasicMaterial color="#ffffff" depthTest={false} />
      </mesh>
    </group>
  );
}

// ------------------------------------------------------------ intro clouds
export function Clouds() {
  const phase = useStore((s) => s.introPhase);
  const tex = useMemo(() => puffTexture(), []);
  const group = useRef<THREE.Group>(null);
  const fade = useRef(1);
  const puffs = useMemo(() => {
    const out: { p: [number, number, number]; s: number }[] = [];
    let seed = 3;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 26; i++) out.push({ p: [(rnd() - 0.5) * 2400, 500 + rnd() * 1700, (rnd() - 0.5) * 2000], s: 380 + rnd() * 700 });
    return out;
  }, []);
  useFrame((_, delta) => {
    if (!group.current) return;
    const target = phase === 'intro' ? 1 : 0;
    fade.current += (target - fade.current) * Math.min(1, delta * (phase === 'intro' ? 3 : 1.4));
    group.current.children.forEach((c, i) => {
      const s = c as THREE.Sprite;
      (s.material as THREE.SpriteMaterial).opacity = 0.75 * fade.current;
      s.position.x += Math.sin(i) * delta * 6;
    });
    group.current.visible = fade.current > 0.01;
  });
  if (phase === 'done' && fade.current < 0.01) return null;
  return (
    <group ref={group}>
      {puffs.map((p, i) => (
        <sprite key={i} position={p.p} scale={[p.s, p.s * 0.6, 1]}>
          <spriteMaterial map={tex} transparent depthWrite={false} fog={false} />
        </sprite>
      ))}
    </group>
  );
}

// ------------------------------------------------------------ campus outline
export function Boundary() {
  const pts = useMemo(() => [...campus.boundary, campus.boundary[0]].map(([x, z]) => new THREE.Vector3(x, 0.4, z)), []);
  return <Line points={pts} color="#B8492F" lineWidth={1.5} dashed dashSize={10} gapSize={8} transparent opacity={0.55} />;
}
