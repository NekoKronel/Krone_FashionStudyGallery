// 表示ラベルと列挙値の定義。スキーマ（zod）とサイト表示の両方から参照する。
// ここに値を追加すると、データ検証とUIの両方に反映される。

export const STYLE_GROUPS = {
  casual: 'カジュアル系',
  street: 'ストリート系',
  mode: 'モード・きれいめ系',
  girly: 'ガーリー・フェミニン系',
  gender: 'メンズ・レディース・ジェンダーレス系',
  subculture: 'サブカル・個性派系',
  fantasy: 'ファンタジー・創作系',
} as const;

export const TERM_GROUPS = {
  silhouette: '服の形状・シルエット',
  material: '素材・生地',
  detail: '装飾・ディテール',
  jargon: 'ファッション専門用語',
  culture: '歴史・文化・その他',
} as const;

export const ITEM_GROUPS = {
  tops: 'トップス',
  inner: 'インナー',
  outer: 'アウター',
  bottoms: 'ボトムス',
  onepiece: 'ワンピース',
  shoes: '靴',
  bag: 'バッグ',
  hat: '帽子',
  accessory: 'アクセサリー',
} as const;

export const TECHNIQUE_GROUPS = {
  color: '配色・色彩',
  silhouette: 'シルエット',
  layered: 'レイヤード',
  accessory: '小物・アクセサリー',
  concept: 'コーディネートの考え方',
  vrchat: 'VRChat・アバター改変向け',
} as const;

export const TREND_TYPES = {
  genre: 'ジャンル',
  coordinate: 'コーディネート',
  color: 'カラー',
  material: '素材',
  item: 'アイテム',
  term: '用語',
  vrchat: 'VRChat・バーチャル',
} as const;

export const TREND_STATUS = {
  current: '注目中',
  watch: '要観察（情報源不足）',
  archived: 'アーカイブ',
  established: '定番化（基礎知識へ移行候補）',
} as const;

export const CONFIDENCE = {
  high: '高',
  medium: '中',
  low: '低',
} as const;

export const GENDER = {
  mens: 'メンズ',
  ladies: 'レディース',
  unisex: 'ユニセックス',
} as const;

export const FORMALITY = {
  casual: 'カジュアル',
  formal: 'フォーマル',
  both: 'カジュアル〜フォーマル',
} as const;

export const ERA = {
  modern: '現代',
  classic: 'クラシック',
  fantasy: 'ファンタジー',
} as const;

export const LEVEL = {
  beginner: '初心者向け',
  intermediate: '中級者向け',
  advanced: '上級者向け',
} as const;

export const VERIFICATION = {
  verified: '確認済み',
  'source-linked': '出典紐付け済み',
  unverified: '未確認',
} as const;

export const KINDS = {
  style: 'ジャンル・コーディネート',
  term: 'ファッション用語',
  item: 'アイテム',
  technique: 'テクニック',
  trend: '最新トレンド',
} as const;

export const KIND_PATHS = {
  style: '/styles',
  term: '/terms',
  item: '/items',
  technique: '/techniques',
  trend: '/trends',
} as const;

export type StyleGroup = keyof typeof STYLE_GROUPS;
export type TermGroup = keyof typeof TERM_GROUPS;
export type ItemGroup = keyof typeof ITEM_GROUPS;
export type TechniqueGroup = keyof typeof TECHNIQUE_GROUPS;
export type TrendType = keyof typeof TREND_TYPES;
export type TrendStatus = keyof typeof TREND_STATUS;
export type Confidence = keyof typeof CONFIDENCE;
export type Kind = keyof typeof KINDS;

export const keysOf = <T extends Record<string, string>>(o: T) =>
  Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];
