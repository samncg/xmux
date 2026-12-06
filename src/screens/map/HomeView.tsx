import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CalendarPlus, Navigation, HardHat, ChevronRight, Utensils, BookOpen, Bus, Newspaper, Star, Users, Siren, MapPinned, CloudRain,
} from 'lucide-react';
import { useStore } from '../../lib/store';
import { nextClass } from '../../lib/timetable';
import { getPlace } from '../../data/places';
import { OUTLETS, crowdAt, crowdLabel } from '../../data/food';
import { ALERTS, alertActive } from '../../data/alerts';
import { NEWS } from '../../data/news';
import { CLUBS } from '../../data/community';
import { SHUTTLES, nextDepartures } from '../../data/shuttle';
import { openState, fmtClock, relTime, DAY_LONG, fmtWalk } from '../../lib/time';
import { openAlerts, openArticle, openOutlet, openMore, openTimetableImport, openClub } from '../../lib/nav';
import { useWeather, weatherLabel } from '../../lib/location';
import { quickWalk } from '../../lib/routing';
import { Meter, SectionHead, Code } from '../../components/ui';
import { NewsArt } from '../more/NewsArt';

function useNow(ms = 30000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

const hhmm = (t: number) => { const d = new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };

function NextClassCard() {
  const timetable = useStore((s) => s.timetable);
  const settings = useStore((s) => s.settings);
  const user = useStore((s) => s.userPos);
  const openDirections = useStore((s) => s.openDirections);
  const now = useNow();
  const next = nextClass(timetable, now);

  if (!timetable.length) {
    return (
      <button className="card pad tap row" style={{ gap: 12 }} onClick={openTimetableImport}>
        <span className="icon-tile"><CalendarPlus /></span>
        <span className="grow">
          <b style={{ fontWeight: 500 }}>Import your timetable</b>
          <div className="small muted">Reminders before class, with the room and the walk there</div>
        </span>
        <ChevronRight size={18} color="var(--ink-3)" />
      </button>
    );
  }
  if (!next) return <div className="card pad small muted">No classes in the next 7 days</div>;

  const s = next.session;
  const place = getPlace(s.placeId);
  const from = user?.onCampus ? user.pos : getPlace(settings.homePlaceId)?.pos;
  const walk = place && from ? quickWalk(from, place.pos, settings.walkSpeed) : null;
  const leaveIn = walk ? next.minutesUntil - Math.ceil(walk.duration / 60) - 3 : null;
  const sameDay = next.startsAt.toDateString() === now.toDateString();
  const soon = !next.ongoing && next.minutesUntil < 30;
  const when = next.ongoing
    ? `Until ${fmtClock(s.end)}`
    : next.minutesUntil < 60
      ? `In ${next.minutesUntil} min`
      : sameDay ? `Today ${fmtClock(s.start)}` : `${DAY_LONG[next.startsAt.getDay()]} ${fmtClock(s.start)}`;

  return (
    <div className={`card pad${next.ongoing || soon ? ' class-card now' : ''}`} style={{ display: 'block' }}>
      <div className="row between small">
        <span className="muted">{next.ongoing ? 'In class now' : 'Next class'}</span>
        <span className="num" style={{ color: soon ? 'var(--accent-ink)' : 'var(--ink-2)' }}>{when}</span>
      </div>
      <div className="row" style={{ marginTop: 8, gap: 8 }}>
        <Code>{s.code}</Code>
        <span className="ellipsis" style={{ fontSize: 17, fontWeight: 500 }}>{s.title}</span>
      </div>
      <div className="row small muted" style={{ marginTop: 8, gap: 8 }}>
        {s.location ? <Code>{s.location}</Code> : <span>No room set</span>}
        <span className="ellipsis">{s.type}{place ? ` · ${place.name}` : ''}</span>
      </div>
      {place && (
        <div className="row" style={{ marginTop: 16, gap: 12 }}>
          <button className="btn primary small" onClick={() => openDirections(place.id, user?.onCampus ? 'me' : settings.homePlaceId)}>
            <Navigation size={16} /> Directions
          </button>
          {walk && (
            <span className="small muted">
              {fmtWalk(walk.duration)} walk{leaveIn !== null && !next.ongoing && leaveIn < 90 ? (leaveIn <= 0 ? ' · leave now' : ` · leave in ${leaveIn} min`) : ''}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function RainHint() {
  const w = useWeather();
  const sheltered = useStore((s) => s.settings.sheltered);
  const update = useStore((s) => s.updateSettings);
  if (!w?.rainNext || sheltered) return null;
  return (
    <div className="banner info" style={{ alignItems: 'center' }}>
      <CloudRain size={18} />
      <span className="grow">{weatherLabel(w.code)} · {w.rainNext.prob}% chance of rain around {fmtClock(w.rainNext.hour)}. Prefer covered walkways?</span>
      <button className="btn small" onClick={() => update({ sheltered: true })}>Turn on</button>
    </div>
  );
}

const QUICK = [
  { label: 'Food', Icon: Utensils, run: () => useStore.getState().setTab('food') },
  { label: 'Library', Icon: BookOpen, run: () => useStore.getState().openPlace('library') },
  { label: 'Shuttle', Icon: Bus, run: () => openMore('shuttle') },
  { label: 'News', Icon: Newspaper, run: () => openMore('news') },
  { label: 'Lecturers', Icon: Star, run: () => openMore('lecturers') },
  { label: 'Clubs', Icon: Users, run: () => useStore.setState((s) => ({ tab: 'community', stacks: { ...s.stacks, community: [{ name: 'clubs' }] } })) },
  { label: 'Directory', Icon: MapPinned, run: () => openMore('directory') },
  { label: 'Emergency', Icon: Siren, run: () => openMore('emergency') },
];

export function HomeView() {
  const now = useNow(60000);
  const active = ALERTS.filter((a) => alertActive(a));
  const construction = active.filter((a) => a.kind === 'construction');
  const blocking = active.filter((a) => a.blocksPaths);
  const food = OUTLETS.map((o) => ({ o, st: openState(o.hours, now), crowd: crowdAt(o.kind, now) })).sort((a, b) => Number(b.st.open) - Number(a.st.open));
  const anyOpen = food.some((f) => f.st.open);
  const erl = SHUTTLES[0];
  const dep = nextDepartures(erl, 'departures', now, 1)[0];
  const upcomingEvents = CLUBS.flatMap((c) => c.events.map((e) => ({ c, e }))).filter(({ e }) => e.end > now.getTime()).sort((a, b) => a.e.at - b.e.at).slice(0, 4);

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
      <div style={{ padding: '4px 20px 16px' }}>
        <h1 className="display" style={{ fontSize: 28, lineHeight: 1.15 }}>
          {now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
        </h1>
      </div>
      <div className="col" style={{ padding: '0 16px', gap: 8 }}>
        <NextClassCard />
        {construction.length > 0 && (
          <button className="card pad tap row" style={{ gap: 12 }} onClick={openAlerts}>
            <span className="icon-tile"><HardHat /></span>
            <span className="grow">
              <b style={{ fontWeight: 500 }}>{construction.length} construction {construction.length === 1 ? 'zone' : 'zones'}</b>
              <div className="small muted">{blocking.length ? `${blocking.length} path${blocking.length > 1 ? 's' : ''} closed, directions route around ${blocking.length > 1 ? 'them' : 'it'}` : 'No paths closed'}</div>
            </span>
            {blocking.length > 0 && <span className="tag warn">Detours</span>}
            <ChevronRight size={18} color="var(--ink-3)" />
          </button>
        )}
        <RainHint />
      </div>

      <div className="grid-4" style={{ padding: '16px 12px 0' }}>
        {QUICK.map(({ label, Icon, run }) => (
          <button key={label} className="quick" onClick={run}>
            <span className="icon-tile"><Icon /></span>
            {label}
          </button>
        ))}
      </div>

      <SectionHead title={anyOpen ? 'Open now' : 'Food on campus'} action={{ label: 'All food', onClick: () => useStore.getState().setTab('food') }} />
      <div className="scroll-x">
        {food.slice(0, 6).map(({ o, st, crowd }) => (
          <button key={o.id} className="card tap pad" style={{ width: 200 }} onClick={() => openOutlet(o.id)}>
            <div className="ellipsis" style={{ fontWeight: 500 }}>{o.name}</div>
            <div className="row tiny muted" style={{ marginTop: 4, gap: 6 }}>
              <span className={`status-dot ${st.open ? 'open' : 'closed'}`} />
              <span className="ellipsis">{st.label}</span>
            </div>
            <div style={{ marginTop: 12 }}>
              {st.open ? (
                <>
                  <Meter value={crowd} />
                  <div className="tiny faint" style={{ marginTop: 4 }}>{crowdLabel(crowd)}, estimated</div>
                </>
              ) : (
                <div className="tiny faint">{o.where}</div>
              )}
            </div>
          </button>
        ))}
      </div>

      {dep && (
        <>
          <SectionHead title="Shuttle" action={{ label: 'Timetable', onClick: () => openMore('shuttle') }} />
          <div style={{ padding: '0 16px' }}>
            <button className="card pad tap row" onClick={() => openMore('shuttle')} style={{ gap: 12 }}>
              <span className="icon-tile"><Bus /></span>
              <span className="grow">
                <b style={{ fontWeight: 500 }}>{erl.name}</b>
                <div className="small muted">From {erl.from} at {fmtClock(dep.time)}</div>
              </span>
              {dep.inMin < 60
                ? <span className="num" style={{ fontSize: 18, fontWeight: 500 }}>{dep.inMin}<span className="tiny muted"> min</span></span>
                : <span className="small muted num" style={{ whiteSpace: 'nowrap' }}>in {fmtWalk(dep.inMin * 60)}</span>}
            </button>
          </div>
        </>
      )}

      <SectionHead title="Campus news" action={{ label: 'See all', onClick: () => openMore('news') }} />
      <div className="list" style={{ paddingTop: 0 }}>
        {NEWS.slice(0, 2).map((n) => (
          <button key={n.id} className="card tap row" style={{ padding: 8, gap: 12 }} onClick={() => openArticle(n.id)}>
            <div style={{ width: 64, height: 64, borderRadius: 8, overflow: 'hidden', flex: 'none', position: 'relative' }}><NewsArt art={n.art} /></div>
            <span className="grow" style={{ minWidth: 0 }}>
              <div className="tiny faint">{n.category} · {relTime(n.date)}</div>
              <div style={{ fontWeight: 500, lineHeight: 1.3, marginTop: 2 }}>{n.title}</div>
            </span>
          </button>
        ))}
      </div>

      <SectionHead title="Happening soon" action={{ label: 'Events', onClick: () => openMore('events') }} />
      <div className="scroll-x">
        {upcomingEvents.map(({ c, e }) => (
          <button key={e.id} className="card tap pad" style={{ width: 224 }} onClick={() => openClub(c.id)}>
            <div className="tiny faint num">
              {new Date(e.at).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })} · {fmtClock(hhmm(e.at))}
            </div>
            <div style={{ fontWeight: 500, marginTop: 4 }}>{e.title}</div>
            <div className="tiny muted ellipsis" style={{ marginTop: 2 }}>{c.name} · {getPlace(e.placeId)?.name}</div>
          </button>
        ))}
      </div>
      <p className="tiny faint" style={{ padding: '24px 20px 8px', lineHeight: 1.5 }}>
        Unofficial student app, not affiliated with Xiamen University Malaysia. Map data © OpenStreetMap contributors (ODbL).
        Items marked sample are placeholder content.
      </p>
    </motion.div>
  );
}
