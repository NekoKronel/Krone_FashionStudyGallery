import type { Entry } from '../data/schema';
import { normalize } from './text';

export interface SearchFilters {
  kind?: string; // style | term | item | technique | trend
  group?: string;
  gender?: string;
  formality?: string;
  era?: string;
  level?: string;
  vrchat?: boolean;
  knowledge?: 'basic' | 'trend';
  tag?: string;
}

export type SortKey = 'relevance' | 'reading' | 'newest' | 'category' | 'month' | 'popular';

interface Indexed {
  e: Entry;
  name: string;
  reading: string;
  aliases: string;
  tags: string;
  body: string;
}

const cache = new WeakMap<Entry[], Indexed[]>();
function build(entries: Entry[]): Indexed[] {
  let idx = cache.get(entries);
  if (!idx) {
    idx = entries.map((e) => ({
      e,
      name: normalize(e.name),
      reading: normalize(e.reading),
      aliases: normalize(e.aliases.join(' ')),
      tags: normalize(e.tags.join(' ')),
      body: normalize(
        [e.summary, e.description, 'group' in e ? e.group : '', 'history' in e ? e.history : '', 'whatIs' in e ? e.whatIs : '', 'features' in e ? e.features.join(' ') : ''].join(' '),
      ),
    }));
    cache.set(entries, idx);
  }
  return idx;
}

function score(x: Indexed, terms: string[]): number {
  let total = 0;
  for (const t of terms) {
    let s = 0;
    if (x.name === t || x.reading === t) s = 100;
    else if (x.name.startsWith(t) || x.reading.startsWith(t)) s = 60;
    else if (x.name.includes(t) || x.reading.includes(t)) s = 40;
    else if (x.aliases.includes(t)) s = 35;
    else if (x.tags.includes(t)) s = 25;
    else if (x.body.includes(t)) s = 10;
    if (s === 0) return 0; // AND 検索
    total += s;
  }
  return total;
}

export function matchesFilters(e: Entry, f: SearchFilters): boolean {
  if (f.kind && e.kind !== f.kind) return false;
  if (f.group && !('group' in e && e.group === f.group) && !(e.kind === 'trend' && e.trendType === f.group)) return false;
  if (f.gender && !e.attributes.gender.includes(f.gender as never)) return false;
  if (f.formality && e.attributes.formality !== f.formality && e.attributes.formality !== 'both') return false;
  if (f.era && e.attributes.era !== f.era) return false;
  if (f.level && e.attributes.level !== f.level) return false;
  if (f.vrchat && !e.attributes.vrchat) return false;
  if (f.knowledge === 'basic' && e.kind === 'trend') return false;
  if (f.knowledge === 'trend' && e.kind !== 'trend') return false;
  if (f.tag && !e.tags.includes(f.tag)) return false;
  return true;
}

const ja = new Intl.Collator('ja');
const KIND_ORDER = ['style', 'term', 'item', 'technique', 'hairstyle', 'makeup', 'trend'];

export function sortEntries(list: Entry[], key: SortKey, views: Record<string, number> = {}, scores?: Map<Entry, number>): Entry[] {
  const arr = [...list];
  const byReading = (a: Entry, b: Entry) => ja.compare(a.reading, b.reading);
  switch (key) {
    case 'reading':
      return arr.sort(byReading);
    case 'newest':
      return arr.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.updatedAt.localeCompare(a.updatedAt) || byReading(a, b));
    case 'category':
      return arr.sort(
        (a, b) =>
          KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) ||
          ja.compare('group' in a ? a.group : '', 'group' in b ? b.group : '') ||
          byReading(a, b),
      );
    case 'month':
      return arr.sort((a, b) => {
        const ma = a.kind === 'trend' ? a.targetMonth : '0000-00';
        const mb = b.kind === 'trend' ? b.targetMonth : '0000-00';
        return mb.localeCompare(ma) || byReading(a, b);
      });
    case 'popular':
      return arr.sort((a, b) => (views[`${b.kind}:${b.id}`] ?? 0) - (views[`${a.kind}:${a.id}`] ?? 0) || byReading(a, b));
    case 'relevance':
    default:
      return scores ? arr.sort((a, b) => (scores.get(b) ?? 0) - (scores.get(a) ?? 0) || byReading(a, b)) : arr.sort(byReading);
  }
}

export function search(entries: Entry[], query: string, filters: SearchFilters = {}): { results: Entry[]; scores: Map<Entry, number> } {
  const terms = query.split(/[\s　]+/).map(normalize).filter(Boolean);
  const scores = new Map<Entry, number>();
  const results: Entry[] = [];
  for (const x of build(entries)) {
    if (!matchesFilters(x.e, filters)) continue;
    const s = terms.length ? score(x, terms) : 1;
    if (s > 0) {
      scores.set(x.e, s);
      results.push(x.e);
    }
  }
  return { results, scores };
}
