import { Fragment } from 'react';
import { motion } from 'framer-motion';
import { X, Navigation, Bookmark, BookmarkCheck, Clock, Layers, HardHat, ChevronRight, CalendarDays, Users, Footprints, Utensils } from 'lucide-react';
import { useStore } from '../../lib/store';
import { getPlace, PLACES, CATEGORY_INFO } from '../../data/places';
import { OUTLETS, halalLabel, crowdAt, crowdLabel } from '../../data/food';
import { ALERTS, alertActive, alertUpcoming } from '../../data/alerts';
import { CLUBS } from '../../data/community';
import { dist } from '../../data/campus';
import { CATEGORY_ICON } from '../../components/icons';
import { openState, hoursLines, fmtClock, fmtDist, fmtWalk, DAY_SHORT, fmtDate } from '../../lib/time';
import { quickWalk } from '../../lib/routing';
import { openAlert, openOutlet, openClub } from '../../lib/nav';
import { Code } from '../../components/ui';

export function PlaceView({ id }: { id: string }) {
  const place = getPlace(id);
  const close = useStore((s) => s.closeMapView);
  const favs = useStore((s) => s.favourites);
  const toggleFav = useStore((s) => s.toggleFavourite);
  const openDirections = useStore((s) => s.openDirections);
  const openPlace = useStore((s) => s.openPlace);
  const timetable = useStore((s) => s.timetable);
  const user = useStore((s) => s.userPos);
  const settings = useStore((s) => s.settings);
  if (!place) return null;

  const info = CATEGORY_INFO[place.category];
  const Icon = CATEGORY_ICON[place.category];
  const st = openState(place.hours);
  const outlets = OUTLETS.filter((o) => o.placeId === place.id || (place.parent && o.placeId === place.parent));
  const alerts = ALERTS.filter((a) => a.placeId === place.id && (alertActive(a) || alertUpcoming(a)));
  const classes = timetable.filter((s) => s.placeId === place.id || (place.parent && s.placeId === place.parent));
  const clubs = CLUBS.filter((c) => c.placeId === place.id);
  const children = PLACES.filter((p) => p.parent === place.id);
  const nearby = PLACES.filter((p) => p.id !== place.id && p.listed && p.category !== 'offcampus' && p.parent !== place.id)
    .map((p) => ({ p, d: dist(p.pos, place.pos) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 4);
  const from = user?.onCampus ? user.pos : getPlace(settings.homePlaceId)?.pos;
  const walk = from ? quickWalk(from, place.pos, settings.walkSpeed) : null;
  const fav = favs.includes(place.id);

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <div className="row" style={{ padding: '2px 16px 0 20px', alignItems: 'flex-start', gap: 12 }}>
        <span className="icon-tile lg"><Icon size={24} /></span>
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="row small muted" style={{ gap: 8 }}>
            {place.code && <Code>{place.code}</Code>}
            <span>{info.label}</span>
          </div>
          <h2 className="display" style={{ fontSize: 24, lineHeight: 1.2, marginTop: 4 }}>{place.name}</h2>
          {place.nameZh && <div className="small muted" lang="zh">{place.nameZh}</div>}
        </div>
        <button className="icon-btn" onClick={close} aria-label="Close"><X size={20} /></button>
      </div>

      <div className="row wrap" style={{ padding: '10px 20px 4px', gap: 6 }}>
        {st.known && <span className={`tag ${st.open ? 'green' : 'danger'}`}><Clock size={12} /> {st.label}</span>}
        {place.floors && <span className="tag"><Layers size={12} /> {place.floors} floors</span>}
        {walk && <span className="tag lake"><Footprints size={12} /> {fmtWalk(walk.duration)} from {user?.onCampus ? 'you' : getPlace(settings.homePlaceId)?.code ?? 'home'}</span>}
      </div>

      <div className="row" style={{ padding: '10px 16px', gap: 8 }}>
        <button className="btn primary grow" onClick={() => openDirections(place.id, user?.onCampus ? 'me' : settings.homePlaceId === place.id ? 'a3' : settings.homePlaceId)}>
          <Navigation size={17} /> Directions
        </button>
        <button className="btn" onClick={() => toggleFav(place.id)} aria-pressed={fav}>
          {fav ? <BookmarkCheck size={18} color="var(--accent-ink)" /> : <Bookmark size={18} />} {fav ? 'Saved' : 'Save'}
        </button>
      </div>

      {place.description && <p style={{ padding: '6px 20px 4px', color: 'var(--ink-2)' }}>{place.description}</p>}

      {alerts.map((a) => (
        <div key={a.id} style={{ padding: '8px 16px 0' }}>
          <button className="banner warn tap" style={{ width: '100%', textAlign: 'left' }} onClick={() => openAlert(a.id)}>
            <HardHat size={18} style={{ flex: 'none' }} />
            <span className="grow">
              <b>{a.title}</b>
              <div className="tiny">{alertActive(a) ? `Until ${fmtDate(a.end)}` : `From ${fmtDate(a.start)}`}{a.blocksPaths ? ' · paths closed, routes adjusted' : ''}</div>
            </span>
            <ChevronRight size={16} />
          </button>
        </div>
      ))}

      {place.facilities && place.facilities.length > 0 && (
        <div className="row wrap" style={{ padding: '12px 20px 4px', gap: 6 }}>
          {place.facilities.map((f) => <span key={f} className="chip" style={{ height: 28, fontSize: 12.5 }}>{f}</span>)}
        </div>
      )}

      {outlets.length > 0 && (
        <>
          <div className="section-h"><h2>Food here</h2></div>
          <div className="list" style={{ paddingTop: 0 }}>
            {outlets.map((o) => {
              const os = openState(o.hours);
              const c = crowdAt(o.kind);
              return (
                <button key={o.id} className="card tap list-item" onClick={() => openOutlet(o.id)}>
                  <span className="icon-tile"><Utensils size={19} /></span>
                  <span className="grow" style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 500 }}>{o.name}</div>
                    <div className="tiny muted ellipsis">{os.label} · {halalLabel[o.halal]}{os.open ? ` · ${crowdLabel(c)}` : ''}</div>
                  </span>
                  <ChevronRight size={17} color="var(--ink-3)" />
                </button>
              );
            })}
          </div>
        </>
      )}

      {children.length > 0 && (
        <>
          <div className="section-h"><h2>Inside</h2></div>
          <div className="list" style={{ paddingTop: 0 }}>
            {children.map((c) => (
              <button key={c.id} className="card tap list-item" onClick={() => openPlace(c.id)}>
                <span className="grow"><b>{c.name}</b><div className="tiny muted">{openState(c.hours).label}</div></span>
                <ChevronRight size={17} color="var(--ink-3)" />
              </button>
            ))}
          </div>
        </>
      )}

      {classes.length > 0 && (
        <>
          <div className="section-h"><h2>Your classes here</h2></div>
          <div className="list" style={{ paddingTop: 0 }}>
            {classes.map((s) => (
              <div key={s.id} className="card list-item">
                <span className="icon-tile"><CalendarDays size={18} /></span>
                <span className="grow"><Code>{s.code}</Code> {s.type}<div className="tiny muted">{DAY_SHORT[s.day]} {fmtClock(s.start)} · {s.location}</div></span>
              </div>
            ))}
          </div>
        </>
      )}

      {clubs.length > 0 && (
        <>
          <div className="section-h"><h2>Clubs that meet here</h2></div>
          <div className="list" style={{ paddingTop: 0 }}>
            {clubs.map((c) => (
              <button key={c.id} className="card tap list-item" onClick={() => openClub(c.id)}>
                <span className="icon-tile"><Users size={18} /></span>
                <span className="grow"><b>{c.name}</b><div className="tiny muted">{c.meets}</div></span>
                <ChevronRight size={17} color="var(--ink-3)" />
              </button>
            ))}
          </div>
        </>
      )}

      {place.hours && place.hours.length > 0 && (
        <>
          <div className="section-h"><h2>Hours</h2></div>
          <dl className="kv" style={{ padding: '0 20px 6px' }}>
            {hoursLines(place.hours).map((l) => (<Fragment key={l.days}><dt>{l.days}</dt><dd>{l.time}</dd></Fragment>))}
          </dl>
          <p className="tiny faint" style={{ padding: '0 20px' }}>Typical hours. Check notices on public holidays and semester breaks.</p>
        </>
      )}

      <div className="section-h"><h2>Nearby</h2></div>
      <div className="list" style={{ paddingTop: 0 }}>
        {nearby.map(({ p, d }) => {
          const I = CATEGORY_ICON[p.category];
          return (
            <button key={p.id} className="card tap list-item" onClick={() => openPlace(p.id)}>
              <span className="icon-tile sm"><I size={17} /></span>
              <span className="grow ellipsis" style={{ fontWeight: 500 }}>{p.name}</span>
              <span className="tiny muted">{fmtDist(d)}</span>
            </button>
          );
        })}
      </div>
    </motion.div>
  );
}
