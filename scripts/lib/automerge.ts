// 自動マージ可否の判定（差分のポリシーチェック）。純粋関数としてテストする。
import { ARCHIVE_FIELDS } from './archive';

export interface Change { status: string; path: string; oldPath?: string }
export interface AutomergeOptions { maxAddedFiles: number; maxChangedFiles: number }
export const DEFAULT_AUTOMERGE: AutomergeOptions = { maxAddedFiles: 12, maxChangedFiles: 60 };

const TREND_FILE = /^data\/trends\/\d{4}\/(0[1-9]|1[0-2])\/[a-z0-9]+(?:-[a-z0-9]+)*\.json$/;

/**
 * 自動マージしてよい差分の条件
 * - 変更は data/trends/YYYY/MM/*.json のみ（設定・ワークフロー・コード・基礎知識データの変更は不可）
 * - 削除・リネームなし
 * - 追加ファイル数・変更ファイル数が上限以内
 * - 既存トレンドの変更はアーカイブ用フィールド（status/archived/updatedAt）のみ、かつ archived への変更のみ
 */
export function evaluateChanges(
  changes: Change[],
  read: (ref: 'base' | 'head', path: string) => string | null,
  opts: AutomergeOptions = DEFAULT_AUTOMERGE,
): string[] {
  const problems: string[] = [];
  if (changes.length === 0) problems.push('変更がありません');
  if (changes.length > opts.maxChangedFiles) problems.push(`変更ファイル数が多すぎます（${changes.length} > ${opts.maxChangedFiles}）`);
  const added = changes.filter((c) => c.status.startsWith('A'));
  if (added.length > opts.maxAddedFiles) problems.push(`追加ファイル数が多すぎます（${added.length} > ${opts.maxAddedFiles}）`);
  for (const c of changes) {
    const s = c.status[0];
    if (s === 'D') { problems.push(`削除は自動マージ不可: ${c.path}`); continue; }
    if (s === 'R' || s === 'C') { problems.push(`リネーム/コピーは自動マージ不可: ${c.oldPath} → ${c.path}`); continue; }
    if (!TREND_FILE.test(c.path)) { problems.push(`許可されていないパスの変更: ${c.path}`); continue; }
    if (s === 'A') continue;
    if (s !== 'M') { problems.push(`想定外の変更種別 ${c.status}: ${c.path}`); continue; }
    const before = read('base', c.path);
    const after = read('head', c.path);
    if (before == null || after == null) { problems.push(`差分を読み取れません: ${c.path}`); continue; }
    let b: Record<string, unknown>, a: Record<string, unknown>;
    try { b = JSON.parse(before); a = JSON.parse(after); } catch { problems.push(`JSONを解析できません: ${c.path}`); continue; }
    const keys = new Set([...Object.keys(b), ...Object.keys(a)]);
    const changed = [...keys].filter((k) => JSON.stringify(b[k]) !== JSON.stringify(a[k]));
    const illegal = changed.filter((k) => !(ARCHIVE_FIELDS as readonly string[]).includes(k));
    if (illegal.length) problems.push(`既存トレンドの内容変更は自動マージ不可（${illegal.join(', ')}）: ${c.path}`);
    else if (changed.length && !(a.status === 'archived' && a.archived === true))
      problems.push(`既存トレンドの変更はアーカイブ化のみ許可: ${c.path}`);
  }
  return problems;
}
