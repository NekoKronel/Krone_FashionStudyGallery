import { allEntries, entryPath, trendMonths } from './data';

/** 事前レンダリング（静的HTML生成）の対象となる全URL */
export function routes(): string[] {
  const fixed = ['/', '/styles', '/terms', '/items', '/techniques', '/hairstyles', '/makeup', '/trends', '/trends/archive', '/search', '/mypage', '/random', '/beginners', '/about'];
  return [...fixed, ...trendMonths.map((m) => `/trends/${m}`), ...allEntries.map((e) => entryPath(e))];
}
