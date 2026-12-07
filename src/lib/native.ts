/**
 * Android (Capacitor) integration. Everything here is a no-op in the browser, so the
 * same build runs as a website and inside the Android app.
 */
import { useSyncExternalStore } from 'react';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { App } from '@capacitor/app';
import { LocalNotifications } from '@capacitor/local-notifications';
import { SplashScreen } from '@capacitor/splash-screen';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { useStore } from './store';
import { upcoming } from './timetable';
import { getPlace } from '../data/places';
import { fmtClock } from './time';

export const isNative = Capacitor.isNativePlatform();

// ------------------------------------------------------------ back button
/** Open overlays (modals, menus) register here so the Android back button closes them first. */
const backStack: (() => void)[] = [];
export function pushBack(close: () => void) {
  backStack.push(close);
  return () => {
    const i = backStack.lastIndexOf(close);
    if (i >= 0) backStack.splice(i, 1);
  };
}

function handleBack() {
  const top = backStack[backStack.length - 1];
  if (top) { top(); return; }
  const s = useStore.getState();
  if (s.introPhase !== 'done') return;
  if (s.searchOpen) { useStore.setState({ searchOpen: false }); return; }
  if (s.tab !== 'map' && s.stacks[s.tab].length) { s.pop(s.tab); return; }
  if (s.tab === 'map' && s.mapView.kind !== 'home') { s.closeMapView(); return; }
  if (s.tab !== 'map') { s.setTab('map'); return; }
  App.minimizeApp();
}

// ------------------------------------------------------------ system bars
export function setNativeTheme(theme: 'light' | 'dark') {
  if (!isNative) return;
  // Light = dark icons on a light background, Dark = light icons on a dark background.
  SystemBars.setStyle({ style: theme === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {});
}

// ------------------------------------------------------------ files
/** Save a text file: a download in the browser, the Android share sheet in the app. */
export async function saveFile(name: string, text: string, mime: string) {
  if (!isNative) {
    const url = URL.createObjectURL(new Blob([text], { type: mime }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return;
  }
  const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
  await Share.share({ title: name, files: [uri] }).catch(() => {});
}

/** Share a line of text; returns false when only the clipboard was available. */
export async function shareText(title: string, text: string) {
  if (isNative) { await Share.share({ title, text }).catch(() => {}); return true; }
  if (navigator.share) { await navigator.share({ title, text }).catch(() => {}); return true; }
  await navigator.clipboard.writeText(text);
  return false;
}

// ------------------------------------------------------------ class reminders
export async function requestNativeNotifications() {
  const r = await LocalNotifications.requestPermissions();
  return r.display === 'granted' ? ('granted' as const) : ('denied' as const);
}

/** Stable positive 31-bit id for a class occurrence. */
function idFor(key: string) {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (Math.imul(h, 31) + key.charCodeAt(i)) | 0;
  return Math.abs(h) || 1;
}

/**
 * Schedule system notifications for the next 7 days of classes, so reminders arrive
 * even when the app is closed. Re-run whenever the timetable or reminder settings change.
 */
export async function syncClassReminders() {
  if (!isNative) return;
  const s = useStore.getState();
  const pending = await LocalNotifications.getPending().catch(() => ({ notifications: [] }));
  if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
  if (!s.settings.notifications) return;
  const perm = await LocalNotifications.checkPermissions();
  if (perm.display !== 'granted') return;
  const lead = s.settings.reminderLead;
  const now = Date.now();
  const notifications = upcoming(s.timetable, new Date(), 7)
    .filter((u) => !u.ongoing)
    .map((u) => {
      const at = u.startsAt.getTime() - lead * 60000;
      const place = getPlace(u.session.placeId);
      const key = `${u.session.id}@${u.startsAt.toISOString().slice(0, 10)}`;
      return {
        id: idFor(key),
        title: `${u.session.code} ${u.session.type} at ${fmtClock(u.session.start)}`,
        body: `${u.session.location || place?.name || 'Room not set'} · in ${lead} min`,
        schedule: { at: new Date(at), allowWhileIdle: true },
        // Inexact is fine a quarter-hour before class, and needs no "Alarms & reminders" permission.
        isExactNotification: false,
        extra: { placeId: place?.id ?? null },
        at,
      };
    })
    .filter((n) => n.at > now + 5000)
    .slice(0, 60)
    .map(({ at: _at, ...n }) => n);
  if (notifications.length) await LocalNotifications.schedule({ notifications }).catch(() => {});
}

// ------------------------------------------------------------ start-up
export function initNative() {
  if (!isNative) return;
  document.documentElement.classList.add('native');
  App.addListener('backButton', handleBack);
  LocalNotifications.addListener('localNotificationActionPerformed', (e) => {
    const placeId = e.notification.extra?.placeId as string | null | undefined;
    if (placeId) useStore.getState().openDirections(placeId, 'me');
  });
  // Keep scheduled reminders in step with the timetable and settings.
  let last = '';
  const sync = () => {
    const s = useStore.getState();
    const key = JSON.stringify([s.timetable, s.settings.notifications, s.settings.reminderLead]);
    if (key === last) return;
    last = key;
    syncClassReminders();
  };
  sync();
  useStore.subscribe(sync);
  App.addListener('resume', () => { last = ''; sync(); });
  // Fallback in case the intro never asks (the splash auto-hides after 3 s anyway).
  setTimeout(hideSplash, 3500);
}

// ------------------------------------------------------------ splash screen
let splashGone = !isNative;
const splashListeners = new Set<() => void>();

/** Called by the intro once its first frame is on screen, so there's no blank gap after the splash. */
export function hideSplash() {
  if (!isNative || splashGone) return;
  SplashScreen.hide({ fadeOutDuration: 250 })
    .catch(() => {})
    .finally(() => {
      // Let the fade finish and the WebView draw a frame before anything waits on it.
      setTimeout(() => { splashGone = true; splashListeners.forEach((f) => f()); }, 300);
    });
}

/** True once the splash screen is off screen (always true in the browser). */
export function useSplashGone() {
  return useSyncExternalStore(
    (on) => { splashListeners.add(on); return () => splashListeners.delete(on); },
    () => splashGone,
  );
}
