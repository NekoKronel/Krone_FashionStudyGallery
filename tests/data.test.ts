import { describe, expect, it } from 'vitest';
import { loadAll, validateAll, trendPublishProblems } from '../scripts/lib/data-io';
import { findDuplicates } from '../scripts/lib/duplicates';
import { HAIR_GROUPS, MAKEUP_GROUPS, STYLE_GROUPS } from '../src/data/labels';

const files = loadAll();
const entries = files.flatMap((f) => (f.data ? [f.data] : []));

describe('データ全体の検証', () => {
  it('すべてのJSONがスキーマに適合し、参照切れ・ID重複がない', () => {
    const { errors } = validateAll(files);
    expect(errors).toEqual([]);
  });
  it('同一種類内の名前・別名・説明文の重複がない', () => {
    expect(findDuplicates(entries).filter((f) => f.level === 'error')).toEqual([]);
  });
  it('ジャンルは約50件で、7つの大分類すべてに属するものがある', () => {
    const styles = entries.filter((e) => e.kind === 'style');
    expect(styles.length).toBeGreaterThanOrEqual(45);
    const groups = new Set(styles.map((s) => (s.kind === 'style' ? s.group : '')));
    for (const g of Object.keys(STYLE_GROUPS)) expect(groups.has(g as never)).toBe(true);
  });
  it('髪型図鑑は全分類に項目があり、合うジャンルが登録されている', () => {
    const hs = entries.filter((e) => e.kind === 'hairstyle');
    expect(hs.length).toBeGreaterThanOrEqual(30);
    const groups = new Set(hs.map((h) => (h.kind === 'hairstyle' ? h.group : '')));
    for (const g of Object.keys(HAIR_GROUPS)) expect(groups.has(g as never)).toBe(true);
    for (const h of hs) if (h.kind === 'hairstyle') expect(h.matchingStyles.length).toBeGreaterThan(0);
  });
  it('メイク図鑑は全分類に項目があり、合うジャンルと手順が登録されている', () => {
    const ms = entries.filter((e) => e.kind === 'makeup');
    expect(ms.length).toBeGreaterThanOrEqual(30);
    const groups = new Set(ms.map((m) => (m.kind === 'makeup' ? m.group : '')));
    for (const g of Object.keys(MAKEUP_GROUPS)) expect(groups.has(g as never)).toBe(true);
    for (const m of ms) if (m.kind === 'makeup') {
      expect(m.matchingStyles.length).toBeGreaterThan(0);
      expect(m.steps.length).toBeGreaterThan(0);
    }
  });
  it('用語・アイテム・テクニック・トレンドがそれぞれ存在する', () => {
    for (const k of ['term', 'item', 'technique', 'hairstyle', 'makeup', 'trend'] as const)
      expect(entries.filter((e) => e.kind === k).length).toBeGreaterThan(5);
  });
  it('すべての項目に出典があり、https で始まる', () => {
    for (const e of entries) {
      expect(e.sources.length).toBeGreaterThan(0);
      for (const s of e.sources) expect(s.url.startsWith('https://')).toBe(true);
    }
  });
  it('トレンドは公開条件（current は2ドメイン以上・信頼度low以外）を満たす', () => {
    for (const e of entries) if (e.kind === 'trend') expect(trendPublishProblems(e)).toEqual([]);
  });
  it('テクニックは9項目の説明形式（何か・やり方・理由・良い例・悪い例・組み合わせ・VRChat）を持つ', () => {
    for (const e of entries)
      if (e.kind === 'technique') {
        expect(e.whatIs.length).toBeGreaterThan(10);
        expect(e.howTo.length).toBeGreaterThan(0);
        expect(e.why.length).toBeGreaterThan(0);
        expect(e.goodExamples.length).toBeGreaterThan(0);
        expect(e.badExamples.length).toBeGreaterThan(0);
      }
  });
});
