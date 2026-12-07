// data/ 配下の JSON をビルド時に取り込み、サイト全体で使う索引を作る。
// 新しい JSON ファイルを置くだけで自動的に一覧・検索・関連表示に反映される。
import type { Entry, Hairstyle, Item, Makeup, Style, Technique, Term, Trend } from './schema';
import { KIND_PATHS, type Kind } from './labels';

type Mod = { default: unknown } | unknown;
const EMPTY_RELATED = { styles: [], terms: [], items: [], techniques: [], hairstyles: [], makeup: [] };
const unwrap = <T,>(mods: Record<string, Mod>): T[] =>
  Object.keys(mods)
    .sort()
    .map((k) => {
      const m = mods[k] as { default?: unknown };
      const raw = (m && typeof m === 'object' && 'default' in m ? m.default : m) as { related?: object };
      // スキーマの既定値（後から追加した related.hairstyles など）を、古いJSONにも補う
      return { ...raw, related: { ...EMPTY_RELATED, ...raw.related } } as T;
    });

export const styles = unwrap<Style>(import.meta.glob('../../data/fashion-styles/*.json', { eager: true }));
export const terms = unwrap<Term>(import.meta.glob('../../data/fashion-terms/*.json', { eager: true }));
export const items = unwrap<Item>(import.meta.glob('../../data/fashion-items/*.json', { eager: true }));
export const techniques = unwrap<Technique>(import.meta.glob('../../data/techniques/*.json', { eager: true }));
export const hairstyles = unwrap<Hairstyle>(import.meta.glob('../../data/hairstyles/*.json', { eager: true }));
export const makeup = unwrap<Makeup>(import.meta.glob('../../data/makeup/*.json', { eager: true }));
export const trends = unwrap<Trend>(import.meta.glob('../../data/trends/*/*/*.json', { eager: true }));

const ja = new Intl.Collator('ja');
export const byReading = (a: Entry, b: Entry) => ja.compare(a.reading, b.reading);

export const allEntries: Entry[] = [...styles, ...terms, ...items, ...techniques, ...hairstyles, ...makeup, ...trends];

const keyOf = (kind: Kind, id: string) => `${kind}:${id}`;
const index = new Map<string, Entry>();
for (const e of allEntries) index.set(keyOf(e.kind, e.id), e);

export function getEntry(kind: Kind, id: string): Entry | undefined {
  return index.get(keyOf(kind, id));
}

/** 用語IDはアイテム図鑑・用語図鑑のどちらにあってもよい（「用語・アイテム図鑑」として一体で扱う） */
export function findTermOrItem(id: string): Term | Item | undefined {
  return (getEntry('term', id) ?? getEntry('item', id)) as Term | Item | undefined;
}

export function entryPath(e: Pick<Entry, 'kind' | 'id'> & { targetMonth?: string }): string {
  if (e.kind === 'trend') return `/trends/${e.targetMonth}/${e.id}`;
  return `${KIND_PATHS[e.kind]}/${e.id}`;
}

/** 存在するものだけを返す（関連情報が存在しない場合は無理にリンクを作らない） */
export function resolveIds(kind: Kind | 'termOrItem', ids: readonly string[] | undefined): Entry[] {
  const out: Entry[] = [];
  const seen = new Set<string>();
  for (const id of ids ?? []) {
    const e = kind === 'termOrItem' ? findTermOrItem(id) : getEntry(kind, id);
    if (e && !seen.has(e.kind + e.id)) {
      seen.add(e.kind + e.id);
      out.push(e);
    }
  }
  return out;
}

/** o の related のうち、e の種類に対応する参照ID */
function refsTo(e: Entry, o: Entry): string[] {
  switch (e.kind) {
    case 'style': return o.related.styles;
    case 'technique': return o.related.techniques;
    case 'hairstyle': return o.related.hairstyles;
    case 'makeup': return o.related.makeup;
    default: return [...o.related.terms, ...o.related.items];
  }
}

/** ジャンル → そのジャンルに合う髪型（髪型側の matchingStyles から逆引き） */
export function hairstylesForStyle(styleId: string): Hairstyle[] {
  return hairstyles.filter((h) => h.matchingStyles.includes(styleId));
}

/** ジャンル → そのジャンルに合うメイク（メイク側の matchingStyles から逆引き） */
export function makeupForStyle(styleId: string): Makeup[] {
  return makeup.filter((m) => m.matchingStyles.includes(styleId));
}

/** 基礎知識 → 関連トレンド（トレンド側の related から逆引き） */
export function trendsRelatedTo(e: Entry): Trend[] {
  if (e.kind === 'trend') return [];
  const refs = (t: Trend): string[] => refsTo(e, t);
  return trends.filter((t) => refs(t).includes(e.id)).sort((a, b) => b.targetMonth.localeCompare(a.targetMonth));
}

/** 基礎知識同士の逆引き（他の記事から参照されているもの） */
export function backlinks(e: Entry): Entry[] {
  const refs = (o: Entry): string[] => refsTo(e, o);
  return allEntries.filter((o) => o.kind !== 'trend' && o !== e && refs(o).includes(e.id));
}

export const trendMonths: string[] = [...new Set(trends.map((t) => t.targetMonth))].sort().reverse();

/**
 * 「現行トレンド」として表示してよいか。
 * - status が current
 * - archived でない
 * - 対象年月がデータ上の最新月である（＝最新の収集で確認された情報）
 * これを満たさないものは、元の status にかかわらず過去情報として表示する。
 */
export function isCurrentTrend(t: Trend): boolean {
  return t.status === 'current' && !t.archived && t.targetMonth === trendMonths[0];
}

export function formatMonth(m: string): string {
  const [y, mo] = m.split('-');
  return `${y}年${Number(mo)}月`;
}

export const lastUpdated: string = allEntries.reduce((max, e) => (e.updatedAt > max ? e.updatedAt : max), '0000-00-00');
