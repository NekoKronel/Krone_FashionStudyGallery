// 重複検出ロジック（CLI・自動生成・テストで共用）
import type { Entry } from '../../src/data/schema';

/** 比較用の正規化：全角半角統一・小文字化・カタカナ→ひらがな・記号/空白除去・長音除去 */
export function normKey(s: string): string {
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[\s\-‐－–—_・･/／()（）「」『』【】、。,.!！?？:：'"ー〜~]/g, '');
}

/** 文字 n-gram の集合 */
export function ngrams(s: string, n = 3): Set<string> {
  const t = normKey(s);
  const out = new Set<string>();
  for (let i = 0; i + n <= t.length; i++) out.add(t.slice(i, i + n));
  return out;
}

/** Jaccard 類似度 */
export function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

/** a のうち b に含まれる n-gram の割合（転載・コピー検出用） */
export function containment(a: Set<string>, b: Set<string>): number {
  if (!a.size) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / a.size;
}

export interface DupFinding { level: 'error' | 'warning'; message: string }

const label = (e: Entry) => `${e.kind}:${e.id}`;

/**
 * 重複チェック
 * - error: 同じ種類の中で名前・別名が正規化後に一致（同一項目の二重登録）
 * - warning: 種類をまたいだ名前一致（例：ジャンル「ゴシック」と用語「ゴシック」）、説明文の高い類似
 */
export function findDuplicates(entries: Entry[], opts: { descThreshold?: number } = {}): DupFinding[] {
  const out: DupFinding[] = [];
  const descThreshold = opts.descThreshold ?? 0.6;
  const names = new Map<string, Entry[]>();
  for (const e of entries) {
    const keys = new Set([e.name, ...e.aliases].map(normKey).filter((k) => k.length >= 2));
    for (const k of keys) {
      const list = names.get(k) ?? [];
      list.push(e);
      names.set(k, list);
    }
  }
  const seen = new Set<string>();
  for (const [k, list] of names) {
    if (list.length < 2) continue;
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i], b = list[j];
        if (a === b) continue;
        const pair = [label(a), label(b)].sort().join('|') + k;
        if (seen.has(pair)) continue;
        seen.add(pair);
        // トレンド同士は別の月なら同名でもよい（月ごとの記録）
        if (a.kind === 'trend' && b.kind === 'trend' && a.targetMonth !== b.targetMonth) continue;
        // トレンドと基礎知識の同名は「関連」であり重複ではない
        if ((a.kind === 'trend') !== (b.kind === 'trend')) continue;
        const sameKind = a.kind === b.kind || (['term', 'item'].includes(a.kind) && ['term', 'item'].includes(b.kind));
        out.push({
          level: sameKind ? 'error' : 'warning',
          message: `名前/別名「${k}」が重複: ${label(a)} と ${label(b)}`,
        });
      }
  }
  // 説明文の類似（同じ種類のみ）
  const grams = entries.map((e) => ({ e, g: ngrams(e.summary + e.description) }));
  for (let i = 0; i < grams.length; i++)
    for (let j = i + 1; j < grams.length; j++) {
      const a = grams[i], b = grams[j];
      if (a.e.kind !== b.e.kind) continue;
      const s = jaccard(a.g, b.g);
      if (s >= descThreshold) out.push({ level: 'error', message: `説明文が酷似（類似度${s.toFixed(2)}）: ${label(a.e)} と ${label(b.e)}` });
      else if (s >= descThreshold * 0.6) out.push({ level: 'warning', message: `説明文がやや類似（類似度${s.toFixed(2)}）: ${label(a.e)} と ${label(b.e)}` });
    }
  return out;
}
