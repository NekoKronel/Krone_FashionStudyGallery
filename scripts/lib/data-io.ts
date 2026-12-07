// data/ 配下のJSONを読み込み・検証する共通処理（検証スクリプト・自動更新・テストで共用）
import fs from 'node:fs';
import path from 'node:path';
import { schemaByDir, type DataDir, type Entry, type Trend } from '../../src/data/schema';

export const ROOT = process.cwd();
export const DATA_DIR = path.join(ROOT, 'data');

export interface LoadedFile { file: string; rel: string; dir: DataDir; raw: string; data?: Entry; errors: string[] }

export function listJson(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const name of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) out.push(...listJson(p));
    else if (name.endsWith('.json')) out.push(p);
  }
  return out;
}

export function loadAll(dataDir = DATA_DIR): LoadedFile[] {
  const out: LoadedFile[] = [];
  for (const dir of Object.keys(schemaByDir) as DataDir[]) {
    for (const file of listJson(path.join(dataDir, dir))) {
      const rel = path.relative(dataDir, file).split(path.sep).join('/');
      const raw = fs.readFileSync(file, 'utf8');
      const lf: LoadedFile = { file, rel, dir, raw, errors: [] };
      let json: unknown;
      try {
        json = JSON.parse(raw);
      } catch (e) {
        lf.errors.push(`JSON構文エラー: ${(e as Error).message}`);
        out.push(lf);
        continue;
      }
      const r = schemaByDir[dir].safeParse(json);
      if (!r.success) {
        for (const i of r.error.issues) lf.errors.push(`${i.path.join('.') || '(root)'}: ${i.message}`);
      } else {
        lf.data = r.data as Entry;
      }
      out.push(lf);
    }
  }
  return out;
}

export const domainOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};

/** トレンドを「注目中(current)」として公開してよいかの条件 */
export function trendPublishProblems(t: Trend): string[] {
  const p: string[] = [];
  const domains = new Set(t.sources.map((s) => domainOf(s.url)));
  if (t.status === 'current') {
    if (domains.size < 2) p.push('current のトレンドには2つ以上の異なるドメインの出典が必要です');
    if (t.confidence === 'low') p.push('信頼度 low のトレンドを current にはできません');
    if (t.archived) p.push('archived=true のトレンドを current にはできません');
  }
  if (t.sources.some((s) => !s.accessedAt)) p.push('トレンドの出典には accessedAt（参照日）が必要です');
  if (t.fetchedAt.slice(0, 7) < t.targetMonth) p.push('情報取得日が対象年月より前になっています');
  return p;
}

/** データ全体の整合性検証。エラー（自動マージ不可）と警告を返す */
export function validateAll(files: LoadedFile[]): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  for (const f of files) for (const e of f.errors) errors.push(`${f.rel}: ${e}`);
  const ok = files.filter((f) => f.data).map((f) => ({ f, e: f.data! }));

  const ids = new Map<string, string>();
  for (const { f, e } of ok) {
    const base = path.basename(f.file, '.json');
    if (base !== e.id) errors.push(`${f.rel}: ファイル名(${base})とID(${e.id})が一致しません`);
    const key = `${e.kind}:${e.id}`;
    if (ids.has(key)) errors.push(`${f.rel}: ID重複 ${key}（${ids.get(key)}）`);
    ids.set(key, f.rel);
    if (e.updatedAt < e.createdAt) errors.push(`${f.rel}: updatedAt が createdAt より前です`);
    if (f.raw.includes('�')) errors.push(`${f.rel}: 文字化け（U+FFFD）が含まれています`);
    if (e.kind === 'trend') {
      const expected = `trends/${e.targetMonth.slice(0, 4)}/${e.targetMonth.slice(5, 7)}/${e.id}.json`;
      if (f.rel !== expected) errors.push(`${f.rel}: トレンドの配置は ${expected} である必要があります`);
      for (const p of trendPublishProblems(e)) errors.push(`${f.rel}: ${p}`);
    } else if (f.dir === 'trends') {
      errors.push(`${f.rel}: trends/ 配下に基礎知識データがあります（基礎知識とトレンドの混同）`);
    }
  }
  // termId と itemId の衝突（用語・アイテム図鑑で同じIDは不可）
  for (const { f, e } of ok) if (e.kind === 'term' && ids.has(`item:${e.id}`)) errors.push(`${f.rel}: 用語とアイテムで同じID ${e.id} が使われています`);

  const has = (k: string, id: string) => ids.has(`${k}:${id}`);
  const hasTI = (id: string) => has('term', id) || has('item', id);
  for (const { f, e } of ok) {
    const check = (label: string, list: string[], fn: (id: string) => boolean) => {
      for (const id of list) if (!fn(id)) errors.push(`${f.rel}: ${label} の参照先 "${id}" が存在しません`);
    };
    check('related.styles', e.related.styles, (id) => has('style', id));
    check('related.terms', e.related.terms, hasTI);
    check('related.items', e.related.items, hasTI);
    check('related.techniques', e.related.techniques, (id) => has('technique', id));
    check('related.hairstyles', e.related.hairstyles, (id) => has('hairstyle', id));
    check('related.makeup', e.related.makeup, (id) => has('makeup', id));
    if (e.kind === 'style') {
      check('compatible', e.compatible, (id) => has('style', id));
      check('similar', e.similar, (id) => has('style', id));
      check('confusing', e.confusing.map((c) => c.id), (id) => has('style', id));
      if (e.compatible.includes(e.id) || e.similar.includes(e.id)) errors.push(`${f.rel}: 自分自身を参照しています`);
    }
    if (e.kind === 'hairstyle') {
      check('matchingStyles', e.matchingStyles, (id) => has('style', id));
      check('similar', e.similar, (id) => has('hairstyle', id));
      check('confusing', e.confusing.map((c) => c.id), (id) => has('hairstyle', id));
      if (e.similar.includes(e.id)) errors.push(`${f.rel}: 自分自身を参照しています`);
      if (e.matchingStyles.length === 0) warnings.push(`${f.rel}: 合うファッションジャンルが登録されていません`);
    }
    if (e.kind === 'makeup') {
      check('matchingStyles', e.matchingStyles, (id) => has('style', id));
      check('similar', e.similar, (id) => has('makeup', id));
      check('confusing', e.confusing.map((c) => c.id), (id) => has('makeup', id));
      if (e.similar.includes(e.id)) errors.push(`${f.rel}: 自分自身を参照しています`);
      if (e.matchingStyles.length === 0) warnings.push(`${f.rel}: 合うファッションジャンルが登録されていません`);
    }
    if (e.kind === 'term' || e.kind === 'item') {
      check('similarTerms', e.similarTerms, hasTI);
      check('confusingTerms', e.confusingTerms.map((c) => c.id), hasTI);
    }
    const total = e.related.styles.length + e.related.terms.length + e.related.items.length + e.related.techniques.length + e.related.hairstyles.length + e.related.makeup.length;
    if (total === 0) warnings.push(`${f.rel}: 関連情報が1件もありません`);
  }
  return { errors, warnings };
}
