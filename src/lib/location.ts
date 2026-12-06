import { useEffect, useState } from 'react';
import { toLocal, dist, CAMPUS_CENTER } from '../data/campus';
import { useStore } from './store';

let watchId: number | null = null;

/** Ask for the device location; keeps watching while the app is open. */
export function locate(onResult?: (ok: boolean, msg?: string) => void) {
  if (!('geolocation' in navigator)) { onResult?.(false, 'Location is not available on this device.'); return; }
  const handle = (p: GeolocationPosition) => {
    const pos = toLocal(p.coords.latitude, p.coords.longitude);
    const onCampus = dist(pos, CAMPUS_CENTER) < 1400;
    useStore.getState().setUserPos({ pos, accuracy: p.coords.accuracy, onCampus });
    return onCampus;
  };
  navigator.geolocation.getCurrentPosition(
    (p) => {
      const on = handle(p);
      onResult?.(true, on ? undefined : 'You seem to be off campus — showing routes from your home building instead.');
      if (watchId === null) watchId = navigator.geolocation.watchPosition(handle, undefined, { enableHighAccuracy: true, maximumAge: 10000 });
    },
    (e) => onResult?.(false, e.code === 1 ? 'Location permission was declined.' : 'Could not get your location.'),
    { enableHighAccuracy: true, timeout: 10000 },
  );
}

export interface Weather { temp: number; code: number; rainNext: { hour: string; prob: number } | null; isDay: boolean }

const WMO: Record<number, string> = {
  0: 'Clear', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Cloudy', 45: 'Fog', 48: 'Fog', 51: 'Drizzle', 53: 'Drizzle', 55: 'Drizzle',
  61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 80: 'Showers', 81: 'Showers', 82: 'Heavy showers', 95: 'Thunderstorm', 96: 'Thunderstorm', 99: 'Thunderstorm',
};
export const weatherLabel = (code: number) => WMO[code] ?? 'Weather';

/** Campus weather from Open-Meteo (free, no key). Uses the campus coordinates, not the user's. */
let weatherReq: Promise<Weather | null> | null = null;
function loadWeather() {
  if (weatherReq) return weatherReq;
  const url =
    'https://api.open-meteo.com/v1/forecast?latitude=2.8322&longitude=101.704&current=temperature_2m,weather_code,is_day&hourly=precipitation_probability&forecast_hours=12&timezone=Asia%2FKuala_Lumpur';
  weatherReq = fetch(url)
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((j) => {
      const probs: number[] = j.hourly?.precipitation_probability ?? [];
      const times: string[] = j.hourly?.time ?? [];
      const idx = probs.findIndex((p) => p >= 50);
      return {
        temp: Math.round(j.current.temperature_2m),
        code: j.current.weather_code,
        isDay: !!j.current.is_day,
        rainNext: idx >= 0 ? { hour: times[idx].slice(11, 16), prob: probs[idx] } : null,
      };
    })
    .catch(() => null);
  return weatherReq;
}

export function useWeather() {
  const [w, setW] = useState<Weather | null>(null);
  useEffect(() => {
    let alive = true;
    loadWeather().then((x) => alive && setW(x));
    return () => { alive = false; };
  }, []);
  return w;
}
