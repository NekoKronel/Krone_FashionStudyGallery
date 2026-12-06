// 重複チェックCLI：エラーがあれば終了コード1（自動マージを止める）
import { loadAll } from '../lib/data-io';
import { findDuplicates } from '../lib/duplicates';

const entries = loadAll().flatMap((f) => (f.data ? [f.data] : []));
const findings = findDuplicates(entries);
const errors = findings.filter((f) => f.level === 'error');
const warnings = findings.filter((f) => f.level === 'warning');
for (const w of warnings) console.warn(`⚠ ${w.message}`);
for (const e of errors) console.error(`✖ ${e.message}`);
console.log(`重複チェック: ${entries.length}件を確認 / エラー ${errors.length} / 警告 ${warnings.length}`);
process.exit(errors.length ? 1 : 0);
