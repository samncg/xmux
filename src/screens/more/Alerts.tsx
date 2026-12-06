import { useEffect, useState } from 'react';
import { HardHat, Wrench, Megaphone, MapPin, Navigation, CalendarClock, Clock, Route } from 'lucide-react';
import { useStore } from '../../lib/store';
import { ALERTS, alertActive, alertUpcoming, type CampusAlert } from '../../data/alerts';
import { getPlace } from '../../data/places';
import { centroid } from '../../data/campus';
import { fmtDate, relTime } from '../../lib/time';
import { PageHeader, SampleBanner, Segmented, Empty } from '../../components/ui';

const KIND = {
  construction: { Icon: HardHat, label: 'Construction' },
  maintenance: { Icon: Wrench, label: 'Maintenance' },
  notice: { Icon: Megaphone, label: 'Notice' },
};

function progress(a: CampusAlert) {
  const now = Date.now();
  return Math.max(0, Math.min(1, (now - a.start) / (a.end - a.start)));
}

function AlertCard({ a }: { a: CampusAlert }) {
  const push = useStore((s) => s.push);
  const seen = useStore((s) => !!s.seenAlerts[a.id]);
  const k = KIND[a.kind];
  const active = alertActive(a);
  return (
    <button className="card tap pad" onClick={() => push('more', { name: 'alert', params: { id: a.id } })}>
      <div className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
        <span className="icon-tile"><k.Icon size={20} /></span>
        <span className="grow" style={{ minWidth: 0 }}>
          <div className="row wrap" style={{ gap: 6 }}>
            <span className="small muted">{k.label}</span>
            {a.blocksPaths && active && <span className="tag danger">Path closed</span>}
            {!seen && active && <span className="tiny" style={{ color: 'var(--accent-ink)' }}>New</span>}
          </div>
          <b style={{ display: 'block', marginTop: 4 }}>{a.title}</b>
          <div className="small muted">{a.summary}</div>
          <div className="tiny faint" style={{ marginTop: 6 }}>
            {active ? `Until ${fmtDate(a.end, { weekday: 'short', day: 'numeric', month: 'short' })}` : `Starts ${relTime(a.start)}`} · updated {relTime(a.updated)}
          </div>
          {active && a.kind === 'construction' && (
            <div className="meter" style={{ marginTop: 8 }}><span style={{ width: `${progress(a) * 100}%` }} /></div>
          )}
        </span>
      </div>
    </button>
  );
}

export function AlertsPage() {
  const [seg, setSeg] = useState<'now' | 'upcoming'>('now');
  const markSeen = useStore((s) => s.markAlertsSeen);
  const fit = useStore((s) => s.fit);
  useEffect(() => () => markSeen(ALERTS.filter((a) => alertActive(a)).map((a) => a.id)), [markSeen]);
  const list = ALERTS.filter((a) => (seg === 'now' ? alertActive(a) : alertUpcoming(a))).sort((a, b) => Number(b.blocksPaths) - Number(a.blocksPaths) || b.updated - a.updated);
  return (
    <>
      <PageHeader tab="more" title="Construction & notices" />
      <div style={{ padding: '0 16px' }} className="col">
        <SampleBanner>Sample notices. Connect the facilities office feed in <code>src/data/alerts.ts</code>. Closed paths are avoided by walking directions automatically.</SampleBanner>
        <Segmented value={seg} onChange={setSeg} options={[{ value: 'now', label: 'Happening now' }, { value: 'upcoming', label: 'Upcoming' }]} />
        <button className="btn" onClick={() => {
          const zones = ALERTS.filter((a) => a.zone && alertActive(a)).flatMap((a) => a.zone!);
          useStore.getState().setTab('map');
          if (zones.length) fit(zones);
        }}><MapPin size={16} /> See all on the 3D map</button>
      </div>
      <div className="list">
        {list.map((a) => <AlertCard key={a.id} a={a} />)}
        {!list.length && <Empty icon={<HardHat size={24} />} title={seg === 'now' ? 'All clear' : 'Nothing scheduled'}>No notices right now.</Empty>}
      </div>
    </>
  );
}

export function AlertPage({ id }: { id: string }) {
  const a = ALERTS.find((x) => x.id === id);
  const markSeen = useStore((s) => s.markAlertsSeen);
  const openPlace = useStore((s) => s.openPlace);
  const flyTo = useStore((s) => s.flyTo);
  const setTab = useStore((s) => s.setTab);
  useEffect(() => { if (a) markSeen([a.id]); }, [a, markSeen]);
  if (!a) return <><PageHeader tab="more" /><Empty icon={<HardHat />} title="Notice not found" /></>;
  const k = KIND[a.kind];
  const place = getPlace(a.placeId);
  const active = alertActive(a);
  return (
    <>
      <PageHeader tab="more" title={k.label} />
      <div style={{ padding: '0 20px' }}>
        <span className="icon-tile lg"><k.Icon size={26} /></span>
        <h1 className="display" style={{ fontSize: 28, lineHeight: 1.12, marginTop: 12 }}>{a.title}</h1>
        <div className="row wrap" style={{ gap: 6, marginTop: 10 }}>
          <span className={`tag ${active ? 'warn' : 'info'}`}>{active ? 'In progress' : 'Scheduled'}</span>
          {a.blocksPaths && <span className="tag danger">Path closed</span>}
          <span className="tag">{a.severity === 'major' ? 'Major' : a.severity === 'minor' ? 'Minor' : 'Info'}</span>
        </div>
        <p style={{ marginTop: 14, lineHeight: 1.6 }}>{a.detail}</p>
        <dl className="kv" style={{ marginTop: 16 }}>
          <dt><CalendarClock size={14} style={{ verticalAlign: -2 }} /> Dates</dt>
          <dd>{fmtDate(a.start, { day: 'numeric', month: 'short' })} – {fmtDate(a.end, { day: 'numeric', month: 'short', year: 'numeric' })}</dd>
          {a.hours && <><dt><Clock size={14} style={{ verticalAlign: -2 }} /> Hours</dt><dd>{a.hours}</dd></>}
          {place && <><dt><MapPin size={14} style={{ verticalAlign: -2 }} /> Near</dt><dd>{place.name}</dd></>}
          {a.contractor && <><dt>By</dt><dd>{a.contractor}</dd></>}
          <dt>Updated</dt><dd>{relTime(a.updated)}</dd>
        </dl>
        {a.detour && (
          <div className="banner info" style={{ marginTop: 16 }}>
            <Route size={16} style={{ flex: 'none' }} /><span><b>Detour:</b> {a.detour}</span>
          </div>
        )}
        <div className="row" style={{ gap: 8, marginTop: 16 }}>
          {a.zone && <button className="btn primary grow" onClick={() => { setTab('map'); flyTo(centroid(a.zone!), 300); }}><MapPin size={16} /> Show on map</button>}
          {place && <button className="btn" onClick={() => openPlace(place.id)}><Navigation size={16} /> {place.code ?? place.name}</button>}
        </div>
      </div>
    </>
  );
}
