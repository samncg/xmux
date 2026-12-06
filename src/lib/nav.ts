import { useStore, type Tab } from './store';

const go = (tab: Tab, stack: { name: string; params?: Record<string, unknown> }[]) =>
  useStore.setState((s) => ({ tab, searchOpen: false, stacks: { ...s.stacks, [tab]: stack } }));

export const openAlert = (id: string) => go('more', [{ name: 'alerts' }, { name: 'alert', params: { id } }]);
export const openAlerts = () => go('more', [{ name: 'alerts' }]);
export const openNews = () => go('more', [{ name: 'news' }]);
export const openArticle = (id: string) => go('more', [{ name: 'news' }, { name: 'article', params: { id } }]);
export const openOutlet = (id: string) => go('food', [{ name: 'outlet', params: { id } }]);
export const openLecturer = (id: string) => go('more', [{ name: 'lecturers' }, { name: 'lecturer', params: { id } }]);
export const openClub = (id: string) => go('community', [{ name: 'club', params: { id } }]);
export const openPost = (id: string) => go('community', [{ name: 'post', params: { id } }]);
export const openMore = (name: string) => go('more', [{ name }]);
export const openTimetableImport = () => go('timetable', [{ name: 'import' }]);
