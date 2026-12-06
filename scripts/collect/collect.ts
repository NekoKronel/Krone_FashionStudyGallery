// 月次トレンド情報の収集
//  - config/sources.json の RSS/Atom フィードのみを取得（記事本文は取得しない）
//  - 取得前に robots.txt を確認し、拒否されていればスキップ（robots.txt が 4xx の場合は許可とみなし、5xx・通信失敗は安全側でスキップ）
//  - 保存するのはタイトル・短い要約（最大 snippetMaxChars 文字）・URL・公開日・取得日のみ
//  - 出力: scripts/.out/collected-YYYY-MM.json
import fs from 'node:fs';
import path from 'node:path';
import { XMLParser } from 'fast-xml-parser';
import { httpFetch } from '../lib/http';
import { isAllowed, parseRobots, type RobotsRules } from '../lib/robots';

export interface FeedConfig { id: string; name: string; url: string; lang: string; topic: string; verified?: boolean }
export interface SourcesConfig {
  userAgentToken: string; maxItemsPerFeed: number; maxAgeDays: number; snippetMaxChars: number;
  minFeedsOk: number; minItems: number; requestIntervalMs: number; feeds: FeedConfig[]; allowedSourceDomains: string[];
}
export interface CollectedItem { feedId: string; publisher: string; lang: string; topic: string; title: string; url: string; publishedAt?: string; snippet: string }
export interface CollectedFile {
  targetMonth: string; collectedAt: string;
  feeds: { id: string; status: 'ok' | 'robots-disallowed' | 'error'; count: number; message?: string }[];
  items: CollectedItem[];
}

export const OUT_DIR = path.join(process.cwd(), 'scripts', '.out');
export const loadSourcesConfig = (): SourcesConfig => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'config', 'sources.json'), 'utf8'));

export function currentTargetMonth(now = new Date()) {
  const m = process.env.TARGET_MONTH || now.toISOString().slice(0, 7);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(m)) throw new Error(`TARGET_MONTH は YYYY-MM 形式で指定してください: ${m}`);
  return m;
}

/** HTMLタグ・実体参照を除去して短く切り詰める（本文の転載にならないよう要約の先頭だけ） */
export function toSnippet(html: unknown, max: number): string {
  const s = String(html ?? '')
    .replace(/<!\[CDATA\[|\]\]>/g, '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/\s+/g, ' ')
    .trim();
  return s.length > max ? s.slice(0, max) + '…' : s;
}

const text = (v: unknown): string => {
  if (v == null) return '';
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return String(o['#text'] ?? o['@_href'] ?? '');
  }
  return String(v);
};
const toDate = (v: unknown) => {
  const d = new Date(text(v));
  return isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 10);
};

/** RSS 2.0 / RDF(RSS 1.0) / Atom を共通形式に変換 */
export function parseFeed(xml: string, feed: FeedConfig, snippetMax: number): CollectedItem[] {
  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@_', processEntities: true });
  const doc = parser.parse(xml);
  const arr = <T,>(v: T | T[] | undefined): T[] => (v == null ? [] : Array.isArray(v) ? v : [v]);
  const rssItems = arr(doc?.rss?.channel?.item ?? doc?.['rdf:RDF']?.item);
  const atomEntries = arr(doc?.feed?.entry);
  const out: CollectedItem[] = [];
  for (const it of rssItems as Record<string, unknown>[]) {
    out.push({
      feedId: feed.id, publisher: feed.name, lang: feed.lang, topic: feed.topic,
      title: toSnippet(it.title, 200),
      url: text(it.link).trim(),
      publishedAt: toDate(it.pubDate ?? it['dc:date']),
      snippet: toSnippet(it.description, snippetMax),
    });
  }
  for (const e of atomEntries as Record<string, unknown>[]) {
    const links = arr(e.link as unknown) as Record<string, string>[];
    const link = links.find((l) => !l['@_rel'] || l['@_rel'] === 'alternate') ?? links[0];
    out.push({
      feedId: feed.id, publisher: feed.name, lang: feed.lang, topic: feed.topic,
      title: toSnippet(e.title, 200),
      url: String(link?.['@_href'] ?? '').trim(),
      publishedAt: toDate(e.published ?? e.updated),
      snippet: toSnippet(e.summary ?? e.content, snippetMax),
    });
  }
  return out.filter((i) => i.title && /^https:\/\//.test(i.url));
}

const robotsCache = new Map<string, RobotsRules | 'deny'>();
async function robotsFor(url: URL, token: string): Promise<RobotsRules | 'deny'> {
  const key = url.origin;
  if (robotsCache.has(key)) return robotsCache.get(key)!;
  let rules: RobotsRules | 'deny';
  try {
    const res = await httpFetch(`${url.origin}/robots.txt`, { timeoutMs: 15000 });
    if (res.status >= 500) rules = 'deny';
    else if (res.status >= 400) rules = { allow: [], disallow: [] };
    else rules = parseRobots(await res.text(), token);
  } catch {
    rules = 'deny';
  }
  robotsCache.set(key, rules);
  return rules;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function collect(cfg: SourcesConfig, targetMonth: string, now = new Date()): Promise<CollectedFile> {
  const result: CollectedFile = { targetMonth, collectedAt: now.toISOString().slice(0, 10), feeds: [], items: [] };
  const minDate = new Date(now.getTime() - cfg.maxAgeDays * 86400000).toISOString().slice(0, 10);
  const seen = new Set<string>();
  for (const feed of cfg.feeds) {
    const u = new URL(feed.url);
    const rules = await robotsFor(u, cfg.userAgentToken);
    if (rules === 'deny') {
      result.feeds.push({ id: feed.id, status: 'error', count: 0, message: 'robots.txt を取得できないため安全側でスキップ（通信エラー/5xx）' });
      continue;
    }
    if (!isAllowed(rules, u.pathname + u.search)) {
      result.feeds.push({ id: feed.id, status: 'robots-disallowed', count: 0, message: 'robots.txt で拒否されているためスキップ' });
      continue;
    }
    try {
      const res = await httpFetch(feed.url, { headers: { accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const items = parseFeed(await res.text(), feed, cfg.snippetMaxChars)
        .filter((i) => !i.publishedAt || i.publishedAt >= minDate)
        .filter((i) => (seen.has(i.url) ? false : (seen.add(i.url), true)))
        .slice(0, cfg.maxItemsPerFeed);
      result.items.push(...items);
      result.feeds.push({ id: feed.id, status: 'ok', count: items.length });
    } catch (e) {
      result.feeds.push({ id: feed.id, status: 'error', count: 0, message: (e as Error).message });
    }
    await sleep(cfg.requestIntervalMs);
  }
  return result;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isMain) {
  const cfg = loadSourcesConfig();
  const month = currentTargetMonth();
  const r = await collect(cfg, month);
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const out = path.join(OUT_DIR, `collected-${month}.json`);
  fs.writeFileSync(out, JSON.stringify(r, null, 2) + '\n');
  for (const f of r.feeds) console.log(`${f.status === 'ok' ? '✔' : '✖'} ${f.id}: ${f.status} ${f.count}件 ${f.message ?? ''}`);
  const okFeeds = r.feeds.filter((f) => f.status === 'ok' && f.count > 0).length;
  console.log(`収集結果: ${r.items.length}件（成功フィード ${okFeeds}/${cfg.feeds.length}） → ${path.relative(process.cwd(), out)}`);
  if (okFeeds < cfg.minFeedsOk || r.items.length < cfg.minItems) {
    console.error(`収集件数が不足しています（必要: フィード${cfg.minFeedsOk}件以上・記事${cfg.minItems}件以上）。生成を中止します。`);
    process.exit(1);
  }
}
