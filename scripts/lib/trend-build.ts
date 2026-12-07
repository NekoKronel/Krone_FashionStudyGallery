// AI生成ドラフト → トレンドJSON への変換と安全チェック（APIを呼ばない純粋関数。テスト対象）
import { z } from 'zod';
import { trendSchema, type Entry, type Trend } from '../../src/data/schema';
import { TREND_TYPES, GENDER, FORMALITY, ERA, LEVEL, CONFIDENCE, keysOf } from '../../src/data/labels';
import { domainOf, trendPublishProblems } from './data-io';
import { containment, ngrams, normKey } from './duplicates';
import type { CollectedFile } from '../collect/collect';

/** モデルに返させる構造（制約は後段で検証する） */
export const draftSchema = z.object({
  trends: z.array(
    z.object({
      id: z.string().describe('半角英小文字・数字・ハイフンのID（例: quiet-luxury-knit）'),
      name: z.string().describe('日本語の名称'),
      reading: z.string().describe('名称のひらがな読み'),
      aliases: z.array(z.string()),
      summary: z.string().describe('初心者向けの1〜2文の説明（独自の文章）'),
      description: z.string().describe('背景と特徴の詳しい説明（独自の文章、2〜4文）'),
      tags: z.array(z.string()),
      trendType: z.enum(keysOf(TREND_TYPES)),
      gender: z.array(z.enum(keysOf(GENDER))),
      formality: z.enum(keysOf(FORMALITY)),
      era: z.enum(keysOf(ERA)),
      level: z.enum(keysOf(LEVEL)),
      vrchat: z.boolean().describe('VRChat・アバター衣装でも取り入れやすいか'),
      reasons: z.array(z.string()).describe('注目されている理由'),
      features: z.array(z.string()),
      examples: z.array(z.string()).describe('コーディネート例'),
      colors: z.array(z.object({ name: z.string(), hex: z.string().describe('#RRGGBB') })),
      relatedStyles: z.array(z.string()).describe('既存のジャンルID'),
      relatedTerms: z.array(z.string()).describe('既存の用語ID'),
      relatedItems: z.array(z.string()).describe('既存のアイテムID'),
      relatedTechniques: z.array(z.string()).describe('既存のテクニックID'),
      relatedHairstyles: z.array(z.string()).default([]).describe('既存の髪型ID'),
      relatedMakeup: z.array(z.string()).default([]).describe('既存のメイクID'),
      sourceIndexes: z.array(z.number().int()).describe('根拠とした収集記事の番号'),
      confidence: z.enum(keysOf(CONFIDENCE)),
      proposedStatus: z.enum(['current', 'watch']),
    }),
  ),
});
export type Draft = z.infer<typeof draftSchema>['trends'][number];

export interface BuildContext {
  collected: CollectedFile;
  existing: Entry[];
  today: string;
  allowedDomains: string[];
}
export interface BuildResult { trends: Trend[]; rejected: { id: string; reasons: string[] }[]; notes: string[] }

const sanitizeId = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

/** 収集した見出し・要約からの転載（長い一致・高い重複率）を検出 */
export function copyProblems(texts: string[], collected: CollectedFile): string[] {
  const corpus = collected.items.map((i) => normKey(i.title + ' ' + i.snippet)).join('\n');
  const corpusGrams = ngrams(corpus, 10);
  const probs: string[] = [];
  for (const t of texts) {
    const n = normKey(t);
    if (n.length < 20) continue;
    for (let i = 0; i + 30 <= n.length; i += 5) {
      if (corpus.includes(n.slice(i, i + 30))) {
        probs.push(`出典の文章と30文字以上一致する箇所があります: 「${t.slice(0, 40)}…」`);
        break;
      }
    }
    const c = containment(ngrams(t, 10), corpusGrams);
    if (c > 0.35) probs.push(`出典の文章との重複率が高すぎます（${Math.round(c * 100)}%）: 「${t.slice(0, 40)}…」`);
  }
  return probs;
}

export function buildTrends(drafts: Draft[], ctx: BuildContext): BuildResult {
  const { collected, existing, today } = ctx;
  const out: Trend[] = [];
  const rejected: BuildResult['rejected'] = [];
  const notes: string[] = [];
  const ids = (k: Entry['kind']) => new Set(existing.filter((e) => e.kind === k).map((e) => e.id));
  const styleIds = ids('style'), techIds = ids('technique'), hairIds = ids('hairstyle'), makeupIds = ids('makeup');
  const tiIds = new Set([...ids('term'), ...ids('item')]);
  const trendIds = ids('trend');
  const sameMonthNames = new Set(
    existing.filter((e) => e.kind === 'trend' && e.targetMonth === collected.targetMonth).map((e) => normKey(e.name)),
  );
  const allowed = new Set(ctx.allowedDomains);
  const ym = collected.targetMonth.replace('-', '');

  for (const d of drafts) {
    const reasons: string[] = [];
    let id = sanitizeId(d.id);
    if (!id) id = `trend-${ym}-${out.length + 1}`;
    if (trendIds.has(id) || out.some((t) => t.id === id)) id = `${id}-${ym}`;
    if (trendIds.has(id) || out.some((t) => t.id === id)) reasons.push(`ID ${id} が既存と重複`);
    if (sameMonthNames.has(normKey(d.name)) || out.some((t) => normKey(t.name) === normKey(d.name)))
      reasons.push(`同じ月に同名のトレンド「${d.name}」が既にあります`);

    // 出典：収集した記事の番号のみ許可（モデルがURLを作り出すことはできない）
    const src = [...new Set(d.sourceIndexes)]
      .map((i) => collected.items[i])
      .filter((i): i is NonNullable<typeof i> => !!i)
      .filter((i) => allowed.size === 0 || [...allowed].some((a) => domainOf(i.url) === a || domainOf(i.url).endsWith('.' + a)));
    const sources = [...new Map(src.map((i) => [i.url, i])).values()].map((i) => ({
      title: `${i.title}（${i.publisher}）`,
      url: i.url,
      publisher: i.publisher,
      ...(i.publishedAt ? { publishedAt: i.publishedAt } : {}),
      accessedAt: collected.collectedAt,
    }));
    if (sources.length === 0) reasons.push('有効な出典がありません');

    // 公開条件：2ドメイン以上かつ信頼度 low 以外のときのみ current。満たさなければ「要観察」
    const domains = new Set(sources.map((s) => domainOf(s.url)));
    let status: Trend['status'] = d.proposedStatus;
    let confidence = d.confidence;
    if (domains.size < 2) {
      if (status === 'current') notes.push(`${id}: 情報源が${domains.size}ドメインのため「要観察」に変更`);
      status = 'watch';
      if (confidence === 'high') confidence = 'medium';
    }
    if (confidence === 'low') status = 'watch';

    const keep = (list: string[], set: Set<string>, label: string) => {
      const ok = [...new Set(list)].filter((x) => set.has(x));
      const dropped = list.filter((x) => !set.has(x));
      if (dropped.length) notes.push(`${id}: 存在しない${label}IDを除外 ${dropped.join(', ')}`);
      return ok;
    };
    const related = {
      styles: keep(d.relatedStyles, styleIds, 'ジャンル'),
      terms: keep(d.relatedTerms, tiIds, '用語'),
      items: keep(d.relatedItems, tiIds, 'アイテム'),
      techniques: keep(d.relatedTechniques, techIds, 'テクニック'),
      hairstyles: keep(d.relatedHairstyles ?? [], hairIds, '髪型'),
      makeup: keep(d.relatedMakeup ?? [], makeupIds, 'メイク'),
    };

    const candidate = {
      id, name: d.name.trim(), reading: d.reading.trim(), aliases: d.aliases,
      summary: d.summary.trim(), description: d.description.trim(), tags: [...new Set(d.tags)].slice(0, 8),
      attributes: { gender: d.gender.length ? d.gender : ['unisex'], formality: d.formality, era: d.era, level: d.level, vrchat: d.vrchat },
      related, sources, createdAt: today, updatedAt: today, verification: 'unverified',
      kind: 'trend', trendType: d.trendType, targetMonth: collected.targetMonth, fetchedAt: collected.collectedAt,
      status, confidence, archived: false, reasons: d.reasons, features: d.features, examples: d.examples,
      colors: d.colors.filter((c) => /^#[0-9a-fA-F]{6}$/.test(c.hex)), generatedBy: 'ai',
    };
    const parsed = trendSchema.safeParse(candidate);
    if (!parsed.success) for (const i of parsed.error.issues) reasons.push(`スキーマ違反 ${i.path.join('.')}: ${i.message}`);
    else reasons.push(...trendPublishProblems(parsed.data));
    reasons.push(...copyProblems([d.summary, d.description, ...d.reasons, ...d.features, ...d.examples], collected));
    if (reasons.length || !parsed.success) rejected.push({ id, reasons });
    else out.push(parsed.data);
  }
  return { trends: out, rejected, notes };
}
