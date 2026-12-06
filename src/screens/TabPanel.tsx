import type { ComponentType } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore, type Tab, type PageRoute } from '../lib/store';
import { Page } from '../components/ui';
import { TimetableScreen, ImportPage, SessionPage } from './timetable/TimetableScreen';
import { FoodScreen, OutletPage, NearbyPage } from './food/FoodScreen';
import { CommunityScreen, PostPage, BoardPage, ClubPage, ClubsPage, ComposePage } from './community/CommunityScreen';
import { MoreScreen } from './more/MoreScreen';
import { NewsPage, ArticlePage } from './more/News';
import { AlertsPage, AlertPage } from './more/Alerts';
import { LecturersPage, LecturerPage } from './more/Lecturers';
import { ShuttlePage, GpaPage, EmergencyPage, DirectoryPage, EventsPage, SettingsPage, SavedPage, AboutPage } from './more/Tools';

const ROOTS: Record<Exclude<Tab, 'map'>, ComponentType> = {
  timetable: TimetableScreen,
  food: FoodScreen,
  community: CommunityScreen,
  more: MoreScreen,
};

function renderPage(tab: Tab, r: PageRoute) {
  const p = (r.params ?? {}) as Record<string, string>;
  switch (`${tab}:${r.name}`) {
    case 'timetable:import': return <ImportPage />;
    case 'timetable:session': return <SessionPage id={p.id} />;
    case 'food:outlet': return <OutletPage id={p.id} />;
    case 'food:nearby': return <NearbyPage />;
    case 'community:post': return <PostPage id={p.id} />;
    case 'community:board': return <BoardPage id={p.id} />;
    case 'community:club': return <ClubPage id={p.id} />;
    case 'community:clubs': return <ClubsPage />;
    case 'community:compose': return <ComposePage board={p.board} />;
    case 'more:news': return <NewsPage />;
    case 'more:article': return <ArticlePage id={p.id} />;
    case 'more:alerts': return <AlertsPage />;
    case 'more:alert': return <AlertPage id={p.id} />;
    case 'more:lecturers': return <LecturersPage />;
    case 'more:lecturer': return <LecturerPage id={p.id} />;
    case 'more:shuttle': return <ShuttlePage />;
    case 'more:gpa': return <GpaPage />;
    case 'more:emergency': return <EmergencyPage />;
    case 'more:directory': return <DirectoryPage />;
    case 'more:events': return <EventsPage />;
    case 'more:settings': return <SettingsPage />;
    case 'more:saved': return <SavedPage />;
    case 'more:about': return <AboutPage />;
    default: return <div className="empty">Page not found</div>;
  }
}

export function TabPanel({ tab }: { tab: Exclude<Tab, 'map'> }) {
  const stack = useStore((s) => s.stacks[tab]);
  const Root = ROOTS[tab];
  return (
    <motion.section
      className="panel"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 24 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      aria-label={tab}
    >
      <div className="panel-scroll"><Root /></div>
      <AnimatePresence>
        {stack.map((r, i) => (
          <Page key={`${i}-${r.name}-${JSON.stringify(r.params ?? {})}`}>{renderPage(tab, r)}</Page>
        ))}
      </AnimatePresence>
    </motion.section>
  );
}
