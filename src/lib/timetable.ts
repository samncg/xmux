import { resolveLocation } from '../data/places';
import { toMin, nowMin, fromMin } from './time';

export type ClassType = 'Lecture' | 'Tutorial' | 'Lab' | 'Seminar' | 'Exam' | 'Other';
export interface ClassSession {
  id: string;
  code: string;
  title: string;
  type: ClassType;
  day: number; // 0 Sun – 6 Sat
  start: string; // HH:MM
  end: string;
  location: string; // raw text e.g. "A3#305"
  placeId?: string;
  lecturer?: string;
  date?: string; // YYYY-MM-DD for one-off sessions (exams)
  color: string;
}

export const CLASS_COLORS = ['#B8492F', '#1E5F63', '#C8932E', '#4E7D4A', '#2F6DB3', '#8A5A9E', '#D17A12', '#2D7D80'];

const uid = () => Math.random().toString(36).slice(2, 10);

export function colorFor(code: string, existing: ClassSession[]) {
  const same = existing.find((s) => s.code === code);
  if (same) return same.color;
  const used = new Set(existing.map((s) => s.color));
  return CLASS_COLORS.find((c) => !used.has(c)) ?? CLASS_COLORS[code.length % CLASS_COLORS.length];
}

export function finalise(raw: Omit<ClassSession, 'id' | 'color' | 'placeId'>[], existing: ClassSession[] = []): ClassSession[] {
  const out: ClassSession[] = [];
  for (const r of raw) {
    const all = [...existing, ...out];
    out.push({ ...r, id: uid(), color: colorFor(r.code || r.title, all), placeId: resolveLocation(r.location)?.id });
  }
  return out;
}

const TYPE_WORDS: [RegExp, ClassType][] = [
  [/\b(lec|lecture|讲座|讲课)\b/i, 'Lecture'],
  [/\b(tut|tutorial|辅导)\b/i, 'Tutorial'],
  [/\b(lab|practical|prac|实验)\b/i, 'Lab'],
  [/\b(sem|seminar)\b/i, 'Seminar'],
  [/\b(exam|final|midterm|test|考试)\b/i, 'Exam'],
];
const guessType = (s: string): ClassType => TYPE_WORDS.find(([re]) => re.test(s))?.[1] ?? 'Lecture';

// ---------------- ICS ----------------
function unfold(text: string) {
  return text.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '');
}
function icsDate(v: string, params: string) {
  // 20250303T080000Z | 20250303T080000 | 20250303
  const m = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);
  if (!m) return null;
  const [, y, mo, d, hh = '00', mm = '00', , z] = m;
  if (z) {
    // UTC → Malaysia time (UTC+8, no DST)
    const t = Date.UTC(+y, +mo - 1, +d, +hh, +mm) + 8 * 3600e3;
    const dd = new Date(t);
    return { y: dd.getUTCFullYear(), mo: dd.getUTCMonth() + 1, d: dd.getUTCDate(), h: dd.getUTCHours(), mi: dd.getUTCMinutes(), allDay: false };
  }
  void params;
  return { y: +y, mo: +mo, d: +d, h: +hh, mi: +mm, allDay: !v.includes('T') };
}
const BYDAY: Record<string, number> = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };

export function parseICS(text: string) {
  const lines = unfold(text).split('\n');
  const events: Record<string, { value: string; params: string }>[] = [];
  let cur: Record<string, { value: string; params: string }> | null = null;
  for (const line of lines) {
    if (line.startsWith('BEGIN:VEVENT')) cur = {};
    else if (line.startsWith('END:VEVENT')) { if (cur) events.push(cur); cur = null; }
    else if (cur) {
      const i = line.indexOf(':');
      if (i < 0) continue;
      const head = line.slice(0, i);
      const [name, ...params] = head.split(';');
      cur[name.toUpperCase()] = { value: line.slice(i + 1).replace(/\\n/g, ' ').replace(/\\,/g, ',').replace(/\\;/g, ';').trim(), params: params.join(';') };
    }
  }
  const raw: Omit<ClassSession, 'id' | 'color' | 'placeId'>[] = [];
  const seen = new Set<string>();
  for (const e of events) {
    if (!e.DTSTART) continue;
    const s = icsDate(e.DTSTART.value, e.DTSTART.params);
    const en = e.DTEND ? icsDate(e.DTEND.value, e.DTEND.params) : null;
    if (!s || s.allDay) continue;
    const summary = e.SUMMARY?.value ?? 'Class';
    const location = e.LOCATION?.value ?? '';
    const codeMatch = summary.match(/\b([A-Z]{2,5}\s?\d{3,4}[A-Z]?)\b/);
    const code = codeMatch ? codeMatch[1].replace(/\s/, '') : summary.split(/[\s-–]/)[0].slice(0, 10);
    const title = summary.replace(codeMatch?.[0] ?? '', '').replace(/^[\s\-–:]+|[\s\-–:]+$/g, '') || summary;
    const startMin = s.h * 60 + s.mi;
    const endMin = en ? en.h * 60 + en.mi : startMin + 60;
    const rrule = e.RRULE?.value ?? '';
    const days = rrule.includes('FREQ=WEEKLY') && /BYDAY=/.test(rrule)
      ? rrule.match(/BYDAY=([A-Z,]+)/)![1].split(',').map((d) => BYDAY[d.slice(-2)])
      : [new Date(s.y, s.mo - 1, s.d).getDay()];
    const oneOff = !rrule && /exam|final|midterm|test/i.test(summary);
    for (const day of days) {
      const key = `${code}|${day}|${startMin}|${endMin}|${location}`;
      if (seen.has(key)) continue;
      seen.add(key);
      raw.push({
        code, title, type: guessType(summary + ' ' + (e.DESCRIPTION?.value ?? '')), day,
        start: fromMin(startMin), end: fromMin(endMin), location,
        lecturer: e.DESCRIPTION?.value.match(/(?:lecturer|instructor|teacher)[:\s]+([^,;\n]+)/i)?.[1]?.trim(),
        date: oneOff ? `${s.y}-${String(s.mo).padStart(2, '0')}-${String(s.d).padStart(2, '0')}` : undefined,
      });
    }
  }
  return raw;
}

// ---------------- free text (copied from the portal, a PDF, or typed) ----------------
const DAY_WORDS: [RegExp, number][] = [
  [/\b(mon(day)?|周一|星期一|isnin)\b/i, 1], [/\b(tue(s|sday)?|周二|星期二|selasa)\b/i, 2],
  [/\b(wed(nesday)?|周三|星期三|rabu)\b/i, 3], [/\b(thu(r|rs|rsday)?|周四|星期四|khamis)\b/i, 4],
  [/\b(fri(day)?|周五|星期五|jumaat)\b/i, 5], [/\b(sat(urday)?|周六|星期六|sabtu)\b/i, 6], [/\b(sun(day)?|周日|星期日|ahad)\b/i, 0],
];
function parseClock(s: string) {
  const m = s.trim().match(/^(\d{1,2})[:.]?(\d{2})?\s*(am|pm)?$/i);
  if (!m) return null;
  let h = +m[1];
  const mi = m[2] ? +m[2] : 0;
  const ap = m[3]?.toLowerCase();
  if (ap === 'pm' && h < 12) h += 12;
  if (ap === 'am' && h === 12) h = 0;
  if (h > 23 || mi > 59) return null;
  return h * 60 + mi;
}

export function parseText(text: string) {
  const raw: Omit<ClassSession, 'id' | 'color' | 'placeId'>[] = [];
  let currentDay: number | null = null;
  for (const lineRaw of text.split(/\n+/)) {
    const line = lineRaw.replace(/\t+/g, ' ').trim();
    if (!line) continue;
    const dayHit = DAY_WORDS.find(([re]) => re.test(line));
    const timeMatch = line.match(/(\d{1,2}[:.]?\d{2}\s*(?:am|pm)?|\d{1,2}\s*(?:am|pm))\s*(?:-|–|—|to|~|至)\s*(\d{1,2}[:.]?\d{2}\s*(?:am|pm)?|\d{1,2}\s*(?:am|pm))/i);
    if (dayHit && !timeMatch) { currentDay = dayHit[1]; continue; } // a heading like "Monday"
    if (!timeMatch) continue;
    const day = dayHit ? dayHit[1] : currentDay;
    if (day === null) continue;
    let a = parseClock(timeMatch[1]);
    let b = parseClock(timeMatch[2]);
    if (a === null || b === null) continue;
    if (b <= a && b < 12 * 60) b += 12 * 60; // "1.00-3.00" afternoon
    if (a < 7 * 60 && b < 12 * 60) { a += 12 * 60; b += 12 * 60; } // "2-4" → pm
    const codeMatch = line.match(/\b([A-Z]{2,5}\s?\d{3,4}[A-Z]?)\b/);
    const locMatch = line.match(/\b((?:A[1-5]|B1|D[1-6]|LY\s?[1-9])(?:\s?[#\-_.]?\s?[A-Z]?\d{1,4}[A-Z]?)?)\b/i) ?? line.match(/\b(library|auditorium|canteen [a-z0-9]+|b1 hall)\b/i);
    const rest = line
      .replace(timeMatch[0], ' ')
      .replace(dayHit ? dayHit[0] : '', ' ')
      .replace(codeMatch?.[0] ?? '', ' ')
      .replace(locMatch?.[0] ?? '', ' ')
      .replace(/\b(lec|lecture|tut|tutorial|lab|practical|seminar)\b/gi, ' ')
      .replace(/[|,;()[\]]+/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
    raw.push({
      code: codeMatch ? codeMatch[1].replace(/\s/, '') : rest.split(' ').slice(0, 2).join(' ') || 'Class',
      title: rest || codeMatch?.[1] || 'Class',
      type: guessType(line),
      day,
      start: fromMin(a),
      end: fromMin(b),
      location: locMatch ? locMatch[1].toUpperCase().replace(/\s/g, '') : '',
    });
  }
  return raw;
}

// ---------------- CSV: code,title,type,day,start,end,location[,lecturer] ----------------
export function parseCSV(text: string) {
  const rows = text.trim().split(/\r?\n/).map((r) => r.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map((c) => c.replace(/^"|"$/g, '').trim()));
  if (!rows.length) return [];
  const header = rows[0].map((h) => h.toLowerCase());
  const hasHeader = header.includes('day') || header.includes('start');
  const col = (name: string, fallback: number) => (hasHeader ? header.indexOf(name) : fallback);
  const idx = { code: col('code', 0), title: col('title', 1), type: col('type', 2), day: col('day', 3), start: col('start', 4), end: col('end', 5), location: col('location', 6), lecturer: col('lecturer', 7) };
  const raw: Omit<ClassSession, 'id' | 'color' | 'placeId'>[] = [];
  for (const r of rows.slice(hasHeader ? 1 : 0)) {
    const dayText = r[idx.day] ?? '';
    const day = /^\d$/.test(dayText) ? +dayText % 7 : DAY_WORDS.find(([re]) => re.test(dayText))?.[1];
    const a = parseClock(r[idx.start] ?? '');
    const b = parseClock(r[idx.end] ?? '');
    if (day === undefined || a === null || b === null) continue;
    raw.push({
      code: r[idx.code] ?? '', title: r[idx.title] ?? r[idx.code] ?? 'Class', type: guessType(r[idx.type] ?? ''), day,
      start: fromMin(a), end: fromMin(b), location: r[idx.location] ?? '', lecturer: idx.lecturer >= 0 ? r[idx.lecturer] : undefined,
    });
  }
  return raw;
}

export function parseAny(text: string, filename = '') {
  if (/BEGIN:VCALENDAR/.test(text) || filename.endsWith('.ics')) return { format: 'iCalendar (.ics)', sessions: parseICS(text) };
  if (filename.endsWith('.csv') || /^[^\n]*\b(code|day)\b[^\n]*,[^\n]*\b(start|time)\b/i.test(text)) return { format: 'CSV', sessions: parseCSV(text) };
  return { format: 'Text', sessions: parseText(text) };
}

// ---------------- queries ----------------
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function sessionsOn(list: ClassSession[], d: Date) {
  const key = ymd(d);
  return list
    .filter((s) => (s.date ? s.date === key : s.day === d.getDay()))
    .sort((a, b) => toMin(a.start) - toMin(b.start));
}

export interface UpcomingClass { session: ClassSession; startsAt: Date; endsAt: Date; ongoing: boolean; minutesUntil: number }

export function upcoming(list: ClassSession[], now = new Date(), horizonDays = 7): UpcomingClass[] {
  const out: UpcomingClass[] = [];
  for (let k = 0; k < horizonDays; k++) {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + k);
    for (const s of sessionsOn(list, d)) {
      const st = new Date(d); st.setHours(0, toMin(s.start), 0, 0);
      const en = new Date(d); en.setHours(0, toMin(s.end), 0, 0);
      if (en <= now) continue;
      out.push({ session: s, startsAt: st, endsAt: en, ongoing: st <= now, minutesUntil: Math.round((st.getTime() - now.getTime()) / 60000) });
    }
  }
  return out;
}

export function nextClass(list: ClassSession[], now = new Date()) {
  return upcoming(list, now, 7)[0];
}

export const minutesLeftToday = () => 24 * 60 - nowMin();

// ---------------- export with reminders ----------------
const pad = (n: number) => String(n).padStart(2, '0');
function utcStamp(d: Date) {
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
}
const icsEscape = (s: string) => s.replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n');

/** Weekly events for `weeks` weeks with a VALARM, so the phone's calendar rings even when XMUX is closed. */
export function exportICS(list: ClassSession[], leadMin: number, weeks = 14, describe?: (s: ClassSession) => string) {
  const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//XMUX//Campus timetable//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:XMUM timetable (XMUX)'];
  const now = new Date();
  for (const s of list) {
    let first: Date;
    if (s.date) {
      const [y, m, d] = s.date.split('-').map(Number);
      first = new Date(y, m - 1, d);
    } else {
      first = new Date(now);
      first.setHours(0, 0, 0, 0);
      first.setDate(first.getDate() + ((s.day - first.getDay() + 7) % 7));
    }
    const st = new Date(first); st.setHours(0, toMin(s.start), 0, 0);
    const en = new Date(first); en.setHours(0, toMin(s.end), 0, 0);
    out.push(
      'BEGIN:VEVENT',
      `UID:${s.id}@xmux`,
      `DTSTAMP:${utcStamp(now)}`,
      `DTSTART:${utcStamp(st)}`,
      `DTEND:${utcStamp(en)}`,
      ...(s.date ? [] : [`RRULE:FREQ=WEEKLY;COUNT=${weeks}`]),
      `SUMMARY:${icsEscape(`${s.code} ${s.title} (${s.type})`.trim())}`,
      `LOCATION:${icsEscape(s.location)}`,
      `DESCRIPTION:${icsEscape(describe ? describe(s) : '')}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEscape(`${s.code} at ${s.location || 'class'}`)}`, `TRIGGER:-PT${leadMin}M`, 'END:VALARM',
      'END:VEVENT',
    );
  }
  out.push('END:VCALENDAR');
  return out.join('\r\n');
}

export const SAMPLE_TIMETABLE_TEXT = `Monday
CDS201 Data Structures Lecture 09:00-10:50 A3#305
MAT260 Linear Algebra Tutorial 14:00-14:50 A4#G12
Tuesday
CDS220 Databases Lab 10:00-11:50 A5#210
BUS101 Principles of Marketing Lecture 15:00-16:50 A2#101
Wednesday
CDS201 Data Structures Tutorial 08:00-08:50 A1#204
MAT260 Linear Algebra Lecture 11:00-12:50 A4#301
Thursday
CDS220 Databases Lecture 09:00-10:50 A3#G01
COM120 Media Writing Seminar 16:00-17:50 A1#110
Friday
BUS101 Principles of Marketing Tutorial 10:00-10:50 A2#205
CDS201 Data Structures Lab 14:00-15:50 A5#112`;
