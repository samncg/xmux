import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Vec2 } from '../data/campus';
import type { ClassSession } from './timetable';
import type { RouteResult, Endpoint } from './routing';
import type { Review } from '../data/lecturers';
import type { Post, Comment } from '../data/community';
import { SEED_POSTS } from '../data/community';

export type Tab = 'map' | 'timetable' | 'food' | 'community' | 'more';
export interface PageRoute { name: string; params?: Record<string, unknown> }

export type MapView =
  | { kind: 'home' }
  | { kind: 'place'; id: string }
  | { kind: 'directions'; toId: string; fromId?: string | 'me' };

export type CameraCommand =
  | { kind: 'fly'; target: Vec2; distance?: number; polar?: number; id: number }
  | { kind: 'home'; id: number }
  | { kind: 'fit'; points: Vec2[]; id: number }
  | { kind: 'north'; id: number };

export interface Settings {
  theme: 'auto' | 'light' | 'dark';
  reminderLead: number;
  notifications: boolean;
  walkSpeed: number; // m/s
  sheltered: boolean;
  stepFree: boolean;
  name: string;
  homePlaceId: string;
  labels: boolean;
  showConstruction: boolean;
  quality: 'high' | 'low';
}

export interface Toast { id: number; text: string; action?: { label: string; run: () => void }; icon?: string }

interface State {
  // ephemeral
  introPhase: 'intro' | 'flying' | 'done';
  tab: Tab;
  stacks: Record<Tab, PageRoute[]>;
  mapView: MapView;
  route: RouteResult | null;
  routePending: Endpoint | null;
  camera: CameraCommand | null;
  hoverPlaceId: string | null;
  userPos: { pos: Vec2; accuracy: number; onCampus: boolean } | null;
  toasts: Toast[];
  searchOpen: boolean;
  sheetSnap: 'peek' | 'half' | 'full';

  // persisted
  onboarded: boolean;
  settings: Settings;
  timetable: ClassSession[];
  favourites: string[];
  stallRatings: Record<string, number>;
  reviews: Review[];
  helpfulVotes: Record<string, boolean>;
  posts: Post[];
  liked: Record<string, boolean>;
  joinedClubs: string[];
  rsvps: string[];
  readNews: Record<string, boolean>;
  seenAlerts: Record<string, boolean>;
  notified: Record<string, number>;
  gpa: { id: string; name: string; credits: number; grade: string }[];
  recentSearches: string[];

  // actions
  setIntroPhase: (p: State['introPhase']) => void;
  setTab: (t: Tab) => void;
  push: (tab: Tab, r: PageRoute) => void;
  pop: (tab: Tab) => void;
  resetStack: (tab: Tab) => void;
  openPlace: (id: string, fly?: boolean) => void;
  openDirections: (toId: string, fromId?: string | 'me') => void;
  closeMapView: () => void;
  setRoute: (r: RouteResult | null) => void;
  flyTo: (target: Vec2, distance?: number, polar?: number) => void;
  fit: (points: Vec2[]) => void;
  cameraHome: () => void;
  cameraNorth: () => void;
  setHover: (id: string | null) => void;
  setUserPos: (p: State['userPos']) => void;
  toast: (t: Omit<Toast, 'id'>) => void;
  dismissToast: (id: number) => void;
  setSearchOpen: (o: boolean) => void;
  setSheetSnap: (s: State['sheetSnap']) => void;
  set: (patch: Partial<State>) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  toggleFavourite: (id: string) => void;
  addSessions: (s: ClassSession[], replace?: boolean) => void;
  updateSession: (s: ClassSession) => void;
  removeSession: (id: string) => void;
  rateStall: (id: string, stars: number) => void;
  addReview: (r: Review) => void;
  voteHelpful: (id: string) => void;
  addPost: (p: Post) => void;
  addComment: (postId: string, c: Comment) => void;
  toggleLike: (postId: string) => void;
  deletePost: (postId: string) => void;
  toggleClub: (id: string) => void;
  toggleRsvp: (id: string) => void;
  markRead: (id: string) => void;
  markAlertsSeen: (ids: string[]) => void;
  markNotified: (key: string) => void;
  addRecentSearch: (q: string) => void;
}

let cam = 0;
let toastId = 0;
const emptyStacks = (): Record<Tab, PageRoute[]> => ({ map: [], timetable: [], food: [], community: [], more: [] });

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      introPhase: 'intro',
      tab: 'map',
      stacks: emptyStacks(),
      mapView: { kind: 'home' },
      route: null,
      routePending: null,
      camera: null,
      hoverPlaceId: null,
      userPos: null,
      toasts: [],
      searchOpen: false,
      sheetSnap: 'half',

      onboarded: false,
      settings: {
        theme: 'auto', reminderLead: 15, notifications: false, walkSpeed: 1.3, sheltered: false, stepFree: false,
        name: '', homePlaceId: 'ly3', labels: true, showConstruction: true, quality: 'high',
      },
      timetable: [],
      favourites: [],
      stallRatings: {},
      reviews: [],
      helpfulVotes: {},
      posts: SEED_POSTS,
      liked: {},
      joinedClubs: [],
      rsvps: [],
      readNews: {},
      seenAlerts: {},
      notified: {},
      gpa: [],
      recentSearches: [],

      setIntroPhase: (introPhase) => set({ introPhase }),
      setTab: (tab) => {
        if (get().tab === tab) {
          // re-tapping a tab pops to its root
          set((s) => ({ stacks: { ...s.stacks, [tab]: [] } }));
          if (tab === 'map') get().closeMapView();
          return;
        }
        set({ tab, searchOpen: false });
      },
      push: (tab, r) => set((s) => ({ stacks: { ...s.stacks, [tab]: [...s.stacks[tab], r] } })),
      pop: (tab) => set((s) => ({ stacks: { ...s.stacks, [tab]: s.stacks[tab].slice(0, -1) } })),
      resetStack: (tab) => set((s) => ({ stacks: { ...s.stacks, [tab]: [] } })),
      openPlace: (id, fly = true) => {
        set({ tab: 'map', mapView: { kind: 'place', id }, route: null, searchOpen: false, sheetSnap: 'half' });
        if (fly) {
          // camera handled by MapScreen effect via flyTo (needs place position)
          window.dispatchEvent(new CustomEvent('xmux:fly-place', { detail: id }));
        }
      },
      openDirections: (toId, fromId) => set({ tab: 'map', mapView: { kind: 'directions', toId, fromId }, searchOpen: false, sheetSnap: 'half' }),
      closeMapView: () => set({ mapView: { kind: 'home' }, route: null }),
      setRoute: (route) => set({ route }),
      flyTo: (target, distance, polar) => set({ camera: { kind: 'fly', target, distance, polar, id: ++cam } }),
      fit: (points) => set({ camera: { kind: 'fit', points, id: ++cam } }),
      cameraHome: () => set({ camera: { kind: 'home', id: ++cam } }),
      cameraNorth: () => set({ camera: { kind: 'north', id: ++cam } }),
      setHover: (hoverPlaceId) => set({ hoverPlaceId }),
      setUserPos: (userPos) => set({ userPos }),
      toast: (t) => {
        const id = ++toastId;
        set((s) => ({ toasts: [...s.toasts.slice(-2), { ...t, id }] }));
        setTimeout(() => get().dismissToast(id), t.action ? 9000 : 4000);
      },
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
      setSearchOpen: (searchOpen) => set({ searchOpen }),
      setSheetSnap: (sheetSnap) => set({ sheetSnap }),
      set: (patch) => set(patch),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      toggleFavourite: (id) => set((s) => ({ favourites: s.favourites.includes(id) ? s.favourites.filter((f) => f !== id) : [...s.favourites, id] })),
      addSessions: (list, replace) => set((s) => ({ timetable: replace ? list : [...s.timetable, ...list] })),
      updateSession: (x) => set((s) => ({ timetable: s.timetable.map((t) => (t.id === x.id ? x : t)) })),
      removeSession: (id) => set((s) => ({ timetable: s.timetable.filter((t) => t.id !== id) })),
      rateStall: (id, stars) => set((s) => ({ stallRatings: { ...s.stallRatings, [id]: stars } })),
      addReview: (r) => set((s) => ({ reviews: [r, ...s.reviews] })),
      voteHelpful: (id) => set((s) => ({ helpfulVotes: { ...s.helpfulVotes, [id]: !s.helpfulVotes[id] } })),
      addPost: (p) => set((s) => ({ posts: [p, ...s.posts] })),
      addComment: (postId, c) => set((s) => ({ posts: s.posts.map((p) => (p.id === postId ? { ...p, comments: [...p.comments, c] } : p)) })),
      toggleLike: (postId) => set((s) => ({ liked: { ...s.liked, [postId]: !s.liked[postId] } })),
      deletePost: (postId) => set((s) => ({ posts: s.posts.filter((p) => p.id !== postId) })),
      toggleClub: (id) => set((s) => ({ joinedClubs: s.joinedClubs.includes(id) ? s.joinedClubs.filter((c) => c !== id) : [...s.joinedClubs, id] })),
      toggleRsvp: (id) => set((s) => ({ rsvps: s.rsvps.includes(id) ? s.rsvps.filter((c) => c !== id) : [...s.rsvps, id] })),
      markRead: (id) => set((s) => ({ readNews: { ...s.readNews, [id]: true } })),
      markAlertsSeen: (ids) => set((s) => ({ seenAlerts: { ...s.seenAlerts, ...Object.fromEntries(ids.map((i) => [i, true])) } })),
      markNotified: (key) => set((s) => ({ notified: { ...s.notified, [key]: Date.now() } })),
      addRecentSearch: (q) => set((s) => ({ recentSearches: [q, ...s.recentSearches.filter((x) => x !== q)].slice(0, 6) })),
    }),
    {
      name: 'xmux-v1',
      storage: createJSONStorage(() => {
        try {
          localStorage.setItem('__xmux', '1');
          localStorage.removeItem('__xmux');
          return localStorage;
        } catch {
          const mem = new Map<string, string>();
          return { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v), removeItem: (k) => void mem.delete(k) };
        }
      }),
      partialize: (s) => ({
        onboarded: s.onboarded, settings: s.settings, timetable: s.timetable, favourites: s.favourites, stallRatings: s.stallRatings,
        reviews: s.reviews, helpfulVotes: s.helpfulVotes, posts: s.posts, liked: s.liked, joinedClubs: s.joinedClubs, rsvps: s.rsvps,
        readNews: s.readNews, seenAlerts: s.seenAlerts, notified: s.notified, gpa: s.gpa, recentSearches: s.recentSearches,
      }),
      merge: (persisted, current) => {
        const p = persisted as Partial<State>;
        return { ...current, ...p, settings: { ...current.settings, ...(p.settings ?? {}) } };
      },
    },
  ),
);

export const uid = () => Math.random().toString(36).slice(2, 10);
