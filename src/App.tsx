import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Map as MapIcon, CalendarDays, UtensilsCrossed, MessagesSquare, LayoutGrid } from 'lucide-react';
import { CampusScene } from './three/CampusScene';
import { Intro } from './components/Intro';
import { MapChrome } from './screens/map/MapChrome';
import { MapSheet, useSheetVisible } from './screens/map/MapSheet';
import { TabPanel } from './screens/TabPanel';
import { Toasts } from './components/Toasts';
import { useStore, type Tab } from './lib/store';
import { useApplyTheme, useIsDesktop } from './lib/theme';
import { useReminders } from './lib/reminders';
import { ALERTS, alertActive } from './data/alerts';

const TABS: { id: Tab; label: string; Icon: typeof MapIcon }[] = [
  { id: 'map', label: 'Campus', Icon: MapIcon },
  { id: 'timetable', label: 'Classes', Icon: CalendarDays },
  { id: 'food', label: 'Food', Icon: UtensilsCrossed },
  { id: 'community', label: 'Community', Icon: MessagesSquare },
  { id: 'more', label: 'More', Icon: LayoutGrid },
];

function TabBar() {
  const tab = useStore((s) => s.tab);
  const setTab = useStore((s) => s.setTab);
  const seen = useStore((s) => s.seenAlerts);
  const unseenAlerts = ALERTS.some((a) => alertActive(a) && !seen[a.id]);
  return (
    <motion.nav
      className="tabbar"
      role="tablist"
      aria-label="Main"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 1.9, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      {TABS.map(({ id, label, Icon }) => (
        <button key={id} className="tab" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
          {tab === id && <motion.span layoutId="tab-pill" className="tab-pill" transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} />}
          <Icon size={20} />
          {label}
          {id === 'more' && unseenAlerts && <span className="badge-dot" />}
        </button>
      ))}
    </motion.nav>
  );
}

function Shell() {
  const tab = useStore((s) => s.tab);
  const desktop = useIsDesktop();
  useReminders();
  return (
    <>
      {(tab === 'map' || desktop) && <MapChrome />}
      <AnimatePresence>{tab === 'map' && <MapSheet key="sheet" />}</AnimatePresence>
      <AnimatePresence mode="popLayout">{tab !== 'map' && <TabPanel key={tab} tab={tab} />}</AnimatePresence>
      <TabBar />
    </>
  );
}

export default function App() {
  useApplyTheme();
  const phase = useStore((s) => s.introPhase);
  const tab = useStore((s) => s.tab);
  const desktop = useIsDesktop();
  const sheetVisible = useSheetVisible();
  const [vh, setVh] = useState(() => window.innerHeight);
  useEffect(() => {
    const on = () => setVh(window.innerHeight);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  const viewOffset =
    phase === 'intro'
      ? { x: 0, y: 0 }
      : desktop
        ? { x: (420 + 12) / 2, y: 0 }
        : tab === 'map'
          ? { x: 0, y: Math.min(sheetVisible, vh * 0.6) / 2 - 30 }
          : { x: 0, y: 0 };

  return (
    <div className="app">
      <CampusScene viewOffset={viewOffset} layout={{ desktop, sheet: tab === 'map' ? sheetVisible : 0 }} />
      <AnimatePresence>{phase === 'intro' || phase === 'flying' ? <Intro key="intro" /> : null}</AnimatePresence>
      {phase !== 'intro' && <Shell />}
      <Toasts />
    </div>
  );
}
