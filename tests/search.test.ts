import { describe, expect, it } from 'vitest';
import { normalize } from '../src/utils/text';
import { search, sortEntries, matchesFilters } from '../src/utils/search';
import { allEntries, isCurrentTrend, trends, trendMonths } from '../src/data';

describe('検索の正規化', () => {
  it('カタカナ・ひらがな・全角半角・大文字小文字を同一視する', () => {
    expect(normalize('ゴシック')).toBe(normalize('ごしっく'));
    expect(normalize('ＤＥＮＩＭ')).toBe(normalize('denim'));
  });
});

describe('全文検索', () => {
  it('ひらがなでカタカナの項目が見つかる', () => {
    const { results } = search(allEntries, 'ごしっく');
    expect(results.some((e) => e.id === 'gothic')).toBe(true);
  });
  it('関連度順ソートで名前一致が上位に来る', () => {
    const { results, scores } = search(allEntries, 'デニム');
    expect(results.length).toBeGreaterThan(3);
    const sorted = sortEntries(results, 'relevance', {}, scores);
    expect(sorted[0].name).toContain('デニム');
    expect(sorted[1].name).toContain('デニム');
  });
  it('複数語はAND検索になる', () => {
    const a = search(allEntries, 'デニム').results.length;
    const b = search(allEntries, 'デニム ジャケット').results.length;
    expect(b).toBeLessThanOrEqual(a);
  });
  it('髪型も検索できる（ひらがな・別名）', () => {
    expect(search(allEntries, 'ついんてーる').results.some((e) => e.kind === 'hairstyle' && e.id === 'twin-tail')).toBe(true);
    expect(search(allEntries, 'ツインテ').results.some((e) => e.id === 'twin-tail')).toBe(true);
  });
  it('メイクも検索できる（別名）', () => {
    expect(search(allEntries, 'ビューラー').results.some((e) => e.kind === 'makeup' && e.id === 'eyelash-curler')).toBe(true);
    expect(search(allEntries, '地雷メイク').results.some((e) => e.id === 'jirai-makeup')).toBe(true);
  });
  it('該当なしは0件', () => {
    expect(search(allEntries, 'zzzzzzzzqqq').results).toEqual([]);
  });
  it('フィルタ：トレンド／基礎知識の区別とVRChat', () => {
    const t = allEntries.filter((e) => matchesFilters(e, { knowledge: 'trend' }));
    expect(t.every((e) => e.kind === 'trend')).toBe(true);
    const b = allEntries.filter((e) => matchesFilters(e, { knowledge: 'basic' }));
    expect(b.some((e) => e.kind === 'trend')).toBe(false);
    expect(allEntries.filter((e) => matchesFilters(e, { vrchat: true })).every((e) => e.attributes.vrchat)).toBe(true);
  });
  it('五十音順ソート', () => {
    const sorted = sortEntries(allEntries.filter((e) => e.kind === 'style'), 'reading');
    for (let i = 1; i < sorted.length; i++) expect(sorted[i - 1].reading.localeCompare(sorted[i].reading, 'ja') <= 0).toBe(true);
  });
});

describe('トレンドの鮮度ルール', () => {
  it('「最新」は最新月の current のみ', () => {
    for (const t of trends) {
      if (isCurrentTrend(t)) {
        expect(t.status).toBe('current');
        expect(t.archived).toBe(false);
        expect(t.targetMonth).toBe(trendMonths[0]);
      }
    }
    expect(trends.some(isCurrentTrend)).toBe(true);
  });
  it('過去月のトレンドは最新扱いにならない', () => {
    const old = { ...trends[0], targetMonth: '2000-01' };
    expect(isCurrentTrend(old)).toBe(false);
  });
});
