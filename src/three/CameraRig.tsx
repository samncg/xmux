import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { MapControls } from '@react-three/drei';
import type { MapControls as MapControlsImpl } from 'three-stdlib';
import { create } from 'zustand';
import { useStore } from '../lib/store';
import { CAMPUS_CENTER, type Vec2 } from '../data/campus';

export const useCamInfo = create<{ distance: number; azimuth: number }>(() => ({ distance: 2000, azimuth: 0 }));

interface Pose { target: THREE.Vector3; r: number; phi: number; theta: number }
interface Flight { from: Pose; to: Pose; t0: number; dur: number; onDone?: () => void }

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutQuint = (t: number) => 1 - Math.pow(1 - t, 5);

export interface Layout { desktop: boolean; sheet: number }

/** Bird's-eye pose that fits the campus into the part of the screen not covered by panels. */
export function homePose(size: { width: number; height: number }, layout: Layout): Pose {
  const W = size.width, H = size.height;
  const effW = layout.desktop ? Math.max(320, W - 432) : W;
  const effH = layout.desktop ? H : Math.max(220, H - layout.sheet);
  const phone = effW < 520;
  const phi = phone ? 0.6 : 0.74;
  const wantW = phone ? 720 : 1100;
  const widthFit = (wantW * H) / (0.65 * effW);
  const depthFit = (640 * H * Math.cos(phi)) / (0.65 * effH);
  return {
    target: new THREE.Vector3(CAMPUS_CENTER[0], 0, CAMPUS_CENTER[1] + 20),
    r: THREE.MathUtils.clamp(Math.max(widthFit, depthFit), 700, 2600),
    phi,
    theta: 0,
  };
}
const INTRO_POSE: Pose = { target: new THREE.Vector3(-60, 0, 40), r: 3400, phi: 0.06, theta: -2.2 };

function currentPose(cam: THREE.Camera, target: THREE.Vector3): Pose {
  const off = cam.position.clone().sub(target);
  const s = new THREE.Spherical().setFromVector3(off);
  return { target: target.clone(), r: s.radius, phi: s.phi, theta: s.theta };
}

export function CameraRig({ viewOffset, layout }: { viewOffset: { x: number; y: number }; layout: Layout }) {
  const { camera, size } = useThree();
  const controls = useRef<MapControlsImpl>(null);
  const flight = useRef<Flight | null>(null);
  const introPhase = useStore((s) => s.introPhase);
  const command = useStore((s) => s.camera);
  const offset = useRef({ x: 0, y: 0 });
  const lastInfo = useRef({ d: 0, a: 0 });
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  const fly = (to: Pose, dur = 1.4, onDone?: () => void) => {
    const c = controls.current;
    if (!c) return;
    const from = currentPose(camera, c.target);
    // shortest azimuth path
    let dTheta = to.theta - from.theta;
    while (dTheta > Math.PI) dTheta -= Math.PI * 2;
    while (dTheta < -Math.PI) dTheta += Math.PI * 2;
    flight.current = { from, to: { ...to, theta: from.theta + dTheta }, t0: performance.now(), dur: dur * 1000, onDone };
  };

  // initial placement for the intro
  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const p = introPhase === 'done' ? homePose(size, layoutRef.current) : INTRO_POSE;
    c.target.copy(p.target);
    camera.position.copy(p.target).add(new THREE.Vector3().setFromSphericalCoords(p.r, p.phi, p.theta));
    c.update();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // intro → home flight
  useEffect(() => {
    if (introPhase !== 'flying') return;
    // the sheet/sidebar are about to slide in: aim for their final layout
    const home = homePose(size, { ...layoutRef.current, sheet: layoutRef.current.desktop ? 0 : Math.round(size.height * 0.48) });
    fly(home, 3.2, () => useStore.getState().setIntroPhase('done'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [introPhase]);

  // external commands
  useEffect(() => {
    if (!command || !controls.current) return;
    const c = controls.current;
    const cur = currentPose(camera, c.target);
    if (command.kind === 'home') fly(homePose(size, layoutRef.current), 1.3);
    else if (command.kind === 'north') fly({ ...cur, theta: 0 }, 0.8);
    else if (command.kind === 'fly') {
      fly({
        target: new THREE.Vector3(command.target[0], 0, command.target[1]),
        r: command.distance ?? 340,
        phi: command.polar ?? Math.min(cur.phi, 0.95),
        theta: cur.theta,
      }, 1.3);
    } else if (command.kind === 'fit') {
      const pts = command.points as Vec2[];
      if (!pts.length) return;
      // Measure the points in the camera's own ground frame (screen-right / screen-up),
      // so a rotated map still fits.
      const right: Vec2 = [Math.cos(cur.theta), -Math.sin(cur.theta)];
      const fwd: Vec2 = [-Math.sin(cur.theta), -Math.cos(cur.theta)];
      const along = (v: Vec2) => pts.map((p) => p[0] * v[0] + p[1] * v[1]);
      const rs = along(right), fs = along(fwd);
      const rMid = (Math.min(...rs) + Math.max(...rs)) / 2, fMid = (Math.min(...fs) + Math.max(...fs)) / 2;
      const w = Math.max(...rs) - Math.min(...rs) + 40;
      const d = Math.max(...fs) - Math.min(...fs) + 40;
      const center = new THREE.Vector3(rMid * right[0] + fMid * fwd[0], 0, rMid * right[1] + fMid * fwd[1]);
      // Screen area left uncovered by the sidebar / bottom sheet, search bar and map tools.
      const L = layoutRef.current;
      const W = size.width, H = size.height;
      const effW = (L.desktop ? W - 432 : W) - 70;
      const effH = (L.desktop ? H : H - Math.min(L.sheet, H * 0.6)) - 80;
      const phi = L.desktop ? 0.6 : 0.5;
      const tanHalf = Math.tan(THREE.MathUtils.degToRad((camera as THREE.PerspectiveCamera).fov / 2));
      const rW = (w * H) / (Math.max(160, effW) * 2 * tanHalf);
      const rD = (d * Math.cos(phi) * H) / (Math.max(160, effH) * 2 * tanHalf);
      // ×1.15: perspective makes the near half of the box larger than this flat estimate.
      fly({ target: center, r: THREE.MathUtils.clamp(Math.max(rW, rD) * 1.15, 220, 2600), phi, theta: cur.theta }, 1.3);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [command]);

  useFrame((_, delta) => {
    const c = controls.current;
    if (!c) return;
    const f = flight.current;
    if (f) {
      const t = Math.min(1, (performance.now() - f.t0) / f.dur);
      const e = f.dur > 2500 ? easeInOut(t) : easeOutQuint(t);
      c.target.lerpVectors(f.from.target, f.to.target, e);
      const r = Math.exp(THREE.MathUtils.lerp(Math.log(f.from.r), Math.log(f.to.r), e));
      const phi = THREE.MathUtils.lerp(f.from.phi, f.to.phi, e);
      const theta = THREE.MathUtils.lerp(f.from.theta, f.to.theta, e);
      camera.position.copy(c.target).add(new THREE.Vector3().setFromSphericalCoords(r, phi, theta));
      camera.lookAt(c.target);
      if (t >= 1) {
        flight.current = null;
        f.onDone?.();
      }
    }
    // keep the target inside the campus surroundings
    c.target.x = THREE.MathUtils.clamp(c.target.x, -900, 700);
    c.target.z = THREE.MathUtils.clamp(c.target.z, -600, 650);
    c.target.y = 0;

    // smooth view offset (sidebar on desktop / bottom sheet on mobile)
    const k = 1 - Math.exp(-delta * 8);
    offset.current.x += (viewOffset.x - offset.current.x) * k;
    offset.current.y += (viewOffset.y - offset.current.y) * k;
    const cam = camera as THREE.PerspectiveCamera;
    if (Math.abs(offset.current.x) > 0.5 || Math.abs(offset.current.y) > 0.5) {
      cam.setViewOffset(size.width, size.height, -offset.current.x, offset.current.y, size.width, size.height);
    } else if (cam.view) cam.clearViewOffset();

    const d = camera.position.distanceTo(c.target);
    const a = Math.atan2(camera.position.x - c.target.x, camera.position.z - c.target.z);
    if (Math.abs(d - lastInfo.current.d) > 20 || Math.abs(a - lastInfo.current.a) > 0.02) {
      lastInfo.current = { d, a };
      useCamInfo.setState({ distance: d, azimuth: a });
    }
  });

  return (
    <MapControls
      ref={controls}
      makeDefault
      enabled={introPhase === 'done'}
      enableDamping
      dampingFactor={0.09}
      minDistance={70}
      maxDistance={3000}
      maxPolarAngle={1.22}
      minPolarAngle={0.04}
      zoomSpeed={0.9}
      rotateSpeed={0.6}
      panSpeed={1.1}
      screenSpacePanning={false}
      onStart={() => { flight.current = null; }}
    />
  );
}
