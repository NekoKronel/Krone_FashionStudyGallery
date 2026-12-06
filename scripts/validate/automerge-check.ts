// PRの差分が自動マージ条件を満たすか判定する
//   BASE_REF（既定 origin/main）と HEAD の差分を調べる。条件外なら終了コード1。
//   データ検証・重複チェック・ビルド・テストの成否はワークフロー側で判定し、すべて成功した場合のみ自動マージする。
import { execFileSync } from 'node:child_process';
import { evaluateChanges, type Change } from '../lib/automerge';

const base = process.env.BASE_REF || 'origin/main';
const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const mergeBase = git('merge-base', base, 'HEAD').trim();
const changes: Change[] = git('diff', '--name-status', '-M', mergeBase, 'HEAD')
  .split('\n')
  .filter(Boolean)
  .map((line) => {
    const [status, a, b] = line.split('\t');
    return b ? { status, oldPath: a, path: b } : { status, path: a };
  });
const read = (ref: 'base' | 'head', p: string) => {
  try {
    return git('show', `${ref === 'base' ? mergeBase : 'HEAD'}:${p}`);
  } catch {
    return null;
  }
};
const problems = evaluateChanges(changes, read);
console.log(`差分: ${changes.length}ファイル（${base} との比較）`);
for (const c of changes) console.log(`  ${c.status}\t${c.path}`);
if (problems.length) {
  console.error('自動マージ不可:');
  for (const p of problems) console.error(`  ✖ ${p}`);
  process.exit(1);
}
console.log('✔ 自動マージ条件（差分ポリシー）を満たしています');
