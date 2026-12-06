import { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, LocateFixed, Navigation2, Home, Layers, CloudRain, Sun, Cloud, Moon, Clock, Utensils } from 'lucide-react';
import { useStore } from '../../lib/store';
import { searchPlaces, CATEGORY_INFO, PLACES } from '../../data/places';
import { Code, Switch } from '../../components/ui';
import { OUTLETS } from '../../data/food';
import { CATEGORY_ICON } from '../../components/icons';
import { useCamInfo } from '../../three/CameraRig';
import { locate, useWeather, weatherLabel } from '../../lib/location';
import { fmtClock } from '../../lib/time';

function WeatherChip() {
  const w = useWeather();
  if (!w) return null;
  const Icon = w.code >= 51 ? CloudRain : w.code >= 2 ? Cloud : w.isDay ? Sun : Moon;
  return (
    <div className="weather-chip" title={`${weatherLabel(w.code)}${w.rainNext ? ` · rain likely around ${fmtClock(w.rainNext.hour)}` : ''}`}>
      <Icon size={18} color="var(--ink-2)" />
      {w.temp}°
      {w.rainNext && <span className="small muted">· rain {fmtClock(w.rainNext.hour)}</span>}
    </div>
  );
}

export function MapChrome() {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const open = useStore((s) => s.searchOpen);
  const setOpen = useStore((s) => s.setSearchOpen);
  const openPlace = useStore((s) => s.openPlace);
  const recent = useStore((s) => s.recentSearches);
  const addRecent = useStore((s) => s.addRecentSearch);
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const azimuth = useCamInfo((s) => s.azimuth);
  const [layersOpen, setLayersOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const places = searchPlaces(q, 8).map((p) => ({ id: p.id, title: p.name, sub: `${CATEGORY_INFO[p.category].label}${p.nameZh ? ` · ${p.nameZh}` : ''}`, category: p.category, placeId: p.id, food: false, code: p.code }));
    const s = q.trim().toLowerCase();
    const outlets = s
      ? OUTLETS.filter((o) => o.name.toLowerCase().includes(s) || o.stalls.some((st) => st.name.toLowerCase().includes(s) || st.cuisine.toLowerCase().includes(s)))
          .slice(0, 4)
          .map((o) => ({ id: o.id, title: o.name, sub: `Food · ${o.where}`, category: 'food' as const, placeId: o.placeId, food: true, code: undefined as string | undefined }))
      : [];
    return [...places, ...outlets.filter((o) => !places.some((p) => p.title === o.title))].slice(0, 10);
  }, [q]);

  const choose = (placeId: string, label: string) => {
    addRecent(label);
    setQ('');
    setOpen(false);
    input.current?.blur();
    openPlace(placeId);
  };

  const quickPicks = ['A3', 'Library', 'Canteen D6', 'LY3 Canteen', 'B1', 'Furong Lake'];

  return (
    <motion.div className="chrome-top" initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 1.6, duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
      <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
        <div className="searchbar" role="search">
          <Search size={18} color="var(--ink-3)" />
          <input
            ref={input}
            value={q}
            placeholder="Search"
            aria-label="Search the campus"
            onFocus={() => setOpen(true)}
            onChange={(e) => { setQ(e.target.value); setActive(0); setOpen(true); }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
              if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
              if (e.key === 'Enter' && results[active]) choose(results[active].placeId, results[active].title);
              if (e.key === 'Escape') { setOpen(false); input.current?.blur(); }
            }}
          />
          {(q || open) && (
            <button className="icon-btn" onClick={() => { setQ(''); setOpen(false); }} aria-label="Close search"><X size={18} /></button>
          )}
        </div>
        <AnimatePresence>
          {open && (
            <motion.div className="search-results" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.16 }}>
              {q.trim() === '' ? (
                <>
                  {recent.length > 0 && (
                    <>
                      <div className="tiny faint" style={{ padding: '8px 8px 4px' }}>Recent</div>
                      {recent.map((r) => {
                        const p = searchPlaces(r, 1)[0];
                        return p ? (
                          <button key={r} className="item" onClick={() => choose(p.id, r)}>
                            <Clock size={16} color="var(--ink-3)" /> <span className="grow ellipsis">{r}</span>
                          </button>
                        ) : null;
                      })}
                    </>
                  )}
                  <div className="tiny faint" style={{ padding: '8px 8px 4px' }}>Popular</div>
                  <div className="row wrap" style={{ padding: '4px 8px 8px' }}>
                    {quickPicks.map((k) => {
                      const p = searchPlaces(k, 1)[0];
                      return p ? <button key={k} className="chip" onClick={() => choose(p.id, k)}>{k}</button> : null;
                    })}
                  </div>
                </>
              ) : results.length ? (
                results.map((r, i) => {
                  const Icon = r.food ? Utensils : CATEGORY_ICON[r.category];
                  return (
                    <button key={r.id} className="item" data-active={i === active} onMouseEnter={() => setActive(i)} onClick={() => choose(r.placeId, r.title)}>
                      <span className="icon-tile sm"><Icon /></span>
                      <span className="grow" style={{ minWidth: 0 }}>
                        <div className="row" style={{ gap: 6 }}>
                          {r.code && <Code>{r.code}</Code>}
                          <span className="ellipsis" style={{ fontWeight: 500 }}>{r.title}</span>
                        </div>
                        <div className="tiny muted ellipsis">{r.sub}</div>
                      </span>
                    </button>
                  );
                })
              ) : (
                <div className="small muted" style={{ padding: 14 }}>No match for “{q}”. Try a building code like <Code>A4</Code> or <Code>LY3</Code></div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <WeatherChip />

      <div className="map-tools" style={{ position: 'fixed' }}>
        <button className="icon-btn solid" onClick={() => useStore.getState().cameraNorth()} aria-label="Point north" title="Point north">
          <Navigation2 size={18} style={{ transform: `rotate(${(-azimuth * 180) / Math.PI}deg)` }} fill="var(--accent)" color="var(--accent)" />
        </button>
        <button className="icon-btn solid" onClick={() => { useStore.getState().cameraHome(); }} aria-label="Whole campus" title="Whole campus"><Home size={18} /></button>
        <button
          className="icon-btn solid"
          onClick={() =>
            locate((ok, msg) => {
              const s = useStore.getState();
              if (!ok || msg) s.toast({ text: msg ?? 'Location unavailable' });
              if (s.userPos?.onCampus) s.flyTo(s.userPos.pos, 300);
            })
          }
          aria-label="Show my location"
          title="My location"
        >
          <LocateFixed size={18} />
        </button>
        <div style={{ position: 'relative' }}>
          <button className={`icon-btn solid${layersOpen ? ' active' : ''}`} onClick={() => setLayersOpen((o) => !o)} aria-label="Map layers" aria-expanded={layersOpen} title="Layers"><Layers size={18} /></button>
          <AnimatePresence>
            {layersOpen && (
              <motion.div
                className="card pad col"
                style={{ position: 'absolute', right: 48, top: 0, width: 232, gap: 4, padding: '8px 16px', boxShadow: 'var(--shadow-3)' }}
                initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 6 }} transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              >
                {([
                  ['Building labels', settings.labels, (v: boolean) => update({ labels: v })],
                  ['Construction zones', settings.showConstruction, (v: boolean) => update({ showConstruction: v })],
                  ['Night map', settings.theme === 'dark', (v: boolean) => update({ theme: v ? 'dark' : 'light' })],
                  ['High detail', settings.quality === 'high', (v: boolean) => update({ quality: v ? 'high' : 'low' })],
                ] as const).map(([label, on, set]) => (
                  <div key={label} className="row between small" style={{ height: 36 }}>
                    {label}
                    <Switch on={on} onChange={set} label={label} />
                  </div>
                ))}
                <div className="tiny faint" style={{ padding: '4px 0' }}>{PLACES.filter((p) => p.listed).length} places · OpenStreetMap footprints</div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
