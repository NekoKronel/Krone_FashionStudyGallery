// データ構造の正式な定義（zod スキーマ）。
// サイト側は `import type` で型のみ参照するため、zod はブラウザ用バンドルに含まれない。
// 検証スクリプト・自動更新スクリプト・テストはこのスキーマで実データを検証する。
import { z } from 'zod';
import {
  CONFIDENCE,
  ERA,
  FORMALITY,
  GENDER,
  HAIR_GROUPS,
  HAIR_LENGTH,
  MAKEUP_GROUPS,
  ITEM_GROUPS,
  LEVEL,
  STYLE_GROUPS,
  TECHNIQUE_GROUPS,
  TERM_GROUPS,
  TREND_STATUS,
  TREND_TYPES,
  VERIFICATION,
  keysOf,
} from './labels';

export const idSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'IDは半角英小文字・数字・ハイフンのみ');
export const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '日付は YYYY-MM-DD 形式');
export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, '対象年月は YYYY-MM 形式');

export const sourceSchema = z.object({
  title: z.string().min(1),
  url: z.string().url().startsWith('https://', '出典URLは https:// で始まる必要があります'),
  publisher: z.string().optional(),
  publishedAt: dateSchema.optional(),
  accessedAt: dateSchema.optional(),
});

export const colorSchema = z.object({
  name: z.string().min(1),
  hex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});

const idList = z.array(idSchema).default([]);

export const attributesSchema = z.object({
  gender: z.array(z.enum(keysOf(GENDER))).min(1),
  formality: z.enum(keysOf(FORMALITY)),
  era: z.enum(keysOf(ERA)),
  level: z.enum(keysOf(LEVEL)),
  vrchat: z.boolean(),
});

export const relatedSchema = z.object({
  styles: idList,
  terms: idList,
  items: idList,
  techniques: idList,
  hairstyles: idList,
  makeup: idList,
});

export const diagramSchema = z.enum([
  'a-line',
  'i-line',
  'y-line',
  'x-line',
  'o-line',
  'color-wheel',
  'balance',
  'layer',
]);

const baseSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  reading: z.string().min(1),
  aliases: z.array(z.string()).default([]),
  /** 初心者向けの簡単な説明 */
  summary: z.string().min(15),
  /** 詳しく知りたい人向けの詳細説明 */
  description: z.string().min(40),
  tags: z.array(z.string().min(1)).min(1),
  attributes: attributesSchema,
  related: relatedSchema.default({ styles: [], terms: [], items: [], techniques: [], hairstyles: [], makeup: [] }),
  sources: z.array(sourceSchema).min(1, '出典は1件以上必要です'),
  createdAt: dateSchema,
  updatedAt: dateSchema,
  verification: z.enum(keysOf(VERIFICATION)),
  diagram: diagramSchema.optional(),
});

export const confusingSchema = z.object({ id: idSchema, difference: z.string().min(5) });

export const styleSchema = baseSchema.extend({
  kind: z.literal('style'),
  group: z.enum(keysOf(STYLE_GROUPS)),
  history: z.string().min(20),
  features: z.array(z.string()).min(1),
  silhouettes: z.array(z.string()).min(1),
  colors: z.array(colorSchema).min(1),
  tops: z.array(z.string()).min(1),
  bottoms: z.array(z.string()).min(1),
  shoes: z.array(z.string()).min(1),
  accessories: z.array(z.string()).min(1),
  points: z.array(z.string()).min(1),
  compatible: idList,
  similar: idList,
  confusing: z.array(confusingSchema).default([]),
  vrchatTips: z.array(z.string()).min(1),
});

export const termSchema = baseSchema.extend({
  kind: z.literal('term'),
  group: z.enum(keysOf(TERM_GROUPS)),
  usage: z.array(z.string()).min(1),
  similarTerms: idList,
  confusingTerms: z.array(confusingSchema).default([]),
  vrchatUsage: z.string().min(5),
});

export const itemSchema = baseSchema.extend({
  kind: z.literal('item'),
  group: z.enum(keysOf(ITEM_GROUPS)),
  usage: z.array(z.string()).min(1),
  similarTerms: idList,
  confusingTerms: z.array(confusingSchema).default([]),
  vrchatUsage: z.string().min(5),
});

export const paletteSchema = z.object({
  label: z.string(),
  good: z.boolean(),
  colors: z.array(colorSchema).min(1),
  note: z.string().optional(),
});

export const techniqueSchema = baseSchema.extend({
  kind: z.literal('technique'),
  group: z.enum(keysOf(TECHNIQUE_GROUPS)),
  whatIs: z.string().min(10),
  howTo: z.array(z.string()).min(1),
  why: z.string().min(10),
  goodExamples: z.array(z.string()).min(1),
  badExamples: z.array(z.string()).min(1),
  combinations: z.array(z.string()).min(1),
  vrchat: z.string().min(5),
  palettes: z.array(paletteSchema).default([]),
});

export const hairstyleSchema = baseSchema.extend({
  kind: z.literal('hairstyle'),
  group: z.enum(keysOf(HAIR_GROUPS)),
  length: z.enum(keysOf(HAIR_LENGTH)),
  /** 由来・広まった経緯 */
  history: z.string().min(20),
  features: z.array(z.string()).min(1),
  /** 美容室での頼み方・伝え方 */
  howToOrder: z.array(z.string()).min(1),
  /** セット・スタイリング・お手入れ */
  styling: z.array(z.string()).min(1),
  /** 似合いやすい人・選び方の目安（断定しない） */
  suitedFor: z.array(z.string()).min(1),
  /** 服装と合わせるときのポイント */
  points: z.array(z.string()).min(1),
  /** 相性の良いファッションジャンル（ジャンル図鑑のID） */
  matchingStyles: idList,
  similar: idList,
  confusing: z.array(confusingSchema).default([]),
  colors: z.array(colorSchema).default([]),
  vrchatTips: z.array(z.string()).min(1),
});

export const makeupSchema = baseSchema.extend({
  kind: z.literal('makeup'),
  group: z.enum(keysOf(MAKEUP_GROUPS)),
  /** 由来・広まった経緯 */
  history: z.string().min(20),
  features: z.array(z.string()).min(1),
  /** やり方・手順 */
  steps: z.array(z.string()).min(1),
  /** 使う道具・アイテム */
  tools: z.array(z.string()).default([]),
  /** うまく仕上げるコツ */
  tips: z.array(z.string()).min(1),
  /** 服装・髪型と合わせるときのポイント */
  points: z.array(z.string()).min(1),
  /** 相性の良いファッションジャンル（ジャンル図鑑のID） */
  matchingStyles: idList,
  similar: idList,
  confusing: z.array(confusingSchema).default([]),
  colors: z.array(colorSchema).default([]),
  /** 肌・目の安全に関する注意（医療的な断定はしない） */
  cautions: z.array(z.string()).default([]),
  vrchatTips: z.array(z.string()).min(1),
});

export const trendSchema = baseSchema.extend({
  kind: z.literal('trend'),
  trendType: z.enum(keysOf(TREND_TYPES)),
  targetMonth: monthSchema,
  fetchedAt: dateSchema,
  status: z.enum(keysOf(TREND_STATUS)),
  confidence: z.enum(keysOf(CONFIDENCE)),
  archived: z.boolean(),
  reasons: z.array(z.string()).min(1),
  features: z.array(z.string()).min(1),
  examples: z.array(z.string()).min(1),
  colors: z.array(colorSchema).default([]),
  generatedBy: z.enum(['human', 'ai']),
});

export type Source = z.infer<typeof sourceSchema>;
export type ColorSwatch = z.infer<typeof colorSchema>;
export type Attributes = z.infer<typeof attributesSchema>;
export type Related = z.infer<typeof relatedSchema>;
export type Diagram = z.infer<typeof diagramSchema>;
export type Style = z.infer<typeof styleSchema>;
export type Term = z.infer<typeof termSchema>;
export type Item = z.infer<typeof itemSchema>;
export type Technique = z.infer<typeof techniqueSchema>;
export type Hairstyle = z.infer<typeof hairstyleSchema>;
export type Makeup = z.infer<typeof makeupSchema>;
export type Trend = z.infer<typeof trendSchema>;
export type Entry = Style | Term | Item | Technique | Hairstyle | Makeup | Trend;

export const schemaByDir = {
  'fashion-styles': styleSchema,
  'fashion-terms': termSchema,
  'fashion-items': itemSchema,
  techniques: techniqueSchema,
  hairstyles: hairstyleSchema,
  makeup: makeupSchema,
  trends: trendSchema,
} as const;
export type DataDir = keyof typeof schemaByDir;
