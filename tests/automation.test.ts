import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { isAllowed, parseRobots } from '../scripts/lib/robots';
import { collect, parseFeed, toSnippet, type CollectedFile, type SourcesConfig } from '../scripts/collect/collect';
import { buildTrends, copyProblems, type Draft } from '../scripts/lib/trend-build';
import { evaluateChanges } from '../scripts/lib/automerge';
import { archiveTrend } from '../scripts/lib/archive';
import { loadAll } from '../scripts/lib/data-io';
import { findDuplicates } from '../scripts/lib/duplicates';
import type { Trend } from '../src/data/schema';

const existing = loadAll().flatMap((f) => (f.data ? [f.data] : []));

describe('robots.txt', () => {
  const txt = `User-agent: *\nDisallow: /private/\nAllow: /private/feed\n\nUser-agent: FashionStudyGallery-Bot\nDisallow: /feed-blocked\n`;
  it('自分用のグループがあればそれを使う', () => {
    const r = parseRobots(txt, 'FashionStudyGallery-Bot');
    expect(isAllowed(r, '/feed-blocked')).toBe(false);
    expect(isAllowed(r, '/private/x')).toBe(true);
  });
  it('* グループの最長一致・Allow優先', () => {
    const r = parseRobots(txt, 'OtherBot');
    expect(isAllowed(r, '/private/x')).toBe(false);
    expect(isAllowed(r, '/private/feed')).toBe(true);
    expect(isAllowed(r, '/news')).toBe(true);
  });
  it('ワイルドカードと $', () => {
    const r = parseRobots('User-agent: *\nDisallow: /*.xml$\n', 'x');
    expect(isAllowed(r, '/feed.xml')).toBe(false);
    expect(isAllowed(r, '/feed.xml?x=1')).toBe(true);
  });
});

const feed = { id: 'f', name: 'Feed', url: 'https://example.com/feed', lang: 'ja', topic: 'fashion' };
describe('フィード解析', () => {
  it('RSS 2.0', () => {
    const xml = `<?xml version="1.0"?><rss><channel><item><title>題名A</title><link>https://example.com/a</link><pubDate>Mon, 01 Dec 2026 00:00:00 GMT</pubDate><description><![CDATA[<p>本文の<b>要約</b></p>]]></description></item></channel></rss>`;
    const items = parseFeed(xml, feed, 100);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ title: '題名A', url: 'https://example.com/a', publishedAt: '2026-12-01', snippet: '本文の 要約' });
  });
  it('Atom', () => {
    const xml = `<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>T</title><link rel="alternate" href="https://example.com/b"/><updated>2026-12-02T00:00:00Z</updated><summary>S</summary></entry></feed>`;
    expect(parseFeed(xml, feed, 100)[0]).toMatchObject({ url: 'https://example.com/b', publishedAt: '2026-12-02' });
  });
  it('http や不正URLの項目は除外', () => {
    const xml = `<rss><channel><item><title>x</title><link>http://insecure.example.com/</link></item></channel></rss>`;
    expect(parseFeed(xml, feed, 100)).toEqual([]);
  });
  it('要約は上限文字数で切り詰める（本文を保存しない）', () => {
    expect(toSnippet('あ'.repeat(500), 200)).toHaveLength(201);
  });
});

describe('収集（ローカルHTTPサーバーで実通信）', () => {
  let server: http.Server;
  let base = '';
  beforeAll(async () => {
    server = http.createServer((req, res) => {
      if (req.url === '/robots.txt') return res.end('User-agent: *\nDisallow: /blocked\n');
      if (req.url === '/ok.xml')
        return res.end(`<rss><channel>${[1, 2, 3].map((i) => `<item><title>記事${i}</title><link>https://example.com/${i}</link><pubDate>${new Date().toUTCString()}</pubDate><description>要約${i}</description></item>`).join('')}<item><title>古い記事</title><link>https://example.com/old</link><pubDate>Mon, 01 Jan 2001 00:00:00 GMT</pubDate></item></channel></rss>`);
      if (req.url === '/blocked') return res.end('<rss/>');
      res.statusCode = 500;
      res.end();
    });
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => server.close());
  it('robots.txt を守り、期間外の記事を除外し、失敗を記録する', async () => {
    const cfg: SourcesConfig = {
      userAgentToken: 'FashionStudyGallery-Bot', maxItemsPerFeed: 30, maxAgeDays: 45, snippetMaxChars: 200,
      minFeedsOk: 1, minItems: 1, requestIntervalMs: 0, allowedSourceDomains: [],
      feeds: [
        { id: 'ok', name: 'OK', url: `${base}/ok.xml`, lang: 'ja', topic: 'fashion' },
        { id: 'blocked', name: 'B', url: `${base}/blocked`, lang: 'ja', topic: 'fashion' },
        { id: 'err', name: 'E', url: `${base}/err.xml`, lang: 'ja', topic: 'fashion' },
      ],
    };
    const r = await collect(cfg, '2026-12');
    expect(r.feeds.map((f) => f.status)).toEqual(['ok', 'robots-disallowed', 'error']);
    expect(r.items.map((i) => i.title)).toEqual(['記事1', '記事2', '記事3']);
  });
});

const collected: CollectedFile = {
  targetMonth: '2099-01',
  collectedAt: '2099-01-01',
  feeds: [],
  items: [
    { feedId: 'a', publisher: 'A', lang: 'ja', topic: 'fashion', title: 'シアー素材が人気に', url: 'https://a.example.com/1', snippet: '透け感のある素材を多くのブランドが採用した。', publishedAt: '2098-12-20' },
    { feedId: 'b', publisher: 'B', lang: 'en', topic: 'fashion', title: 'Sheer is in', url: 'https://b.example.com/2', snippet: 'Designers love sheer.' },
    { feedId: 'b', publisher: 'B', lang: 'en', topic: 'fashion', title: 'Another', url: 'https://b.example.com/3', snippet: 'x' },
  ],
};
const draft = (over: Partial<Draft> = {}): Draft => ({
  id: 'sheer-layering', name: 'シアー素材の重ね着', reading: 'しあーそざいのかさねぎ', aliases: [],
  summary: '透ける素材を重ねて軽やかに見せる着こなしが注目されています。',
  description: '国内外の媒体で、透け感のある素材を重ねるスタイルが紹介されています。下に着る服の色が見えるので、重ね方で印象を変えられます。',
  tags: ['素材'], trendType: 'material', gender: ['unisex'], formality: 'casual', era: 'modern', level: 'beginner', vrchat: true,
  reasons: ['複数の媒体で紹介'], features: ['透け感'], examples: ['シアーシャツ＋白T'], colors: [{ name: '白', hex: '#ffffff' }],
  relatedStyles: ['mode', 'no-such-style'], relatedTerms: [], relatedItems: [], relatedTechniques: [], relatedHairstyles: [], relatedMakeup: [],
  sourceIndexes: [0, 1], confidence: 'high', proposedStatus: 'current', ...over,
});
const ctx = { collected, existing, today: '2099-01-01', allowedDomains: [] as string[] };

describe('AI生成結果の変換と安全チェック', () => {
  it('出典は収集記事の番号からのみ作られ、存在しない関連IDは除外される', () => {
    const r = buildTrends([draft({ sourceIndexes: [0, 1, 42] })], ctx);
    expect(r.rejected).toEqual([]);
    const t = r.trends[0];
    expect(t.sources.map((s) => s.url)).toEqual(['https://a.example.com/1', 'https://b.example.com/2']);
    expect(t.sources.every((s) => s.accessedAt === '2099-01-01')).toBe(true);
    expect(t.related.styles).toEqual(['mode']);
    expect(t.status).toBe('current');
    expect(t.generatedBy).toBe('ai');
    expect(t.verification).toBe('unverified');
  });
  it('情報源が1ドメインなら「要観察」に格下げ', () => {
    const t = buildTrends([draft({ sourceIndexes: [1, 2] })], ctx).trends[0];
    expect(t.status).toBe('watch');
    expect(t.confidence).toBe('medium');
  });
  it('信頼度 low は current にしない', () => {
    expect(buildTrends([draft({ confidence: 'low' })], ctx).trends[0].status).toBe('watch');
  });
  it('出典がなければ除外', () => {
    const r = buildTrends([draft({ sourceIndexes: [99] })], ctx);
    expect(r.trends).toEqual([]);
    expect(r.rejected[0].reasons.join()).toContain('出典');
  });
  it('許可ドメイン外の出典は使わない', () => {
    const r = buildTrends([draft()], { ...ctx, allowedDomains: ['a.example.com'] });
    expect(r.trends[0].sources).toHaveLength(1);
    expect(r.trends[0].status).toBe('watch');
  });
  it('収集文の転載を検出して除外', () => {
    const copied = '透け感のある素材を多くのブランドが採用した。シアー素材が人気に。';
    expect(copyProblems([copied], collected).length).toBeGreaterThan(0);
    expect(buildTrends([draft({ description: copied + copied })], ctx).trends).toEqual([]);
  });
  it('既存IDと衝突したら月を付けて別IDにする', () => {
    const t = buildTrends([draft({ id: 'fw26-deep-colors', name: '別名' })], ctx).trends[0];
    expect(t.id).toBe('fw26-deep-colors-209901');
  });
  it('生成結果は重複チェックを通る', () => {
    const r = buildTrends([draft()], ctx);
    expect(findDuplicates([...existing, ...r.trends]).filter((f) => f.level === 'error')).toEqual([]);
  });
});

describe('トレンドのアーカイブ', () => {
  const t = existing.find((e) => e.kind === 'trend' && e.status === 'current') as Trend;
  it('対象月より前の current/watch をアーカイブ', () => {
    const a = archiveTrend(t, '2099-01', '2099-01-01')!;
    expect(a).toMatchObject({ status: 'archived', archived: true, updatedAt: '2099-01-01' });
  });
  it('同じ月・定番化済みはそのまま', () => {
    expect(archiveTrend(t, t.targetMonth, '2099-01-01')).toBeNull();
    expect(archiveTrend({ ...t, status: 'established' }, '2099-01', '2099-01-01')).toBeNull();
  });
});

describe('自動マージ判定', () => {
  const json = (o: object) => JSON.stringify(o);
  const files: Record<string, string> = {
    'base:data/trends/2026/12/a.json': json({ id: 'a', status: 'current', archived: false, updatedAt: '2026-12-01', name: 'A' }),
    'head:data/trends/2026/12/a.json': json({ id: 'a', status: 'archived', archived: true, updatedAt: '2027-01-01', name: 'A' }),
    'base:data/trends/2026/12/b.json': json({ id: 'b', name: 'B', status: 'current' }),
    'head:data/trends/2026/12/b.json': json({ id: 'b', name: '改変', status: 'current' }),
  };
  const read = (ref: 'base' | 'head', p: string) => files[`${ref}:${p}`] ?? null;
  it('新規トレンド追加とアーカイブ化のみなら可', () => {
    expect(evaluateChanges([{ status: 'A', path: 'data/trends/2027/01/new-trend.json' }, { status: 'M', path: 'data/trends/2026/12/a.json' }], read)).toEqual([]);
  });
  it('既存トレンドの内容変更は不可', () => {
    expect(evaluateChanges([{ status: 'M', path: 'data/trends/2026/12/b.json' }], read).join()).toContain('name');
  });
  it('基礎知識・設定・ワークフローの変更は不可', () => {
    for (const p of ['data/fashion-styles/mode.json', '.github/workflows/deploy.yml', 'config/sources.json', 'src/App.tsx', 'package.json'])
      expect(evaluateChanges([{ status: 'M', path: p }], read).length).toBeGreaterThan(0);
  });
  it('削除・リネームは不可', () => {
    expect(evaluateChanges([{ status: 'D', path: 'data/trends/2026/12/a.json' }], read).length).toBe(1);
    expect(evaluateChanges([{ status: 'R100', oldPath: 'data/trends/2026/12/a.json', path: 'data/trends/2026/12/c.json' }], read).length).toBe(1);
  });
  it('大量追加・空の差分は不可', () => {
    const many = Array.from({ length: 13 }, (_, i) => ({ status: 'A', path: `data/trends/2027/01/t${i}.json` }));
    expect(evaluateChanges(many, read).length).toBeGreaterThan(0);
    expect(evaluateChanges([], read).length).toBeGreaterThan(0);
  });
});
