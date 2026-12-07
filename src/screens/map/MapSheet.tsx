import { useEffect, useState } from 'react';
import { motion, useAnimationControls, type PanInfo } from 'framer-motion';
import { create } from 'zustand';
import { useStore } from '../../lib/store';
import { useIsDesktop } from '../../lib/theme';
import { getPlace } from '../../data/places';
import { HomeView } from './HomeView';
import { PlaceView } from './PlaceView';
import { DirectionsView } from './DirectionsView';

const TABBAR_SPACE = 88;
export const useSheetGeom = create<{ visible: number }>(() => ({ visible: 300 }));
export const useSheetVisible = () => useSheetGeom((s) => s.visible);

function snapHeights(vh: number) {
  return { peek: 150 + TABBAR_SPACE, half: Math.round(vh * 0.48), full: Math.round(vh * 0.88) };
}

export function MapSheet() {
  const desktop = useIsDesktop();
  const mapView = useStore((s) => s.mapView);
  const snap = useStore((s) => s.sheetSnap);
  const setSnap = useStore((s) => s.setSheetSnap);
  const controls = useAnimationControls();
  const [vh, setVh] = useState(window.innerHeight);

  useEffect(() => {
    const on = () => setVh(window.innerHeight);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  // fly the camera when a place is opened from anywhere
  useEffect(() => {
    const on = (e: Event) => {
      const p = getPlace((e as CustomEvent<string>).detail);
      if (p) useStore.getState().flyTo(p.pos, p.category === 'landmark' && p.id === 'furong-lake' ? 520 : 330);
    };
    window.addEventListener('xmux:fly-place', on);
    return () => window.removeEventListener('xmux:fly-place', on);
  }, []);

  const heights = snapHeights(vh);
  const H = heights.full;
  useEffect(() => {
    if (desktop) return;
    const visible = heights[snap];
    useSheetGeom.setState({ visible });
    const delay = useStore.getState().introPhase === 'flying' ? 2.2 : 0;
    // Start on the next frame: on first mount (and React's dev double-mount) the controls
    // aren't bound to the element yet, and a start() then is silently dropped.
    const raf = requestAnimationFrame(() => {
      controls.start({ y: H - visible, transition: { type: 'spring', damping: 34, stiffness: 300, delay } });
    });
    return () => cancelAnimationFrame(raf);
  }, [snap, vh, desktop, H, controls]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const order: ('peek' | 'half' | 'full')[] = ['peek', 'half', 'full'];
    const current = H - (heights[snap] - info.offset.y);
    const visible = H - current;
    let best = order.reduce((a, b) => (Math.abs(heights[b] - visible) < Math.abs(heights[a] - visible) ? b : a));
    if (info.velocity.y > 500) best = order[Math.max(0, order.indexOf(snap) - 1)];
    if (info.velocity.y < -500) best = order[Math.min(2, order.indexOf(snap) + 1)];
    setSnap(best);
    const v = heights[best];
    useSheetGeom.setState({ visible: v });
    controls.start({ y: H - v, transition: { type: 'spring', damping: 34, stiffness: 300 } });
  };

  const content =
    mapView.kind === 'place' ? <PlaceView key={mapView.id} id={mapView.id} /> :
    mapView.kind === 'directions' ? <DirectionsView key={`${mapView.toId}-${mapView.fromId}`} toId={mapView.toId} fromId={mapView.fromId} /> :
    <HomeView />;

  if (desktop) {
    return (
      <motion.aside
        className="sheet"
        aria-label="Campus panel"
        initial={{ x: -480, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: -480, opacity: 0 }}
        transition={{ delay: useStore.getState().introPhase === 'done' ? 0 : 2.1, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        style={{ transform: undefined }}
      >
        <div className="sheet-body">{content}</div>
      </motion.aside>
    );
  }

  return (
    <motion.aside
      className="sheet"
      aria-label="Campus panel"
      style={{ height: H }}
      initial={{ y: H }}
      animate={controls}
      exit={{ y: H, transition: { duration: 0.25 } }}
      drag="y"
      dragListener
      dragConstraints={{ top: 0, bottom: H - heights.peek }}
      dragElastic={0.08}
      dragMomentum={false}
      onDragEnd={onDragEnd}
    >
      <div className="sheet-handle" onClick={() => setSnap(snap === 'full' ? 'half' : snap === 'half' ? 'full' : 'half')} />
      <div
        className="sheet-body"
        onPointerDownCapture={(e) => {
          // let inner content scroll without dragging the sheet when expanded
          const el = e.currentTarget;
          if (snap === 'full' && el.scrollTop > 0) e.stopPropagation();
        }}
        style={{ overflowY: snap === 'full' ? 'auto' : 'hidden' }}
      >
        {content}
      </div>
    </motion.aside>
  );
}
