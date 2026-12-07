import { useEffect } from 'react';
import { useStore } from './store';
import { upcoming } from './timetable';
import { getPlace } from '../data/places';
import { quickWalk } from './routing';
import { fmtClock, fmtWalk } from './time';
import { isNative, requestNativeNotifications } from './native';

export async function requestNotifications() {
  if (isNative) return requestNativeNotifications();
  if (!('Notification' in window)) return 'unsupported' as const;
  if (Notification.permission === 'granted') return 'granted' as const;
  if (Notification.permission === 'denied') return 'denied' as const;
  return (await Notification.requestPermission()) as 'granted' | 'denied' | 'default';
}

/**
 * While the app is open: fire a reminder `reminderLead` minutes before each class, with
 * where it is and how long the walk takes. For reminders when the app is closed, the
 * Classes tab exports an .ics file with alarms to the phone's calendar.
 */
export function useReminders() {
  useEffect(() => {
    const tick = () => {
      const s = useStore.getState();
      if (s.introPhase !== 'done') return;
      const lead = s.settings.reminderLead;
      for (const u of upcoming(s.timetable, new Date(), 1)) {
        if (u.ongoing || u.minutesUntil > lead || u.minutesUntil < 0) continue;
        const key = `${u.session.id}@${u.startsAt.toISOString().slice(0, 10)}`;
        if (s.notified[key]) continue;
        s.markNotified(key);
        const place = getPlace(u.session.placeId);
        const from = s.userPos?.onCampus ? s.userPos.pos : getPlace(s.settings.homePlaceId)?.pos;
        const walk = place && from ? fmtWalk(quickWalk(from, place.pos, s.settings.walkSpeed).duration) : null;
        const title = `${u.session.code} ${u.session.type} at ${fmtClock(u.session.start)}`;
        const body = `${u.session.location || place?.name || 'Location not set'}${walk ? ` · about ${walk} walk` : ''}`;
        s.toast({
          icon: 'bell',
          text: `${title}. ${body}`,
          action: place ? { label: 'Directions', run: () => useStore.getState().openDirections(place.id, 'me') } : undefined,
        });
        // In the Android app the system notification is already scheduled (see native.ts).
        if (!isNative && s.settings.notifications && 'Notification' in window && Notification.permission === 'granted') {
          try {
            const n = new Notification(title, { body, tag: key, icon: '/icon.svg' });
            n.onclick = () => { window.focus(); if (place) useStore.getState().openDirections(place.id, 'me'); };
          } catch {
            /* some mobile browsers only allow notifications from a service worker */
          }
        }
      }
    };
    tick();
    const id = setInterval(tick, 20000);
    return () => clearInterval(id);
  }, []);
}
