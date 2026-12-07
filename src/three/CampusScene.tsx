import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useStore } from '../lib/store';
import { useResolvedTheme } from '../lib/theme';
import { getPlace, PLACE_BY_BUILDING } from '../data/places';
import { Ground, Roads, Trees, Buildings, palette, type Palette } from './World';
import { Labels, Zones, RouteLine, UserDot, Clouds, Boundary } from './Overlays';
import { CameraRig, type Layout } from './CameraRig';
import { useSplashGone } from '../lib/native';

function SkyDome({ p }: { p: Palette }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color(p.sky[0]) }, bottom: { value: new THREE.Color(p.sky[1]) } },
        vertexShader: 'varying vec3 vPos; void main(){ vPos = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader:
          'uniform vec3 top; uniform vec3 bottom; varying vec3 vPos; void main(){ float h = clamp(vPos.y * 1.6 + 0.05, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, pow(h, 0.7)), 1.0); }',
      }),
    [p],
  );
  return (
    <mesh material={mat} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[8000, 32, 16]} />
    </mesh>
  );
}

function EnvironmentMap({ night }: { night: boolean }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = night ? 0.15 : 0.55;
    return () => { env.dispose(); pmrem.dispose(); };
  }, [gl, scene, night]);
  return null;
}

export function CampusScene({ viewOffset, layout }: { viewOffset: { x: number; y: number }; layout: Layout }) {
  const night = useResolvedTheme() === 'dark';
  const p = useMemo(() => palette(night), [night]);
  const quality = useStore((s) => s.settings.quality);
  const mapView = useStore((s) => s.mapView);
  const hoverId = useStore((s) => s.hoverPlaceId);
  const paused = useStore((s) => s.tab !== 'map' && s.introPhase === 'done' && window.innerWidth < 900);
  const down = useRef<[number, number]>([0, 0]);

  const selectedPlace = getPlace(mapView.kind === 'place' ? mapView.id : mapView.kind === 'directions' ? mapView.toId : null);
  const selectedB = selectedPlace?.building ?? (selectedPlace?.parent ? getPlace(selectedPlace.parent)?.building : undefined) ?? null;
  const hoverB = getPlace(hoverId)?.building ?? null;

  const high = quality === 'high';
  // three.js can't fully rebuild a scene after the GPU drops the WebGL context (Android does
  // this under memory pressure), so remount the canvas and recreate everything instead.
  const [glKey, setGlKey] = useState(0);
  // In the Android app, a WebGL canvas created while the splash screen covers the WebView
  // draws but is never shown, so wait until the splash has gone.
  const splashGone = useSplashGone();
  return (
    <div
      className="map-layer"
      onPointerDown={(e) => { down.current = [e.clientX, e.clientY]; }}
      aria-label="3D map of the XMUM campus"
      role="img"
    >
      {splashGone && <Canvas
        key={glKey}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextrestored', () => setGlKey((k) => k + 1), { once: true });
        }}
        shadows={high ? 'soft' : false}
        dpr={high ? [1, 2] : [1, 1.25]}
        frameloop={paused ? 'never' : 'always'}
        camera={{ fov: 36, near: 4, far: 12000, position: [0, 3000, 200] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onPointerMissed={(e) => {
          // labels and pins are DOM nodes inside the canvas container — ignore clicks on them
          if ((e.target as HTMLElement | null)?.tagName !== 'CANVAS') return;
          const [x, y] = down.current;
          if (Math.hypot(e.clientX - x, e.clientY - y) > 6) return;
          const s = useStore.getState();
          if (s.mapView.kind === 'place') s.closeMapView();
        }}
      >
        <SkyDome p={p} />
        <fog attach="fog" args={[p.fog, 1600, 6200]} />
        <EnvironmentMap night={night} />
        <hemisphereLight args={[night ? '#5a7898' : '#e4f0ff', night ? '#1c2a20' : '#8a9a6a', night ? 0.9 : 1.05]} />
        <directionalLight
          castShadow={high}
          position={night ? [-300, 700, -200] : [420, 760, 380]}
          intensity={night ? 0.9 : 2.4}
          color={night ? '#9db7e0' : '#fff1dc'}
          shadow-mapSize={[4096, 4096]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.6}
          shadow-camera-left={-900}
          shadow-camera-right={800}
          shadow-camera-top={700}
          shadow-camera-bottom={-700}
          shadow-camera-near={10}
          shadow-camera-far={2600}
        />
        <Ground p={p} />
        <Roads p={p} />
        <Trees p={p} low={!high} />
        <Buildings
          p={p}
          night={night}
          selected={selectedB}
          hovered={hoverB}
          onSelect={(i) => {
            const place = PLACE_BY_BUILDING.get(i);
            if (place) useStore.getState().openPlace(place.id);
          }}
          onHover={(i) => useStore.getState().setHover(i === null ? null : PLACE_BY_BUILDING.get(i)?.id ?? null)}
        />
        <Boundary />
        <Zones />
        <RouteLine />
        <UserDot />
        <Labels />
        <Clouds />
        <CameraRig viewOffset={viewOffset} layout={layout} />
      </Canvas>}
    </div>
  );
}
