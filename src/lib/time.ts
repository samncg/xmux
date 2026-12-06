import type { Hours } from '../data/places';

export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
};
export const fromMin = (min: number) => {
  const h = Math.floor(min / 60) % 24;
  const m = Math.round(min % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};
export const nowMin = (d = new Date()) => d.getHours() * 60 + d.getMinutes();

export function fmtClock(hhmm: string) {
  const min = toMin(hhmm);
  if (min >= 24 * 60) return 'midnight';
  const h = Math.floor(min / 60);
  const m = min % 60;
  const suffix = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m ? `${h12}:${String(m).padStart(2, '0')} ${suffix}` : `${h12} ${suffix}`;
}

export function fmtRange(a: string, b: string) {
  return `${fmtClock(a)} – ${fmtClock(b)}`;
}

export function openState(hours: Hours | undefined, d = new Date()) {
  if (!hours?.length) return { known: false, open: false, label: 'Hours not listed' };
  const day = d.getDay();
  const n = nowMin(d);
  for (const r of hours) {
    if (!r.d.includes(day)) continue;
    const o = toMin(r.o), c = toMin(r.c);
    if (n >= o && n < c) {
      const left = c - n;
      if (c >= 24 * 60 && o === 0) return { known: true, open: true, label: 'Open 24 hours' };
      return { known: true, open: true, closingSoon: left <= 45, label: left <= 45 ? `Closes in ${left} min` : `Open until ${fmtClock(r.c)}` };
    }
  }
  // find next opening in the coming week
  for (let k = 0; k < 7; k++) {
    const dd = (day + k) % 7;
    const rules = hours.filter((r) => r.d.includes(dd)).sort((a, b) => toMin(a.o) - toMin(b.o));
    for (const r of rules) {
      if (k === 0 && toMin(r.o) <= n) continue;
      return { known: true, open: false, label: `Opens ${k === 0 ? '' : k === 1 ? 'tomorrow ' : DAY_SHORT[dd] + ' '}${fmtClock(r.o)}` };
    }
  }
  return { known: true, open: false, label: 'Closed' };
}

export function hoursLines(hours: Hours | undefined) {
  if (!hours?.length) return [];
  return hours.map((r) => {
    const days = r.d.length === 7 ? 'Daily' : r.d.join() === '1,2,3,4,5' ? 'Mon – Fri' : r.d.map((x) => DAY_SHORT[x]).join(', ');
    const time = r.o === '00:00' && r.c === '24:00' ? '24 hours' : fmtRange(r.o, r.c);
    return { days, time };
  });
}

export function fmtDist(m: number) {
  if (m < 1000) return `${Math.max(10, Math.round(m / 10) * 10)} m`;
  return `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km`;
}
export function fmtWalk(sec: number) {
  const min = Math.max(1, Math.round(sec / 60));
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${min % 60} min`;
}

export function relTime(ts: number, now = Date.now()) {
  const diff = Math.round((ts - now) / 1000);
  const a = Math.abs(diff);
  const fut = diff > 0;
  if (a < 45) return fut ? 'in a moment' : 'just now';
  let label = '';
  if (a < 3600) label = `${Math.round(a / 60)} min`;
  else if (a < 86400) label = `${Math.round(a / 3600)} h`;
  else if (a < 604800) label = `${Math.round(a / 86400)} d`;
  else if (a < 2592000) label = `${Math.round(a / 604800)} w`;
  else return new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  return fut ? `in ${label}` : `${label} ago`;
}

export function fmtDate(ts: number | string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) {
  return new Date(ts).toLocaleDateString(undefined, opts);
}

/** Days from today, as a Date at local midnight. */
export function dayOffset(n: number) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return d;
}
