// 前月以前の「注目中／要観察」トレンドをアーカイブ扱いにする（削除はしない）
import type { Trend } from '../../src/data/schema';

/** アーカイブ時に変更してよいフィールド（自動マージ判定でも使用） */
export const ARCHIVE_FIELDS = ['status', 'archived', 'updatedAt'] as const;

export function archiveTrend(t: Trend, targetMonth: string, today: string): Trend | null {
  if (t.targetMonth >= targetMonth) return null;
  if (t.archived || t.status === 'archived' || t.status === 'established') return null;
  return { ...t, status: 'archived', archived: true, updatedAt: today };
}
