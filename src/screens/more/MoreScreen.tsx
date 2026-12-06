import { Newspaper, HardHat, Star, Bus, Calculator, Siren, MapPinned, CalendarHeart, Settings, Bookmark, Info, ChevronRight } from 'lucide-react';
import { useStore } from '../../lib/store';
import { ALERTS, alertActive } from '../../data/alerts';
import { NEWS } from '../../data/news';
import { RoofMark } from '../../components/Intro';

const ITEMS = [
  { name: 'news', label: 'Uni news', sub: 'Announcements, campus life, research', Icon: Newspaper },
  { name: 'alerts', label: 'Construction & notices', sub: 'Closures, works and maintenance', Icon: HardHat },
  { name: 'lecturers', label: 'Lecturer ratings', sub: 'Reviews from students', Icon: Star },
  { name: 'events', label: 'Events calendar', sub: 'Club events and campus happenings', Icon: CalendarHeart },
  { name: 'shuttle', label: 'Shuttle bus', sub: 'Next departures from campus', Icon: Bus },
  { name: 'directory', label: 'Building directory', sub: 'Every building and what’s inside', Icon: MapPinned },
  { name: 'gpa', label: 'GPA calculator', sub: 'Plan your semester grades', Icon: Calculator },
  { name: 'saved', label: 'Saved places', sub: 'Your bookmarked spots', Icon: Bookmark },
  { name: 'emergency', label: 'Emergency & help', sub: 'Who to call, where to go', Icon: Siren },
  { name: 'settings', label: 'Settings', sub: 'Theme, walking speed, reminders', Icon: Settings },
  { name: 'about', label: 'About XMUX', sub: 'Data sources and credits', Icon: Info },
];

export function MoreScreen() {
  const push = useStore((s) => s.push);
  const seen = useStore((s) => s.seenAlerts);
  const read = useStore((s) => s.readNews);
  const unseenAlerts = ALERTS.filter((a) => alertActive(a) && !seen[a.id]).length;
  const unreadNews = NEWS.filter((n) => !read[n.id]).length;
  return (
    <div>
      <div className="page-title">
        <h1>More</h1>
        <p>Everything else for campus life</p>
      </div>
      <div className="list">
        {ITEMS.map(({ name: n, label, sub, Icon }) => {
          const badge = n === 'alerts' ? unseenAlerts : n === 'news' ? unreadNews : 0;
          return (
            <button key={n} className="card tap list-item" onClick={() => push('more', { name: n })}>
              <span className="icon-tile"><Icon size={20} /></span>
              <span className="grow"><b>{label}</b><div className="tiny muted">{sub}</div></span>
              {badge > 0 && <span className="tiny num" style={{ color: 'var(--accent-ink)' }}>{badge} new</span>}
              <ChevronRight size={17} color="var(--ink-3)" />
            </button>
          );
        })}
      </div>
      <div className="row tiny faint" style={{ padding: '8px 20px 24px', gap: 8 }}>
        <RoofMark color="var(--ink-3)" />
        <span>XMUX, an unofficial student app. Not affiliated with Xiamen University Malaysia</span>
      </div>
    </div>
  );
}
