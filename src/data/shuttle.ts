import { toMin, nowMin } from '../lib/time';

export interface ShuttleRoute {
  id: string;
  name: string;
  from: string;
  to: string;
  stopPlaceId: string;
  days: number[];
  departures: string[]; // from campus
  returns: string[]; // back to campus
  minutes: number;
  fare: string;
  color: string;
}

const series = (start: string, end: string, every: number) => {
  const out: string[] = [];
  for (let m = toMin(start); m <= toMin(end); m += every) out.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  return out;
};

/** SAMPLE shuttle timetable — replace with the official schedule. */
export const SHUTTLES: ShuttleRoute[] = [
  {
    id: 'erl', name: 'ERL Salak Tinggi', from: 'East Gate', to: 'ERL Salak Tinggi station', stopPlaceId: 'bus-stop',
    days: [1, 2, 3, 4, 5, 6, 0], departures: series('07:00', '22:00', 60), returns: series('07:30', '22:30', 60), minutes: 15, fare: 'Free with student card', color: '#2F6DB3',
  },
  {
    id: 'mall', name: 'Mall run (weekends)', from: 'East Gate', to: 'Shopping mall, Putrajaya area', stopPlaceId: 'bus-stop',
    days: [6, 0], departures: ['10:00', '12:00', '14:00', '16:00'], returns: ['13:00', '15:00', '18:00', '21:00'], minutes: 35, fare: 'RM 3', color: '#C8932E',
  },
  {
    id: 'loop', name: 'Campus night loop', from: 'Library (A3)', to: 'LY3 → D6 → East Gate', stopPlaceId: 'library',
    days: [1, 2, 3, 4, 5], departures: series('21:00', '23:45', 15), returns: [], minutes: 10, fare: 'Free', color: '#4E7D4A',
  },
];

export function nextDepartures(route: ShuttleRoute, list: 'departures' | 'returns' = 'departures', d = new Date(), count = 3) {
  if (!route.days.includes(d.getDay())) return [];
  const n = nowMin(d);
  return route[list].filter((t) => toMin(t) >= n).slice(0, count).map((t) => ({ time: t, inMin: toMin(t) - n }));
}
