import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  X, ArrowUpDown, Umbrella, Accessibility, HardHat, ArrowUp, CornerUpLeft, CornerUpRight, ArrowUpLeft, ArrowUpRight, MapPin, Footprints, Play, LocateFixed,
} from 'lucide-react';
import { useStore } from '../../lib/store';
import { getPlace, PLACES, CATEGORY_INFO } from '../../data/places';
import { activeZones } from '../../data/alerts';
import { findRoute, type Endpoint, type RouteStep } from '../../lib/routing';
import { fmtDist, fmtWalk } from '../../lib/time';
import { locate } from '../../lib/location';

const STEP_ICON: Record<RouteStep['kind'], typeof ArrowUp> = {
  start: Footprints, left: CornerUpLeft, right: CornerUpRight, 'slight-left': ArrowUpLeft, 'slight-right': ArrowUpRight, straight: ArrowUp, arrive: MapPin,
};

const PICKABLE = PLACES.filter((p) => p.listed).sort((a, b) => a.name.localeCompare(b.name));

function PlaceSelect({ value, onChange, includeMe, label }: { value: string; onChange: (v: string) => void; includeMe?: boolean; label: string }) {
  return (
    <select className="select" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} style={{ border: 0, padding: '8px 4px', background: 'transparent', fontWeight: 500 }}>
      {includeMe && <option value="me">My location</option>}
      {Object.entries(CATEGORY_INFO).map(([cat, info]) => {
        const items = PICKABLE.filter((p) => p.category === cat);
        if (!items.length) return null;
        return (
          <optgroup key={cat} label={info.label}>
            {items.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </optgroup>
        );
      })}
    </select>
  );
}

export function DirectionsView({ toId, fromId }: { toId: string; fromId?: string | 'me' }) {
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const user = useStore((s) => s.userPos);
  const setRoute = useStore((s) => s.setRoute);
  const close = useStore((s) => s.closeMapView);
  const fit = useStore((s) => s.fit);
  const setSnap = useStore((s) => s.setSheetSnap);
  const [from, setFrom] = useState<string>(fromId ?? (user?.onCampus ? 'me' : settings.homePlaceId));
  const [to, setTo] = useState<string>(toId);
  const [locMsg, setLocMsg] = useState<string | null>(null);

  useEffect(() => {
    if (from === 'me' && !user) locate((ok, msg) => { if (!ok || msg) setLocMsg(msg ?? 'Location unavailable'); });
  }, [from, user]);

  const endpoints = useMemo(() => {
    const toPlace = getPlace(to);
    if (!toPlace) return null;
    let start: Endpoint | null = null;
    if (from === 'me') {
      if (user?.onCampus) start = { label: 'your location', pos: user.pos };
      else {
        const home = getPlace(settings.homePlaceId);
        if (home) start = { label: home.code ?? home.name, pos: home.door, placeId: home.id };
      }
    } else {
      const p = getPlace(from);
      if (p) start = { label: p.code ?? p.name, pos: p.door, placeId: p.id };
    }
    if (!start) return null;
    return { start, end: { label: toPlace.code ?? toPlace.name, pos: toPlace.door, placeId: toPlace.id } as Endpoint };
  }, [from, to, user, settings.homePlaceId]);

  const route = useMemo(() => {
    if (!endpoints) return null;
    return findRoute(endpoints.start, endpoints.end, {
      avoidZones: activeZones(),
      sheltered: settings.sheltered,
      stepFree: settings.stepFree,
      speed: settings.walkSpeed,
    });
  }, [endpoints, settings.sheltered, settings.stepFree, settings.walkSpeed]);

  useEffect(() => {
    setRoute(route);
    if (route) fit(route.points);
  }, [route, setRoute, fit]);

  useEffect(() => () => setRoute(null), [setRoute]);

  const arrive = route ? new Date(Date.now() + route.duration * 1000) : null;
  const toPlace = getPlace(to);

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <div className="row between" style={{ padding: '2px 16px 6px 20px' }}>
        <h2 className="display" style={{ fontSize: 24 }}>Walk to {toPlace?.code ?? toPlace?.name}</h2>
        <button className="icon-btn" onClick={close} aria-label="Close directions"><X size={20} /></button>
      </div>

      <div style={{ padding: '0 16px' }}>
        <div className="card" style={{ padding: '4px 8px 4px 14px', display: 'grid', gridTemplateColumns: '14px 1fr 40px', alignItems: 'center', columnGap: 10 }}>
          <span style={{ width: 12, height: 12, borderRadius: 99, border: '3px solid var(--lake)' }} />
          <PlaceSelect value={from} onChange={setFrom} includeMe label="From" />
          <button className="icon-btn" style={{ gridRow: 'span 2' }} aria-label="Swap start and destination" onClick={() => { if (from === 'me') return; setFrom(to); setTo(from); }}>
            <ArrowUpDown size={18} />
          </button>
          <span style={{ width: 12, height: 12, borderRadius: 4, background: 'var(--accent)' }} />
          <PlaceSelect value={to} onChange={setTo} label="To" />
        </div>
        {from === 'me' && (locMsg || (user && !user.onCampus)) && (
          <div className="banner info" style={{ marginTop: 8 }}>
            <LocateFixed size={16} style={{ flex: 'none' }} />
            <span>{locMsg ?? 'You seem to be off campus'} — routing from {getPlace(settings.homePlaceId)?.name ?? 'your home building'} instead.</span>
          </div>
        )}
      </div>

      <div className="row wrap" style={{ padding: '10px 16px 2px', gap: 8 }}>
        <button className="chip" aria-pressed={settings.sheltered} onClick={() => update({ sheltered: !settings.sheltered })}>
          <Umbrella size={14} /> Sheltered
        </button>
        <button className="chip" aria-pressed={settings.stepFree} onClick={() => update({ stepFree: !settings.stepFree })}>
          <Accessibility size={14} /> Step-free
        </button>
      </div>

      {!route ? (
        <div className="empty"><strong>No walking route found</strong><span className="small">Try turning off step-free, or pick another start.</span></div>
      ) : (
        <div style={{ padding: '10px 20px 8px' }}>
          <div className="route-hero">
            <span className="big">{fmtWalk(route.duration)}</span>
            <span className="muted">· {fmtDist(route.distance)}</span>
          </div>
          <div className="small muted" style={{ marginTop: 4 }}>
            Arrive around {arrive!.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
            {route.shelteredShare > 0.05 && ` · ${Math.round(route.shelteredShare * 100)}% along buildings`}
            {route.usesSteps && ' · includes steps'}
          </div>
          {route.avoidedZones > 0 && (
            <div className="banner warn" style={{ marginTop: 10 }}>
              <HardHat size={16} style={{ flex: 'none' }} />
              <span>Avoiding {route.avoidedZones} construction {route.avoidedZones === 1 ? 'zone' : 'zones'} on the way.</span>
            </div>
          )}
          <div className="row" style={{ gap: 8, marginTop: 12 }}>
            <button className="btn primary grow" onClick={() => { setSnap('peek'); fit(route.points); }}>
              <Play size={16} /> Show on map
            </button>
          </div>

          <div className="steps" style={{ marginTop: 18 }}>
            {route.steps.map((s, i) => {
              const Icon = STEP_ICON[s.kind];
              return (
                <div key={i} className={`step${s.kind === 'arrive' ? ' end' : ''}`}>
                  <div className="row" style={{ gap: 8, alignItems: 'flex-start' }}>
                    <Icon size={17} color={s.kind === 'arrive' ? 'var(--accent-ink)' : 'var(--route)'} style={{ flex: 'none', marginTop: 1 }} />
                    <span className="grow">
                      <span style={{ fontWeight: 600 }}>{s.text}</span>
                      {i > 0 && s.distance > 0 && <span className="tiny faint"> · after {fmtDist(s.distance)}</span>}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="tiny faint" style={{ marginTop: 16 }}>
            Walking network from OpenStreetMap. “Sheltered” prefers paths that hug buildings and covered walkways (estimated). Closed paths from construction notices are avoided automatically.
          </p>
        </div>
      )}
    </motion.div>
  );
}
