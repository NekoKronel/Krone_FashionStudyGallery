import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useClientSearchParams } from '../utils/hydration';
import { allEntries } from '../data';
import { ERA, FORMALITY, GENDER, HAIR_GROUPS, ITEM_GROUPS, MAKEUP_GROUPS, KINDS, LEVEL, STYLE_GROUPS, TECHNIQUE_GROUPS, TERM_GROUPS, TREND_TYPES } from '../data/labels';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { CardGrid } from '../components/EntryCard';
import { SearchBox } from '../components/SearchBox';
import { search, sortEntries, type SearchFilters, type SortKey } from '../utils/search';
import { useHead } from '../utils/seo';
import { useViews } from '../utils/storage';

const GROUPS_BY_KIND: Record<string, Record<string, string>> = {
  style: STYLE_GROUPS, term: TERM_GROUPS, item: ITEM_GROUPS, technique: TECHNIQUE_GROUPS, hairstyle: HAIR_GROUPS, makeup: MAKEUP_GROUPS, trend: TREND_TYPES,
};
const POPULAR_TAGS = ['初心者', '配色', 'シルエット', 'VRChat', 'ゴシック', 'ストリート', '韓国', '和風', 'ファンタジー', 'レイヤード', '素材', '小物'];

export function SearchPage() {
  const [sp, setSp] = useClientSearchParams();
  const views = useViews();
  const q = sp.get('q') ?? '';
  const f: SearchFilters = {
    kind: sp.get('kind') || undefined,
    group: sp.get('group') || undefined,
    gender: sp.get('gender') || undefined,
    formality: sp.get('formality') || undefined,
    era: sp.get('era') || undefined,
    level: sp.get('level') || undefined,
    vrchat: sp.get('vrchat') === '1',
    knowledge: (sp.get('knowledge') as SearchFilters['knowledge']) || undefined,
    tag: sp.get('tag') || undefined,
  };
  const sort = (sp.get('sort') as SortKey) || (q ? 'relevance' : 'reading');
  useHead({ title: q ? `「${q}」の検索結果` : 'サイト内検索', description: 'ジャンル・用語・アイテム・テクニック・髪型・メイク・トレンド記事を横断検索できます。', path: '/search', noindex: !!q });
  const results = useMemo(() => {
    const r = search(allEntries, q, f);
    return sortEntries(r.results, sort, views, r.scores);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp.toString(), views]);
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v);
    else n.delete(k);
    if (k === 'kind') n.delete('group');
    setSp(n, { replace: true });
  };
  const sel = (k: string, label: string, opts: Record<string, string>) => (
    <label>{label}
      <select value={sp.get(k) ?? ''} onChange={(e) => set(k, e.target.value)}>
        <option value="">すべて</option>
        {Object.entries(opts).map(([a, b]) => <option key={a} value={a}>{b}</option>)}
      </select>
    </label>
  );
  const active = q || [...sp.keys()].some((k) => k !== 'q' && k !== 'sort');

  return (
    <>
      <Breadcrumbs items={[{ label: '検索' }]} />
      <h1>サイト内検索</h1>
      <SearchBox key={q} initial={q} large />
      <details className="filter-panel" open>
        <summary>絞り込み・並び替え</summary>
        <div className="filters">
          {sel('kind', 'カテゴリー', KINDS)}
          {f.kind && sel('group', '分類', GROUPS_BY_KIND[f.kind])}
          {sel('knowledge', '種別', { basic: '基礎知識', trend: '最新トレンド' })}
          {sel('gender', 'メンズ・レディース', GENDER)}
          {sel('formality', 'カジュアル・フォーマル', FORMALITY)}
          {sel('era', '時代・世界観', ERA)}
          {sel('level', 'レベル', LEVEL)}
          <label className="check"><input type="checkbox" checked={!!f.vrchat} onChange={(e) => set('vrchat', e.target.checked ? '1' : '')} />VRChat向け</label>
          <label>並び替え
            <select value={sort} onChange={(e) => set('sort', e.target.value)}>
              <option value="relevance">関連度順</option>
              <option value="reading">五十音順</option>
              <option value="newest">新着順</option>
              <option value="category">カテゴリー順</option>
              <option value="month">対象年月順（トレンド）</option>
              <option value="popular">よく見た順（この端末の閲覧履歴）</option>
            </select>
          </label>
        </div>
        {f.tag && <p>タグ：<span className="chip chip-tag">#{f.tag}</span> <button type="button" className="link-btn" onClick={() => set('tag', '')}>解除</button></p>}
      </details>
      <div className="chip-list" aria-label="よく使われるタグ">
        {POPULAR_TAGS.map((t) => <Link key={t} className="chip chip-tag" to={`/search?tag=${encodeURIComponent(t)}`}>#{t}</Link>)}
      </div>
      <p aria-live="polite" className="muted">{active ? `${results.length}件見つかりました` : `全${results.length}件`}</p>
      <CardGrid
        entries={results}
        empty={
          <div className="empty">
            <p>「{q}」に一致する情報は見つかりませんでした。</p>
            <ul>
              <li>キーワードを短くする・ひらがなやカタカナで入力してみる（例：「ごしっく」「ゴシック」）</li>
              <li>絞り込み条件を解除する：<Link to={`/search?q=${encodeURIComponent(q)}`}>条件をリセット</Link></li>
              <li>図鑑から探す：<Link to="/styles">ジャンル</Link>／<Link to="/terms">用語</Link>／<Link to="/items">アイテム</Link>／<Link to="/techniques">テクニック</Link></li>
              <li>まだ収録されていない場合は、GitHubのIssueで追加をリクエストできます。</li>
            </ul>
          </div>
        }
      />
    </>
  );
}
