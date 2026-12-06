// 出典URLのリンク切れチェック
//   npm run check:links            … 全データ
//   npm run check:links -- --trends … トレンドのみ
//   npm run check:links -- --strict … リンク切れがあれば終了コード1
// 403/429（ボット拒否・レート制限）は「確認不能」として警告扱いにする。
import { loadAll } from '../lib/data-io';
import { httpFetch } from '../lib/http';

const args = process.argv.slice(2);
const onlyTrends = args.includes('--trends');
const strict = args.includes('--strict');

const urls = new Map<string, string[]>();
for (const f of loadAll()) {
  if (!f.data || (onlyTrends && f.data.kind !== 'trend')) continue;
  for (const s of f.data.sources) urls.set(s.url, [...(urls.get(s.url) ?? []), f.rel]);
}

async function check(url: string): Promise<{ status: number | string }> {
  for (const method of ['HEAD', 'GET'] as const) {
    try {
      const res = await httpFetch(url, { method, timeoutMs: 15000 });
      await res.body?.cancel();
      if (method === 'HEAD' && (res.status === 405 || res.status === 403 || res.status >= 500)) continue;
      return { status: res.status };
    } catch (e) {
      if (method === 'GET') return { status: (e as Error).name === 'TimeoutError' ? 'timeout' : 'network-error' };
    }
  }
  return { status: 'unknown' };
}

const list = [...urls.keys()];
const broken: string[] = [];
const unknown: string[] = [];
const CONCURRENCY = 6;
let idx = 0;
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    while (idx < list.length) {
      const url = list[idx++];
      const { status } = await check(url);
      const where = urls.get(url)!.slice(0, 3).join(', ');
      if (status === 404 || status === 410) broken.push(`${status} ${url} (${where})`);
      else if (typeof status !== 'number' || status >= 400) unknown.push(`${status} ${url} (${where})`);
    }
  }),
);
for (const u of unknown) console.warn(`⚠ 確認不能: ${u}`);
for (const b of broken) console.error(`✖ リンク切れ: ${b}`);
console.log(`リンクチェック: ${list.length}件 / リンク切れ ${broken.length} / 確認不能 ${unknown.length}`);
process.exit(strict && broken.length ? 1 : 0);
