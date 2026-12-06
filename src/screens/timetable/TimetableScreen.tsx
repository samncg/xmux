import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { motion } from 'framer-motion';
import {
  Plus, Upload, Download, Bell, BellOff, Navigation, MapPin, CalendarDays, FileText, ClipboardPaste, Check, AlertTriangle, Trash2, Footprints,
} from 'lucide-react';
import { useStore } from '../../lib/store';
import {
  sessionsOn, upcoming, parseAny, finalise, exportICS, SAMPLE_TIMETABLE_TEXT, type ClassSession, type ClassType, colorFor,
} from '../../lib/timetable';
import { requestNotifications } from '../../lib/reminders';
import { getPlace, resolveLocation } from '../../data/places';
import { DAY_SHORT, DAY_LONG, fmtClock, toMin, fmtWalk } from '../../lib/time';
import { quickWalk } from '../../lib/routing';
import { Segmented, Empty, PageHeader, Switch, Code } from '../../components/ui';

function weekDates() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  const monday = new Date(d);
  monday.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => { const x = new Date(monday); x.setDate(monday.getDate() + i); return x; });
}

function download(name: string, text: string, type = 'text/calendar') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function ClassCard({ s, date }: { s: ClassSession; date: Date }) {
  const place = getPlace(s.placeId);
  const user = useStore((st) => st.userPos);
  const settings = useStore((st) => st.settings);
  const openDirections = useStore((st) => st.openDirections);
  const openPlace = useStore((st) => st.openPlace);
  const push = useStore((st) => st.push);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const nm = now.getHours() * 60 + now.getMinutes();
  const ongoing = isToday && nm >= toMin(s.start) && nm < toMin(s.end);
  const past = isToday && nm >= toMin(s.end);
  const from = user?.onCampus ? user.pos : getPlace(settings.homePlaceId)?.pos;
  const walk = place && from ? quickWalk(from, place.pos, settings.walkSpeed) : null;
  return (
    <motion.div layout className={`card class-card${ongoing ? ' now' : ''}`} style={{ opacity: past ? 0.55 : 1 }}>
      <div>
        <div className="time">{fmtClock(s.start).replace(' ', ' ')}</div>
        <div className="tiny faint mono">{fmtClock(s.end)}</div>
      </div>
      <div style={{ minWidth: 0 }}>
        {ongoing && <span className="tag red now-tag">Now</span>}
        <button style={{ textAlign: 'left' }} onClick={() => push('timetable', { name: 'session', params: { id: s.id } })}>
          <div className="row" style={{ gap: 8 }}><Code>{s.code}</Code><span className="small muted">{s.type}</span></div>
          <div className="ellipsis" style={{ fontWeight: 500, marginTop: 4, maxWidth: '100%' }}>{s.title}</div>
        </button>
        <div className="row small" style={{ marginTop: 8, gap: 6, flexWrap: 'wrap' }}>
          <button className="tag" onClick={() => place && openPlace(place.id)} disabled={!place} style={{ cursor: place ? 'pointer' : 'default' }}>
            <MapPin size={12} /> {s.location || 'No room'}{place ? ` · ${place.code ?? place.name}` : ''}
          </button>
          {!place && s.location && <span className="tag warn"><AlertTriangle size={12} /> building not recognised</span>}
          {walk && !past && <span className="tag"><Footprints size={12} /> {fmtWalk(walk.duration)}</span>}
        </div>
        {place && !past && (
          <button className="btn small" style={{ marginTop: 10 }} onClick={() => openDirections(place.id, user?.onCampus ? 'me' : settings.homePlaceId)}>
            <Navigation size={14} /> Directions
          </button>
        )}
      </div>
    </motion.div>
  );
}

function WeekGrid({ list }: { list: ClassSession[] }) {
  const push = useStore((s) => s.push);
  const days = [1, 2, 3, 4, 5];
  const startH = Math.min(8, ...list.map((s) => Math.floor(toMin(s.start) / 60)));
  const endH = Math.max(19, ...list.map((s) => Math.ceil(toMin(s.end) / 60)));
  const rowH = 44;
  return (
    <div style={{ position: 'relative' }}>
      <div className="week-grid">
        <div />
        {days.map((d) => <div key={d} className="col-h">{DAY_SHORT[d]}</div>)}
        {Array.from({ length: endH - startH }, (_, i) => (
          <div key={i} style={{ display: 'contents' }}>
            <div className="hour mono">{startH + i}:00</div>
            {days.map((d) => <div key={d} className="hour" />)}
          </div>
        ))}
        {list.filter((s) => !s.date && days.includes(s.day)).map((s) => {
          const col = days.indexOf(s.day);
          const top = 30 + ((toMin(s.start) - startH * 60) / 60) * rowH;
          const h = ((toMin(s.end) - toMin(s.start)) / 60) * rowH - 3;
          return (
            <button
              key={s.id}
              className="slot"
              style={{ top, height: h, left: `calc(38px + (100% - 38px) * ${col} / 5 + 2px)`, width: 'calc((100% - 38px) / 5 - 4px)' }}
              onClick={() => push('timetable', { name: 'session', params: { id: s.id } })}
              title={`${s.code} ${s.type} ${s.location}`}
            >
              <b>{s.code}</b>
              <div className="muted">{s.location}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function TimetableScreen() {
  const list = useStore((s) => s.timetable);
  const push = useStore((s) => s.push);
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const toast = useStore((s) => s.toast);
  const addSessions = useStore((s) => s.addSessions);
  const [view, setView] = useState<'day' | 'week'>('day');
  const dates = useMemo(weekDates, []);
  const todayIdx = (new Date().getDay() + 6) % 7;
  const [sel, setSel] = useState(todayIdx);
  const date = dates[sel];
  const todays = sessionsOn(list, date);
  const next = upcoming(list)[0];

  const toggleNotif = async () => {
    if (settings.notifications) { update({ notifications: false }); return; }
    const r = await requestNotifications();
    if (r === 'granted') { update({ notifications: true }); toast({ text: `Reminders on, ${settings.reminderLead} min before each class`, icon: 'bell' }); }
    else toast({ text: r === 'unsupported' ? 'This browser can’t show notifications. Export to your calendar instead.' : 'Notifications are blocked. You’ll still get in-app reminders.' });
  };

  return (
    <div>
      <div className="page-title row between" style={{ alignItems: 'flex-end' }}>
        <div>
          <h1>Classes</h1>
          <p>{list.length ? (next ? `Next: ${next.session.code} ${next.ongoing ? 'now' : `${DAY_LONG[next.startsAt.getDay()] === DAY_LONG[new Date().getDay()] ? 'today' : DAY_LONG[next.startsAt.getDay()]} ${fmtClock(next.session.start)}`}` : 'No upcoming classes') : 'Import your timetable to get started'}</p>
        </div>
        <div className="row" style={{ gap: 4 }}>
          <button className={`icon-btn${settings.notifications ? ' active' : ''}`} onClick={toggleNotif} aria-label={settings.notifications ? 'Turn reminders off' : 'Turn reminders on'} title="Reminders">
            {settings.notifications ? <Bell size={20} /> : <BellOff size={20} />}
          </button>
          <button className="icon-btn" onClick={() => push('timetable', { name: 'import' })} aria-label="Import timetable" title="Import"><Upload size={20} /></button>
          <button className="icon-btn" onClick={() => push('timetable', { name: 'session', params: { id: 'new', day: String(date.getDay()) } })} aria-label="Add a class" title="Add class"><Plus size={22} /></button>
        </div>
      </div>

      {!list.length ? (
        <div style={{ padding: '10px 16px' }}>
          <Empty icon={<CalendarDays size={26} />} title="No timetable yet">
            <span className="small">Import an .ics calendar file, a CSV, or paste your timetable from the student portal. XMUX finds the building for each room (A1–A5, B1, D1–D6, LY1–LY9) and reminds you before class.</span>
            <div className="row wrap" style={{ justifyContent: 'center', marginTop: 8 }}>
              <button className="btn primary" onClick={() => push('timetable', { name: 'import' })}><Upload size={16} /> Import timetable</button>
              <button className="btn" onClick={() => { addSessions(finalise(parseAny(SAMPLE_TIMETABLE_TEXT).sessions)); toast({ text: 'Sample week loaded. Edit or replace it any time' }); }}>
                <CalendarDays size={16} /> Try a sample week
              </button>
            </div>
          </Empty>
        </div>
      ) : (
        <>
          <div style={{ padding: '8px 16px 4px' }}>
            <Segmented value={view} onChange={setView} options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }]} />
          </div>
          {view === 'day' ? (
            <>
              <div className="tt-days">
                {dates.map((d, i) => {
                  const n = sessionsOn(list, d).length;
                  return (
                    <button key={i} className="tt-day" aria-pressed={i === sel} onClick={() => setSel(i)}>
                      {DAY_SHORT[d.getDay()]}
                      <b>{d.getDate()}</b>
                      <span className="dots">{Array.from({ length: Math.min(n, 4) }, (_, k) => <i key={k} />)}</span>
                    </button>
                  );
                })}
              </div>
              <div className="list">
                {todays.length ? todays.map((s) => <ClassCard key={s.id} s={s} date={date} />) : (
                  <Empty icon={<CalendarDays size={24} />} title={`Free ${sel === todayIdx ? 'today' : DAY_LONG[date.getDay()]}`}>
                    <span className="small">No classes. Maybe a library session or a lake walk?</span>
                  </Empty>
                )}
              </div>
            </>
          ) : (
            <div style={{ paddingTop: 10 }}><WeekGrid list={list} /></div>
          )}

          <div className="section-h"><h2>Reminders</h2></div>
          <div style={{ padding: '0 16px' }} className="col">
            <div className="card pad col" style={{ gap: 12 }}>
              <div className="row between">
                <span><b>Notify before class</b><div className="tiny muted">In-app always; system notifications if allowed</div></span>
                <Switch on={settings.notifications} onChange={toggleNotif} label="Notifications" />
              </div>
              <div className="row between">
                <span className="small" style={{ fontWeight: 500 }}>Remind me</span>
                <select className="select" style={{ width: 'auto' }} value={settings.reminderLead} onChange={(e) => update({ reminderLead: +e.target.value })}>
                  {[5, 10, 15, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m} min before</option>)}
                </select>
              </div>
              <div className="divider" />
              <button
                className="btn"
                onClick={() => {
                  download('xmum-timetable.ics', exportICS(list, settings.reminderLead, 14, (s) => {
                    const p = getPlace(s.placeId);
                    return `${s.title}${p ? ` — ${p.name}` : ''}. Open XMUX for walking directions.`;
                  }));
                  toast({ text: 'Calendar file downloaded — open it to add classes with alarms to your phone calendar.' });
                }}
              >
                <Download size={16} /> Export to phone calendar (.ics with alarms)
              </button>
              <span className="tiny faint">Calendar alarms ring even when XMUX is closed.</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ------------------------------------------------------------ import
export function ImportPage() {
  const existing = useStore((s) => s.timetable);
  const addSessions = useStore((s) => s.addSessions);
  const pop = useStore((s) => s.pop);
  const toast = useStore((s) => s.toast);
  const [text, setText] = useState('');
  const [fileName, setFileName] = useState('');
  const [replace, setReplace] = useState(existing.length > 0);
  const fileRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => (text.trim() ? parseAny(text, fileName.toLowerCase()) : null), [text, fileName]);
  const preview = useMemo(() => (parsed ? finalise(parsed.sessions, replace ? [] : existing) : []), [parsed, replace, existing]);

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFileName(f.name);
    setText(await f.text());
  };

  return (
    <>
      <PageHeader tab="timetable" title="Import timetable" />
      <div style={{ padding: '4px 16px 0' }} className="col">
        <div className="grid-3">
          <button className="card tap pad col" style={{ alignItems: 'center', gap: 6 }} onClick={() => fileRef.current?.click()}>
            <Upload size={20} /><b className="small">Upload file</b><span className="tiny muted">.ics · .csv · .txt</span>
          </button>
          <button className="card tap pad col" style={{ alignItems: 'center', gap: 6 }} onClick={async () => { try { setText(await navigator.clipboard.readText()); setFileName(''); } catch { toast({ text: 'Paste into the box below instead.' }); } }}>
            <ClipboardPaste size={20} /><b className="small">Paste</b><span className="tiny muted">from portal</span>
          </button>
          <button className="card tap pad col" style={{ alignItems: 'center', gap: 6 }} onClick={() => { setText(SAMPLE_TIMETABLE_TEXT); setFileName(''); }}>
            <FileText size={20} /><b className="small">Sample</b><span className="tiny muted">try it out</span>
          </button>
        </div>
        <input ref={fileRef} type="file" accept=".ics,.csv,.txt,text/calendar,text/csv,text/plain" hidden onChange={onFile} />

        <div className="field">
          <label htmlFor="tt-text">Timetable text {fileName && <span className="faint">· {fileName}</span>}</label>
          <textarea
            id="tt-text"
            className="textarea mono"
            style={{ minHeight: 150, fontSize: 13 }}
            placeholder={'Monday\nCDS201 Data Structures Lecture 09:00-10:50 A3#305\nTue 2pm-4pm BUS101 Tutorial A2-101'}
            value={text}
            onChange={(e) => { setText(e.target.value); setFileName(''); }}
          />
          <span className="tiny faint">Any line with a day, a time range and a room works — English, 中文 or BM day names. Calendar (.ics) exports from Outlook, Google or the student portal import directly.</span>
        </div>

        {parsed && (
          <div className="card pad col" style={{ gap: 8 }}>
            <div className="row between">
              <b>{preview.length} {preview.length === 1 ? 'class' : 'classes'} found</b>
              <span className="tag">{parsed.format}</span>
            </div>
            {preview.slice(0, 40).map((s) => (
              <div key={s.id} className="row small" style={{ gap: 8 }}>
                                <span className="mono" style={{ width: 92, flex: 'none' }}>{DAY_SHORT[s.day]} {s.start}</span>
                <span className="grow ellipsis"><Code>{s.code}</Code> {s.type}</span>
                {s.placeId ? <span className="tag green"><Check size={11} /> {getPlace(s.placeId)?.code ?? getPlace(s.placeId)?.name}</span> : <span className="tag warn">{s.location || 'no room'}</span>}
              </div>
            ))}
            {!preview.length && <span className="small muted">Couldn’t read any classes. Check each line has a day and a time like 09:00-10:50.</span>}
          </div>
        )}

        {existing.length > 0 && (
          <label className="row between card pad">
            <span><b>Replace current timetable</b><div className="tiny muted">Otherwise new classes are added to your {existing.length} existing ones</div></span>
            <Switch on={replace} onChange={setReplace} label="Replace current timetable" />
          </label>
        )}

        <button
          className="btn primary block"
          disabled={!preview.length}
          onClick={() => {
            addSessions(preview, replace);
            toast({ text: `Imported ${preview.length} classes.`, icon: 'bell' });
            pop('timetable');
          }}
        >
          <FileText size={16} /> Import {preview.length || ''} {preview.length === 1 ? 'class' : 'classes'}
        </button>
      </div>
    </>
  );
}

// ------------------------------------------------------------ add / edit
const TYPES: ClassType[] = ['Lecture', 'Tutorial', 'Lab', 'Seminar', 'Exam', 'Other'];

export function SessionPage({ id }: { id: string }) {
  const list = useStore((s) => s.timetable);
  const stack = useStore((s) => s.stacks.timetable);
  const addSessions = useStore((s) => s.addSessions);
  const updateSession = useStore((s) => s.updateSession);
  const removeSession = useStore((s) => s.removeSession);
  const pop = useStore((s) => s.pop);
  const existing = list.find((s) => s.id === id);
  const dayParam = Number((stack[stack.length - 1]?.params as Record<string, string> | undefined)?.day ?? 1);
  const [f, setF] = useState<ClassSession>(
    existing ?? { id: 'new', code: '', title: '', type: 'Lecture', day: dayParam, start: '09:00', end: '10:50', location: '', color: '#B8492F' },
  );
  const place = resolveLocation(f.location);
  const set = (patch: Partial<ClassSession>) => setF((x) => ({ ...x, ...patch }));
  const valid = f.code.trim() && toMin(f.end) > toMin(f.start);

  const save = () => {
    const placeId = place?.id;
    if (existing) updateSession({ ...f, placeId });
    else addSessions([{ ...f, id: Math.random().toString(36).slice(2, 10), placeId, color: colorFor(f.code, list) }]);
    pop('timetable');
  };

  return (
    <>
      <PageHeader tab="timetable" title={existing ? 'Edit class' : 'Add class'} right={existing && (
        <button className="icon-btn" aria-label="Delete class" onClick={() => { removeSession(existing.id); pop('timetable'); }}><Trash2 size={19} color="var(--danger)" /></button>
      )} />
      <div className="col" style={{ padding: '4px 16px', gap: 14 }}>
        <div className="grid-2">
          <div className="field"><label htmlFor="c-code">Course code</label><input id="c-code" className="input" value={f.code} onChange={(e) => set({ code: e.target.value.toUpperCase() })} placeholder="CDS201" /></div>
          <div className="field"><label htmlFor="c-type">Type</label>
            <select id="c-type" className="select" value={f.type} onChange={(e) => set({ type: e.target.value as ClassType })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
          </div>
        </div>
        <div className="field"><label htmlFor="c-title">Course name</label><input id="c-title" className="input" value={f.title} onChange={(e) => set({ title: e.target.value })} placeholder="Data Structures" /></div>
        <div className="field"><label>Day</label>
          <div className="row wrap" style={{ gap: 6 }}>
            {[1, 2, 3, 4, 5, 6, 0].map((d) => <button key={d} className="chip" aria-pressed={f.day === d && !f.date} onClick={() => set({ day: d, date: undefined })}>{DAY_SHORT[d]}</button>)}
          </div>
        </div>
        <div className="grid-2">
          <div className="field"><label htmlFor="c-start">Starts</label><input id="c-start" type="time" className="input" value={f.start} onChange={(e) => set({ start: e.target.value })} /></div>
          <div className="field"><label htmlFor="c-end">Ends</label><input id="c-end" type="time" className="input" value={f.end} onChange={(e) => set({ end: e.target.value })} /></div>
        </div>
        <div className="field">
          <label htmlFor="c-loc">Room</label>
          <input id="c-loc" className="input" value={f.location} onChange={(e) => set({ location: e.target.value })} placeholder="A3#305" />
          <span className="tiny" style={{ color: place ? 'var(--ok)' : 'var(--ink-3)' }}>
            {place ? `Found: ${place.name}` : 'Start with the building code, e.g. A3#305, B1-102, LY3'}
          </span>
        </div>
        <div className="field"><label htmlFor="c-lect">Lecturer (optional)</label><input id="c-lect" className="input" value={f.lecturer ?? ''} onChange={(e) => set({ lecturer: e.target.value })} /></div>
        <div className="field">
          <label htmlFor="c-date">One-off date (exams) — leave empty for weekly</label>
          <input id="c-date" type="date" className="input" value={f.date ?? ''} onChange={(e) => set({ date: e.target.value || undefined, day: e.target.value ? new Date(e.target.value).getDay() : f.day })} />
        </div>
        <button className="btn primary block" disabled={!valid} onClick={save}>{existing ? 'Save changes' : 'Add class'}</button>
      </div>
    </>
  );
}
