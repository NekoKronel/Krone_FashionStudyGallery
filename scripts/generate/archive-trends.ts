// 対象月より前のトレンドを archived に更新する（ファイルは残し、トレンド履歴として閲覧可能にする）
import fs from 'node:fs';
import { loadAll } from '../lib/data-io';
import { archiveTrend } from '../lib/archive';
import { currentTargetMonth } from '../collect/collect';

const month = currentTargetMonth();
const today = new Date().toISOString().slice(0, 10);
let n = 0;
for (const f of loadAll()) {
  if (f.data?.kind !== 'trend') continue;
  const next = archiveTrend(f.data, month, today);
  if (!next) continue;
  // 元のキー順を保ったまま書き換える
  const raw = JSON.parse(f.raw);
  raw.status = next.status;
  raw.archived = next.archived;
  raw.updatedAt = next.updatedAt;
  fs.writeFileSync(f.file, JSON.stringify(raw, null, 2) + '\n');
  console.log(`アーカイブ: ${f.rel}`);
  n++;
}
console.log(`${n}件をアーカイブしました（対象月 ${month} より前）`);
