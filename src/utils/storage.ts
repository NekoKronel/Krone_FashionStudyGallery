// お気に入り・閲覧履歴・閲覧回数をブラウザの LocalStorage に保存する。
// サーバーへは一切送信しない。SSR（事前レンダリング）時は空として扱う。
import { useSyncExternalStore } from 'react';

const KEYS = { fav: 'fsg:favorites', hist: 'fsg:history', views: 'fsg:views' } as const;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => e.key?.startsWith('fsg:') && l();
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener('storage', onStorage);
  };
};

const rawCache = new Map<string, { raw: string | null; val: unknown }>();
function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return fallback;
  }
  const c = rawCache.get(key);
  if (c && c.raw === raw) return c.val as T;
  let val: T = fallback;
  try {
    val = raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    val = fallback;
  }
  rawCache.set(key, { raw, val });
  return val;
}
function write(key: string, val: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(val));
  } catch {
    /* 容量超過・プライベートモード等は無視 */
  }
  emit();
}

const EMPTY_LIST: string[] = [];
const EMPTY_MAP: Record<string, number> = {};

export function useFavorites() {
  const favs = useSyncExternalStore(subscribe, () => read(KEYS.fav, EMPTY_LIST), () => EMPTY_LIST);
  const toggle = (key: string) => {
    const cur = read(KEYS.fav, EMPTY_LIST);
    write(KEYS.fav, cur.includes(key) ? cur.filter((k) => k !== key) : [key, ...cur]);
  };
  return { favs, toggle, has: (key: string) => favs.includes(key) };
}

export function useHistory() {
  return useSyncExternalStore(subscribe, () => read(KEYS.hist, EMPTY_LIST), () => EMPTY_LIST);
}

export function useViews() {
  return useSyncExternalStore(subscribe, () => read(KEYS.views, EMPTY_MAP), () => EMPTY_MAP);
}

export function recordView(key: string) {
  const hist = read(KEYS.hist, EMPTY_LIST).filter((k) => k !== key);
  write(KEYS.hist, [key, ...hist].slice(0, 30));
  const views = { ...read(KEYS.views, EMPTY_MAP) };
  views[key] = (views[key] ?? 0) + 1;
  write(KEYS.views, views);
}

export function clearHistory() {
  write(KEYS.hist, []);
}
