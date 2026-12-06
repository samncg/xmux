import { useMemo, useState, type ReactNode } from 'react';
import { Bus, Plus, Trash2, Phone, Siren, Flame, ShieldCheck, MapPin, Stethoscope, Search, Bookmark, CalendarHeart, Check, Download, RotateCcw, Navigation } from 'lucide-react';
import { useStore, uid } from '../../lib/store';
import { SHUTTLES, nextDepartures } from '../../data/shuttle';
import { PLACES, CATEGORY_INFO, getPlace, type Category } from '../../data/places';
import { CLUBS } from '../../data/community';
import { campus } from '../../data/campus';
import { GRAPH_STATS } from '../../lib/routing';
import { fmtClock, DAY_SHORT, fmtDate, fmtWalk } from '../../lib/time';
import { openClub } from '../../lib/nav';
import { CATEGORY_ICON } from '../../components/icons';
import { PageHeader, SampleBanner, Segmented, Switch, Modal, Empty } from '../../components/ui';
import { RoofMark } from '../../components/Intro';

// ------------------------------------------------------------ shuttle
export function ShuttlePage() {
  const openPlace = useStore((s) => s.openPlace);
  const [dir, setDir] = useState<'departures' | 'returns'>('departures');
  return (
    <>
      <PageHeader tab="more" title="Shuttle bus" />
      <div className="col" style={{ padding: '0 16px', gap: 10 }}>
        <SampleBanner>Sample timetable. Replace it with the official schedule in <code>src/data/shuttle.ts</code>.</SampleBanner>
        <Segmented value={dir} onChange={setDir} options={[{ value: 'departures', label: 'From campus' }, { value: 'returns', label: 'To campus' }]} />
      </div>
      <div className="list">
        {SHUTTLES.map((r) => {
          const next = nextDepartures(r, dir, new Date(), 4);
          const runsToday = r.days.includes(new Date().getDay());
          const list = r[dir];
          return (
            <div key={r.id} className="card pad">
              <div className="row" style={{ gap: 12 }}>
                <span className="icon-tile"><Bus size={20} /></span>
                <span className="grow">
                  <b>{r.name}</b>
                  <div className="tiny muted">{dir === 'departures' ? `${r.from} → ${r.to}` : `${r.to} → ${r.from}`} · ~{r.minutes} min · {r.fare}</div>
                </span>
              </div>
              {!list.length ? <div className="small muted" style={{ marginTop: 10 }}>One-way loop, no return trips</div> : !runsToday ? (
                <div className="small muted" style={{ marginTop: 10 }}>Not running today · runs {r.days.map((d) => DAY_SHORT[d]).join(', ')}</div>
              ) : next.length ? (
                <div className="row wrap" style={{ gap: 8, marginTop: 12 }}>
                  {next.map((n, i) => (
                    <span key={n.time} className={`tag num${i === 0 ? ' red' : ''}`} style={{ height: 28, fontSize: 13 }}>
                      {fmtClock(n.time)}{i === 0 ? ` · in ${fmtWalk(n.inMin * 60)}` : ''}
                    </span>
                  ))}
                </div>
              ) : <div className="small muted" style={{ marginTop: 10 }}>No more trips today</div>}
              <details style={{ marginTop: 10 }}>
                <summary className="small" style={{ cursor: 'pointer', color: 'var(--ink-2)' }}>Full timetable</summary>
                <div className="row wrap tiny num muted" style={{ gap: 4, marginTop: 8 }}>{list.map((t) => <span key={t} className="tag">{t}</span>)}</div>
              </details>
              <button className="btn small ghost" style={{ marginTop: 6, paddingLeft: 0 }} onClick={() => openPlace(r.stopPlaceId)}><MapPin size={14} /> Stop: {getPlace(r.stopPlaceId)?.name}</button>
            </div>
          );
        })}
      </div>
    </>
  );
}

// ------------------------------------------------------------ GPA
const POINTS: Record<string, number> = { A: 4, 'A-': 3.7, 'B+': 3.3, B: 3, 'B-': 2.7, 'C+': 2.3, C: 2, D: 1, F: 0 };
export function GpaPage() {
  const rows = useStore((s) => s.gpa);
  const set = useStore((s) => s.set);
  const timetable = useStore((s) => s.timetable);
  const fromTimetable = [...new Set(timetable.map((c) => (c.code ? `${c.code} ${c.title}`.trim() : c.title)))]
    .filter((name) => name && !rows.some((r) => r.name === name));
  const update =(id: string, patch: Partial<(typeof rows)[number]>) => set({ gpa: rows.map((r) => (r.id === id ? { ...r, ...patch } : r)) });
  const credits = rows.reduce((s, r) => s + (r.credits || 0), 0);
  const gpa = credits ? rows.reduce((s, r) => s + (POINTS[r.grade] ?? 0) * (r.credits || 0), 0) / credits : 0;
  return (
    <>
      <PageHeader tab="more" title="GPA calculator" />
      <div className="card pad" style={{ margin: '0 16px', textAlign: 'center' }}>
        <div className="small muted">Semester GPA</div>
        <div className="rating-big" style={{ fontSize: 56, marginTop: 8, color: rows.length ? 'var(--ink)' : 'var(--ink-3)' }}>{gpa.toFixed(2)}</div>
        <div className="small muted num" style={{ marginTop: 8 }}>{credits} credit{credits === 1 ? '' : 's'} · {rows.length} course{rows.length === 1 ? '' : 's'}</div>
      </div>
      <div className="list">
        {rows.map((r) => (
          <div key={r.id} className="card pad row" style={{ gap: 8 }}>
            <input className="input grow" value={r.name} placeholder="Course" onChange={(e) => update(r.id, { name: e.target.value })} aria-label="Course name" />
            <select className="select" style={{ width: 74 }} value={r.credits} onChange={(e) => update(r.id, { credits: +e.target.value })} aria-label="Credits">
              {[1, 2, 3, 4, 5, 6].map((c) => <option key={c} value={c}>{c} cr</option>)}
            </select>
            <select className="select" style={{ width: 70 }} value={r.grade} onChange={(e) => update(r.id, { grade: e.target.value })} aria-label="Grade">
              {Object.keys(POINTS).map((g) => <option key={g}>{g}</option>)}
            </select>
            <button className="icon-btn" aria-label="Remove course" onClick={() => set({ gpa: rows.filter((x) => x.id !== r.id) })}><Trash2 size={17} /></button>
          </div>
        ))}
        <button className="btn" onClick={() => set({ gpa: [...rows, { id: uid(), name: '', credits: 3, grade: 'A' }] })}><Plus size={16} /> Add course</button>
        {fromTimetable.length > 0 && (
          <button className="btn ghost" onClick={() => set({ gpa: [...rows, ...fromTimetable.map((name) => ({ id: uid(), name, credits: 3, grade: 'A' }))] })}>
            <CalendarHeart size={16} /> Add {fromTimetable.length} course{fromTimetable.length === 1 ? '' : 's'} from my timetable
          </button>
        )}
        <p className="tiny faint">Uses a common 4.0 scale (A = 4.0 … F = 0). Check your programme handbook for the exact grade points.</p>
      </div>
    </>
  );
}

// ------------------------------------------------------------ emergency
function Row({ icon, title, sub, tel }: { icon: ReactNode; title: string; sub: string; tel?: string }) {
  return (
    <div className="card list-item">
      <span className="icon-tile">{icon}</span>
      <span className="grow"><b>{title}</b><div className="tiny muted">{sub}</div></span>
      {tel && <a className="btn small primary" href={`tel:${tel}`} style={{ textDecoration: 'none' }}><Phone size={14} /> {tel}</a>}
    </div>
  );
}

export function EmergencyPage() {
  const openPlace = useStore((s) => s.openPlace);
  const openDirections = useStore((s) => s.openDirections);
  const clinics = PLACES.filter((p) => p.category === 'offcampus' && /clinic|klinik|medic/i.test(p.name));
  return (
    <>
      <PageHeader tab="more" title="Emergency & help" />
      <div className="list">
        <Row icon={<Siren size={20} />} title="Police & ambulance" sub="Malaysia emergency line" tel="999" />
        <Row icon={<Flame size={20} />} title="Fire & rescue (Bomba)" sub="Fire, flooding, trapped persons" tel="994" />
        <Row icon={<Phone size={20} />} title="Emergency from a mobile" sub="Connects to the same 999 services" tel="112" />
      </div>
      <div className="section-h"><h2>On campus</h2></div>
      <div className="list" style={{ paddingTop: 0 }}>
        <button className="card tap list-item" onClick={() => openDirections('guard-house', 'me')}>
          <span className="icon-tile"><ShieldCheck size={20} /></span>
          <span className="grow"><b>Security, Guard House at East Gate</b><div className="tiny muted">24 hours · walk there</div></span>
          <Navigation size={17} color="var(--ink-3)" />
        </button>
        <div className="banner sample"><span>Add your campus security and clinic hotlines in <code>src/screens/more/Tools.tsx</code>. They aren’t included because they need to be verified</span></div>
      </div>
      {clinics.length > 0 && (
        <>
          <div className="section-h"><h2>Clinics nearby</h2></div>
          <div className="list" style={{ paddingTop: 0 }}>
            {clinics.map((c) => (
              <button key={c.id} className="card tap list-item" onClick={() => openPlace(c.id)}>
                <span className="icon-tile"><Stethoscope size={20} /></span>
                <span className="grow"><b>{c.name}</b><div className="tiny muted">Bell Avenue · OpenStreetMap</div></span>
                <MapPin size={17} color="var(--ink-3)" />
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}

// ------------------------------------------------------------ directory
export function DirectoryPage() {
  const [q, setQ] = useState('');
  const openPlace = useStore((s) => s.openPlace);
  const groups = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = PLACES.filter((p) => p.listed && (!s || [p.code ?? '', p.name, p.nameZh ?? '', ...(p.facilities ?? []), ...p.keywords].join(' ').toLowerCase().includes(s)));
    const by = new Map<Category, typeof list>();
    for (const p of list) by.set(p.category, [...(by.get(p.category) ?? []), p]);
    return [...by.entries()];
  }, [q]);
  return (
    <>
      <PageHeader tab="more" title="Building directory" />
      <div style={{ padding: '0 16px 6px' }}>
        <div className="searchbar" style={{ boxShadow: 'none', background: 'var(--surface)' }}>
          <Search size={18} color="var(--ink-3)" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Library, printing, gym, A4…" aria-label="Search directory" />
        </div>
      </div>
      {groups.map(([cat, list]) => {
        const Icon = CATEGORY_ICON[cat];
        return (
          <div key={cat}>
            <div className="section-h"><h2>{CATEGORY_INFO[cat].label}</h2></div>
            <div className="list" style={{ paddingTop: 0 }}>
              {list.sort((a, b) => (a.code ?? a.name).localeCompare(b.code ?? b.name, undefined, { numeric: true })).map((p) => (
                <button key={p.id} className="card tap list-item" onClick={() => openPlace(p.id)}>
                  <span className="icon-tile sm"><Icon size={18} /></span>
                  <span className="grow" style={{ minWidth: 0 }}>
                    <b>{p.name}</b>{p.nameZh && <span className="muted small"> · {p.nameZh}</span>}
                    {p.facilities && <div className="tiny muted ellipsis">{p.facilities.join(' · ')}</div>}
                  </span>
                  <MapPin size={16} color="var(--ink-3)" />
                </button>
              ))}
            </div>
          </div>
        );
      })}
      {!groups.length && <Empty icon={<Search size={24} />} title="Nothing found" />}
    </>
  );
}

// ------------------------------------------------------------ events
export function EventsPage() {
  const rsvps = useStore((s) => s.rsvps);
  const toggle = useStore((s) => s.toggleRsvp);
  const joined = useStore((s) => s.joinedClubs);
  const [mine, setMine] = useState(false);
  const all = CLUBS.flatMap((c) => c.events.map((e) => ({ c, e })))
    .filter(({ c, e }) => e.end > Date.now() && (!mine || joined.includes(c.id) || rsvps.includes(e.id)))
    .sort((a, b) => a.e.at - b.e.at);
  const byDay = new Map<string, typeof all>();
  for (const x of all) { const k = new Date(x.e.at).toDateString(); byDay.set(k, [...(byDay.get(k) ?? []), x]); }
  const hm = (t: number) => { const d = new Date(t); return fmtClock(`${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`); };
  return (
    <>
      <PageHeader tab="more" title="Events" />
      <div className="col" style={{ padding: '0 16px', gap: 10 }}>
        <SampleBanner>Sample events from sample clubs.</SampleBanner>
        <Segmented value={mine ? 'mine' : 'all'} onChange={(v) => setMine(v === 'mine')} options={[{ value: 'all', label: 'All events' }, { value: 'mine', label: 'My clubs & RSVPs' }]} />
      </div>
      {[...byDay.entries()].map(([day, list]) => (
        <div key={day}>
          <div className="section-h"><h2>{fmtDate(list[0].e.at, { weekday: 'long', day: 'numeric', month: 'short' })}</h2></div>
          <div className="list" style={{ paddingTop: 0 }}>
            {list.map(({ c, e }) => (
              <div key={e.id} className="card list-item">
                <div className="col" style={{ width: 62, gap: 0, flex: 'none' }}>
                  <b className="small">{hm(e.at)}</b><span className="tiny faint">{hm(e.end)}</span>
                </div>
                <button className="grow" style={{ textAlign: 'left', minWidth: 0 }} onClick={() => openClub(c.id)}>
                  <b>{e.title}</b><div className="tiny muted ellipsis">{c.name} · {getPlace(e.placeId)?.name}</div>
                </button>
                <button className={`btn small${rsvps.includes(e.id) ? '' : ' primary'}`} onClick={() => toggle(e.id)}>{rsvps.includes(e.id) ? <><Check size={13} /> Going</> : 'RSVP'}</button>
              </div>
            ))}
          </div>
        </div>
      ))}
      {!all.length && <Empty icon={<CalendarHeart size={24} />} title="No events">Join clubs or RSVP to see them here.</Empty>}
    </>
  );
}

// ------------------------------------------------------------ saved
export function SavedPage() {
  const favs = useStore((s) => s.favourites);
  const openPlace = useStore((s) => s.openPlace);
  const toggle = useStore((s) => s.toggleFavourite);
  const list = favs.map(getPlace).filter(Boolean) as NonNullable<ReturnType<typeof getPlace>>[];
  return (
    <>
      <PageHeader tab="more" title="Saved places" />
      <div className="list">
        {list.map((p) => {
          const Icon = CATEGORY_ICON[p.category];
          return (
            <div key={p.id} className="card list-item">
              <span className="icon-tile"><Icon size={18} /></span>
              <button className="grow" style={{ textAlign: 'left' }} onClick={() => openPlace(p.id)}><b>{p.name}</b><div className="tiny muted">{CATEGORY_INFO[p.category].label}</div></button>
              <button className="icon-btn" aria-label="Remove" onClick={() => toggle(p.id)}><Trash2 size={17} /></button>
            </div>
          );
        })}
        {!list.length && <Empty icon={<Bookmark size={24} />} title="Nothing saved yet">Tap “Save” on any building to keep it here.</Empty>}
      </div>
    </>
  );
}

// ------------------------------------------------------------ settings
// Defined at module scope: a component created inside SettingsPage would remount
// on every render and steal focus from the name field after each keystroke.
function Line({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <div className="row between" style={{ gap: 12, padding: '12px 0' }}>
      <span className="grow"><b className="small">{title}</b>{sub && <div className="tiny muted">{sub}</div>}</span>
      {children}
    </div>
  );
}

export function SettingsPage() {
  const s = useStore((x) => x.settings);
  const update = useStore((x) => x.updateSettings);
  const toast = useStore((x) => x.toast);
  const [confirm, setConfirm] = useState(false);
  const homes = PLACES.filter((p) => p.category === 'residential' || p.category === 'food' || p.category === 'academic').sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  return (
    <>
      <PageHeader tab="more" title="Settings" />
      <div style={{ padding: '0 16px' }}>
        <div className="card" style={{ padding: '4px 14px' }}>
          <Line title="Your name" sub="Used for greetings and posts"><input className="input" style={{ width: 150 }} value={s.name} onChange={(e) => update({ name: e.target.value.slice(0, 24) })} placeholder="Optional" /></Line>
          <div className="divider" />
          <Line title="Home building" sub="Start point when you’re off campus">
            <select className="select" style={{ width: 170 }} value={s.homePlaceId} onChange={(e) => update({ homePlaceId: e.target.value })}>
              {homes.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Line>
          <div className="divider" />
          <Line title="Theme" sub="Dark mode also turns the map to night">
            <select className="select" style={{ width: 120 }} value={s.theme} onChange={(e) => update({ theme: e.target.value as typeof s.theme })}>
              <option value="auto">System</option><option value="light">Light</option><option value="dark">Dark</option>
            </select>
          </Line>
        </div>

        <div className="section-h" style={{ paddingLeft: 4 }}><h2>Walking</h2></div>
        <div className="card" style={{ padding: '4px 14px' }}>
          <Line title="Walking pace">
            <select className="select" style={{ width: 140 }} value={s.walkSpeed} onChange={(e) => update({ walkSpeed: +e.target.value })}>
              <option value={1.05}>Relaxed</option><option value={1.3}>Normal</option><option value={1.55}>Brisk</option>
            </select>
          </Line>
          <div className="divider" />
          <Line title="Prefer sheltered paths" sub="Stay close to buildings when it rains"><Switch on={s.sheltered} onChange={(v) => update({ sheltered: v })} label="Prefer sheltered paths" /></Line>
          <div className="divider" />
          <Line title="Step-free routes" sub="Avoid stairs"><Switch on={s.stepFree} onChange={(v) => update({ stepFree: v })} label="Step-free routes" /></Line>
        </div>

        <div className="section-h" style={{ paddingLeft: 4 }}><h2>Map</h2></div>
        <div className="card" style={{ padding: '4px 14px' }}>
          <Line title="High detail 3D" sub="Shadows and denser trees. Turn off on older phones."><Switch on={s.quality === 'high'} onChange={(v) => update({ quality: v ? 'high' : 'low' })} label="High detail" /></Line>
          <div className="divider" />
          <Line title="Building labels"><Switch on={s.labels} onChange={(v) => update({ labels: v })} label="Building labels" /></Line>
          <div className="divider" />
          <Line title="Construction zones"><Switch on={s.showConstruction} onChange={(v) => update({ showConstruction: v })} label="Construction zones" /></Line>
        </div>

        <div className="section-h" style={{ paddingLeft: 4 }}><h2>Your data</h2></div>
        <div className="card pad col" style={{ gap: 10 }}>
          <span className="tiny muted">Everything you add (timetable, posts, reviews, ratings) is stored only in this browser.</span>
          <button className="btn" onClick={() => {
            const raw = localStorage.getItem('xmux-v1') ?? '{}';
            const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
            const a = document.createElement('a'); a.href = url; a.download = 'xmux-data.json'; a.click();
            setTimeout(() => URL.revokeObjectURL(url), 2000);
          }}><Download size={16} /> Export my data</button>
          <button className="btn" style={{ color: 'var(--danger)' }} onClick={() => setConfirm(true)}><RotateCcw size={16} /> Reset everything</button>
        </div>
      </div>
      <Modal open={confirm} onClose={() => setConfirm(false)} title="Reset XMUX?">
        <p className="muted">This deletes your timetable, saved places, posts, reviews and settings from this device. It can’t be undone.</p>
        <div className="row" style={{ gap: 8, marginTop: 16 }}>
          <button className="btn grow" onClick={() => setConfirm(false)}>Cancel</button>
          <button className="btn primary grow" style={{ background: 'var(--danger)' }} onClick={() => {
            try { localStorage.removeItem('xmux-v1'); } catch { /* ignore */ }
            toast({ text: 'Reset. Reloading…' });
            setTimeout(() => location.reload(), 600);
          }}>Delete my data</button>
        </div>
      </Modal>
    </>
  );
}

// ------------------------------------------------------------ about
export function AboutPage() {
  const onCampus = campus.buildings.filter((b) => b.campus).length;
  return (
    <>
      <PageHeader tab="more" title="About" />
      <div style={{ padding: '0 20px 20px' }} className="col">
        <RoofMark color="var(--ink)" />
        <h1 className="display" style={{ fontSize: 34 }}>XMUX</h1>
        <p className="muted">An unofficial campus companion for Xiamen University Malaysia students. Not affiliated with or endorsed by the university.</p>
        <div className="section-h" style={{ padding: '14px 0 4px' }}><h2>Data sources</h2></div>
        <ul className="small" style={{ paddingLeft: 18, margin: 0, lineHeight: 1.7 }}>
          <li><b>Map & walking network:</b> © OpenStreetMap contributors, available under the Open Database License (ODbL). {onCampus} campus buildings, {GRAPH_STATS.nodes.toLocaleString()} path nodes.</li>
          <li><b>3D styling:</b> building shapes, roof colours, the running track and Red Tower Hill were modelled by hand from satellite imagery for reference.</li>
          <li><b>Weather:</b> Open-Meteo (CC BY 4.0), fetched for the campus location only.</li>
          <li><b>Sample content:</b> food stall menus and prices, news, notices, lecturer profiles and reviews, clubs, events and shuttle times are placeholders. They’re marked “sample” in the app.</li>
        </ul>
        <div className="section-h" style={{ padding: '14px 0 4px' }}><h2>Privacy</h2></div>
        <p className="small muted">Your location is used on your device to draw the blue dot and plan walks — it isn’t sent anywhere. Your data stays in this browser.</p>
      </div>
    </>
  );
}
