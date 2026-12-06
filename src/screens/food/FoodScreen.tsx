import { useMemo, useState } from 'react';
import { Search, MapPin, Navigation, Clock, Wallet, Leaf, Flame, Star as StarIcon, ChevronRight, Store, Pencil } from 'lucide-react';
import { useStore } from '../../lib/store';
import { OUTLETS, NEARBY, crowdAt, crowdLabel, halalLabel, priceLabel, type Outlet, type Stall } from '../../data/food';
import { getPlace } from '../../data/places';
import { openState, hoursLines, fmtWalk } from '../../lib/time';
import { quickWalk } from '../../lib/routing';
import { StarInput, Meter, PageHeader, SampleBanner, Empty } from '../../components/ui';

type Filter = 'open' | 'halal' | 'veg' | 'cheap';

function stallScore(st: Stall, mine?: number) {
  const n = st.ratings + (mine ? 1 : 0);
  return { avg: (st.rating * st.ratings + (mine ?? 0)) / n, n };
}
function outletScore(o: Outlet, mine: Record<string, number>) {
  let sum = 0, n = 0;
  for (const st of o.stalls) { const s = stallScore(st, mine[st.id]); sum += s.avg * s.n; n += s.n; }
  return { avg: n ? sum / n : 0, n };
}

function OutletCard({ o }: { o: Outlet }) {
  const push = useStore((s) => s.push);
  const mine = useStore((s) => s.stallRatings);
  const st = openState(o.hours);
  const crowd = crowdAt(o.kind);
  const score = outletScore(o, mine);
  const place = getPlace(o.placeId);
  return (
    <button className="card tap pad" onClick={() => push('food', { name: 'outlet', params: { id: o.id } })}>
      <div className="row between" style={{ alignItems: 'flex-start', gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <div className="display" style={{ fontSize: 20, lineHeight: 1.2 }}>{o.name}</div>
          {o.nameZh && <div className="small muted" lang="zh">{o.nameZh}</div>}
        </div>
        <span className="row tiny muted" style={{ gap: 4, flex: 'none', marginTop: 4 }}><StarIcon size={12} /><span className="num">{score.avg.toFixed(1)}</span></span>
      </div>
      <div className="row small muted" style={{ gap: 6, marginTop: 8 }}>
        <span className={`status-dot ${st.open ? 'open' : 'closed'}`} />
        <span className="ellipsis">{st.label} · {o.where}</span>
      </div>
      <div className="row wrap" style={{ gap: 4, marginTop: 12 }}>
        <span className={`tag ${o.halal === 'certified' ? 'green' : ''}`}>{halalLabel[o.halal]}</span>
        <span className="tag">{priceLabel(o.price)}</span>
        {!o.verified && <span className="tag warn">Unverified</span>}
      </div>
      {st.open && (
        <div className="row" style={{ marginTop: 12, gap: 12 }}>
          <div className="grow"><Meter value={crowd} /></div>
          <span className="tiny muted" style={{ flex: 'none' }}>{crowdLabel(crowd)}, estimated</span>
        </div>
      )}
      {place && <span className="sr-only">in {place.name}</span>}
    </button>
  );
}

export function FoodScreen() {
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState<Set<Filter>>(new Set());
  const push = useStore((s) => s.push);
  const toggle = (f: Filter) => setFilters((s) => { const n = new Set(s); n.has(f) ? n.delete(f) : n.add(f); return n; });

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return OUTLETS.filter((o) => {
      if (filters.has('open') && !openState(o.hours).open) return false;
      if (filters.has('halal') && o.halal !== 'certified' && !o.stalls.some((st) => st.halal)) return false;
      if (filters.has('veg') && !o.stalls.some((st) => st.veg)) return false;
      if (filters.has('cheap') && o.price > 1) return false;
      if (!s) return true;
      return [o.name, o.nameZh ?? '', o.where, ...o.stalls.flatMap((st) => [st.name, st.cuisine, ...st.items.map((i) => i.name)])].join(' ').toLowerCase().includes(s);
    }).sort((a, b) => Number(openState(b.hours).open) - Number(openState(a.hours).open));
  }, [q, filters]);

  const dishes = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    return OUTLETS.flatMap((o) => o.stalls.flatMap((st) => st.items.filter((i) => i.name.toLowerCase().includes(s)).map((i) => ({ o, st, i })))).slice(0, 6);
  }, [q]);

  return (
    <div>
      <div className="page-title">
        <h1>Food</h1>
        <p>Canteens, cafés and what’s open now</p>
      </div>
      <div style={{ padding: '6px 16px' }}>
        <div className="searchbar" style={{ boxShadow: 'none', background: 'var(--surface)' }}>
          <Search size={18} color="var(--ink-3)" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search dishes or stalls" aria-label="Search food" />
        </div>
      </div>
      <div className="chips">
        {([['open', 'Open now'], ['halal', 'Halal'], ['veg', 'Vegetarian options'], ['cheap', 'Under RM 10']] as [Filter, string][]).map(([f, l]) => (
          <button key={f} className="chip" aria-pressed={filters.has(f)} onClick={() => toggle(f)}>{l}</button>
        ))}
      </div>

      {dishes.length > 0 && (
        <div className="list" style={{ paddingBottom: 0 }}>
          {dishes.map(({ o, st, i }) => (
            <button key={`${st.id}-${i.name}`} className="card tap list-item" onClick={() => push('food', { name: 'outlet', params: { id: o.id } })}>
              <span className="grow"><b>{i.name}</b><div className="tiny muted">{st.name} · {o.name}</div></span>
              <span className="num">RM {i.price.toFixed(2)}</span>
            </button>
          ))}
        </div>
      )}

      <div className="list">
        {list.map((o) => <OutletCard key={o.id} o={o} />)}
        {!list.length && <Empty icon={<Search size={24} />} title="Nothing matches">Try removing a filter.</Empty>}
      </div>

      <div className="section-h"><h2>Off campus</h2></div>
      <div style={{ padding: '0 16px 12px' }}>
        <button className="card tap pad row" style={{ gap: 12 }} onClick={() => push('food', { name: 'nearby' })}>
          <span className="icon-tile"><Store size={20} /></span>
          <span className="grow"><b>Bell Avenue & Sunsuria</b><div className="small muted">{NEARBY.length} restaurants and shops across Jalan Sunsuria (from OpenStreetMap)</div></span>
          <ChevronRight size={18} color="var(--ink-3)" />
        </button>
      </div>
    </div>
  );
}

function CrowdChart({ kind }: { kind: Outlet['kind'] }) {
  const hours = Array.from({ length: 16 }, (_, i) => i + 7);
  const now = new Date();
  return (
    <div>
      <div className="row" style={{ alignItems: 'flex-end', gap: 3, height: 70 }}>
        {hours.map((h) => {
          const d = new Date(now); d.setHours(h, 0, 0, 0);
          const v = crowdAt(kind, d);
          const isNow = h === now.getHours();
          return <div key={h} title={`${h}:00 · ${crowdLabel(v)}`} style={{ flex: 1, height: `${Math.max(6, v * 100)}%`, borderRadius: 4, background: isNow ? 'var(--accent)' : 'var(--surface-2)', boxShadow: isNow ? 'none' : 'inset 0 0 0 1px var(--line)' }} />;
        })}
      </div>
      <div className="row between tiny faint num" style={{ marginTop: 4 }}><span>7 am</span><span>12 pm</span><span>6 pm</span><span>10 pm</span></div>
    </div>
  );
}

export function OutletPage({ id }: { id: string }) {
  const o = OUTLETS.find((x) => x.id === id);
  const mine = useStore((s) => s.stallRatings);
  const rate = useStore((s) => s.rateStall);
  const openPlace = useStore((s) => s.openPlace);
  const openDirections = useStore((s) => s.openDirections);
  const user = useStore((s) => s.userPos);
  const settings = useStore((s) => s.settings);
  const toast = useStore((s) => s.toast);
  if (!o) return <Empty icon={<Store />} title="Not found" />;
  const st = openState(o.hours);
  const place = getPlace(o.placeId);
  const from = user?.onCampus ? user.pos : getPlace(settings.homePlaceId)?.pos;
  const walk = place && from ? quickWalk(from, place.pos, settings.walkSpeed) : null;

  return (
    <>
      <PageHeader tab="food" title="" />
      <div style={{ padding: '0 20px 4px' }}>
        <div className="small muted" style={{ textTransform: 'capitalize' }}>{o.kind}</div>
        <h1 className="display" style={{ fontSize: 32, lineHeight: 1.1, marginTop: 4 }}>{o.name}</h1>
        {o.nameZh && <div className="muted" lang="zh">{o.nameZh}</div>}
        <div className="small muted" style={{ marginTop: 8 }}><MapPin size={13} style={{ verticalAlign: -2 }} /> {o.where}</div>
      </div>
      <div className="row" style={{ padding: '12px 16px', gap: 8 }}>
        {place && <button className="btn primary grow" onClick={() => openDirections(place.id, user?.onCampus ? 'me' : settings.homePlaceId)}><Navigation size={16} /> Directions{walk ? ` · ${fmtWalk(walk.duration)}` : ''}</button>}
        {place && <button className="btn" onClick={() => openPlace(place.id)}><MapPin size={16} /> Map</button>}
      </div>
      <div style={{ padding: '0 20px' }}>
        <p className="muted">{o.description}</p>
        <div className="row wrap" style={{ gap: 6, marginTop: 10 }}>
          <span className={`tag ${st.open ? 'green' : 'danger'}`}><Clock size={11} /> {st.label}</span>
          <span className={`tag ${o.halal === 'certified' ? 'green' : ''}`}>{halalLabel[o.halal]}</span>
          <span className="tag"><Wallet size={11} /> {o.payment.join(' · ')}</span>
        </div>
      </div>

      <div className="section-h"><h2>How busy (estimate)</h2></div>
      <div className="card pad" style={{ margin: '0 16px' }}>
        <CrowdChart kind={o.kind} />
        <div className="tiny faint" style={{ marginTop: 8 }}>Based on typical class breaks, not live data</div>
      </div>

      <div className="section-h"><h2>Hours</h2></div>
      <dl className="kv" style={{ padding: '0 20px' }}>
        {hoursLines(o.hours).map((l) => (<div key={l.days} style={{ display: 'contents' }}><dt>{l.days}</dt><dd>{l.time}</dd></div>))}
      </dl>

      <div className="section-h"><h2>Stalls & menu</h2></div>
      <div style={{ padding: '0 16px 8px' }}>
        <SampleBanner>Sample menu and prices. Use “Suggest an edit” to send what’s really on offer</SampleBanner>
      </div>
      <div className="list">
        {o.stalls.map((s) => {
          const sc = stallScore(s, mine[s.id]);
          const sst = s.hours ? openState(s.hours) : null;
          return (
            <div key={s.id} className="card pad">
              <div className="row between" style={{ alignItems: 'flex-start' }}>
                <div>
                  <b style={{ fontSize: 16 }}>{s.name}</b>{s.nameZh && <span className="muted" lang="zh"> · {s.nameZh}</span>}
                  <div className="tiny muted">{s.cuisine}{sst ? ` · ${sst.label}` : ''}</div>
                </div>
                <span className="row" style={{ gap: 4 }}><StarIcon size={13} color="var(--ink-2)" /><span className="small num">{sc.avg.toFixed(1)}</span><span className="tiny faint">({sc.n})</span></span>
              </div>
              <div className="row wrap" style={{ gap: 6, marginTop: 6 }}>
                {s.halal === true && <span className="tag green">Halal</span>}
                {s.halal === false && <span className="tag">Non-halal</span>}
                {s.veg && <span className="tag green"><Leaf size={11} /> Veg options</span>}
              </div>
              <div className="col" style={{ gap: 6, marginTop: 10 }}>
                {s.items.map((i) => (
                  <div key={i.name} className="row between small">
                    <span className="row" style={{ gap: 6 }}>
                      {i.name}
                      {i.tags?.includes('popular') && <span className="tiny faint">Popular</span>}
                      {i.tags?.includes('spicy') && <Flame size={13} color="var(--ink-3)" aria-label="spicy" />}
                      {i.tags?.includes('veg') && <Leaf size={13} color="var(--ink-3)" aria-label="vegetarian" />}
                    </span>
                    <span className="num">RM {i.price.toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="divider" style={{ margin: '12px 0 8px' }} />
              <div className="row between">
                <span className="tiny muted">{mine[s.id] ? 'Your rating' : 'Rate this stall'}</span>
                <StarInput value={mine[s.id] ?? 0} onChange={(v) => { rate(s.id, v); toast({ text: `Rated ${s.name} ${v} of 5` }); }} size={22} label={`Rate ${s.name}`} />
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ padding: '0 16px 16px' }}>
        <button className="btn block" onClick={() => toast({ text: 'Edits would go to community moderators. This needs a backend' })}><Pencil size={15} /> Suggest an edit</button>
      </div>
    </>
  );
}

export function NearbyPage() {
  const openPlace = useStore((s) => s.openPlace);
  const gate = getPlace('tan-kah-kee')?.pos ?? [0, 260];
  const sorted = [...NEARBY].sort((a, b) => a.place.name.localeCompare(b.place.name));
  return (
    <>
      <PageHeader tab="food" title="Bell Avenue & Sunsuria" />
      <p className="small muted" style={{ padding: '0 20px 8px' }}>
        Restaurants, cafés and shops mapped on OpenStreetMap across Jalan Sunsuria from the main lawn. Opening hours vary, so check before you go.
      </p>
      <div className="list">
        {sorted.map(({ place, kind, cuisine, hours }) => (
          <button key={place.id} className="card tap list-item" onClick={() => openPlace(place.id)}>
            <span className="icon-tile"><Store size={18} /></span>
            <span className="grow" style={{ minWidth: 0 }}>
              <b className="ellipsis" style={{ display: 'block' }}>{place.name}</b>
              <span className="tiny muted">{[kind.replace('_', ' '), ...cuisine].join(' · ')}{hours ? ` · ${hours}` : ''}</span>
            </span>
            <span className="tiny muted" style={{ flex: 'none' }}>{fmtWalk(quickWalk(gate, place.pos).duration)}</span>
          </button>
        ))}
      </div>
      <p className="tiny faint" style={{ padding: '0 20px 16px' }}>Walk times from the Tan Kah Kee statue. © OpenStreetMap contributors.</p>
    </>
  );
}
