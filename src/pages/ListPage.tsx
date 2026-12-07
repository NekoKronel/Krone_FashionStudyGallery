import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useClientSearchParams } from '../utils/hydration';
import { hairstyles, items, makeup, styles, techniques, terms } from '../data';
import type { Entry } from '../data/schema';
import { GENDER, HAIR_GROUPS, ITEM_GROUPS, KIND_PATHS, MAKEUP_GROUPS, LEVEL, STYLE_GROUPS, TECHNIQUE_GROUPS, TERM_GROUPS } from '../data/labels';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { CardGrid } from '../components/EntryCard';
import { SearchBox } from '../components/SearchBox';
import { matchesFilters, sortEntries, type SortKey } from '../utils/search';
import { useHead } from '../utils/seo';
import { useViews } from '../utils/storage';

type ListKind = 'style' | 'term' | 'item' | 'technique' | 'hairstyle' | 'makeup';
const CONF: Record<ListKind, { title: string; desc: string; groups: Record<string, string>; data: Entry[] }> = {
  style: { title: 'ファッションジャンル・コーディネート図鑑', desc: 'ファッションジャンルの名称・特徴・歴史・代表アイテム・配色・着こなし方を系統別に紹介します。', groups: STYLE_GROUPS, data: styles },
  term: { title: 'ファッション用語図鑑', desc: 'シルエット・素材・装飾・専門用語など、ファッション用語の意味を初心者向けに解説します。', groups: TERM_GROUPS, data: terms },
  item: { title: 'ファッションアイテム図鑑', desc: 'トップス・アウター・ボトムス・靴・バッグ・帽子・アクセサリーの名称と特徴を解説します。', groups: ITEM_GROUPS, data: items },
  hairstyle: { title: '髪型図鑑', desc: 'ショート・ボブ・ロング・まとめ髪・メンズヘア・ヘアカラーまで、髪型の特徴・頼み方・セット方法・合うファッションジャンルを紹介します。', groups: HAIR_GROUPS, data: hairstyles },
  makeup: { title: 'メイク図鑑', desc: 'スキンケア・ベースメイク・アイメイク・リップ・メイクの系統・メンズメイク・コスプレメイクまで、やり方・コツ・合うファッションジャンルを紹介します。', groups: MAKEUP_GROUPS, data: makeup },
  technique: { title: 'コーディネートテクニック・知識', desc: '配色・シルエット・レイヤード・小物使い・VRChat向けの着こなしまで、「なぜ効果的か」を解説します。', groups: TECHNIQUE_GROUPS, data: techniques },
};

export function ListPage({ kind }: { kind: ListKind }) {
  const c = CONF[kind];
  const [sp, setSp] = useClientSearchParams();
  const views = useViews();
  const group = sp.get('group') ?? '';
  const level = sp.get('level') ?? '';
  const gender = sp.get('gender') ?? '';
  const vrchat = sp.get('vrchat') === '1';
  const sort = (sp.get('sort') as SortKey) || 'category';
  useHead({ title: c.title, description: c.desc, path: KIND_PATHS[kind] });

  const list = useMemo(
    () => sortEntries(c.data.filter((e) => matchesFilters(e, { group: group || undefined, level: level || undefined, gender: gender || undefined, vrchat })), sort, views),
    [c.data, group, level, gender, vrchat, sort, views],
  );
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v);
    else n.delete(k);
    setSp(n, { replace: true });
  };
  const grouped = sort === 'category' && !group;

  return (
    <>
      <Breadcrumbs items={[{ label: c.title }]} />
      <h1>{c.title}</h1>
      <p className="lead">{c.desc}</p>
      <SearchBox placeholder={`${c.title}を検索`} />
      <nav className="tabs" aria-label="系統で絞り込み">
        <button type="button" className={!group ? 'active' : ''} onClick={() => set('group', '')}>すべて（{c.data.length}）</button>
        {Object.entries(c.groups).map(([k, v]) => (
          <button type="button" key={k} className={group === k ? 'active' : ''} onClick={() => set('group', k)}>
            {v}（{c.data.filter((e) => 'group' in e && e.group === k).length}）
          </button>
        ))}
      </nav>
      <div className="filters">
        <label>レベル
          <select value={level} onChange={(e) => set('level', e.target.value)}>
            <option value="">すべて</option>
            {Object.entries(LEVEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label>対象
          <select value={gender} onChange={(e) => set('gender', e.target.value)}>
            <option value="">すべて</option>
            {Object.entries(GENDER).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="check"><input type="checkbox" checked={vrchat} onChange={(e) => set('vrchat', e.target.checked ? '1' : '')} />VRChat向けのみ</label>
        <label>並び替え
          <select value={sort} onChange={(e) => set('sort', e.target.value)}>
            <option value="category">カテゴリー順</option>
            <option value="reading">五十音順</option>
            <option value="newest">新着順</option>
            <option value="popular">よく見た順（この端末）</option>
          </select>
        </label>
      </div>
      <p className="muted small" aria-live="polite">{list.length}件</p>
      {grouped ? (
        Object.entries(c.groups).map(([k, v]) => {
          const g = list.filter((e) => 'group' in e && e.group === k);
          if (!g.length) return null;
          return (
            <section key={k} aria-labelledby={`g-${k}`}>
              <h2 id={`g-${k}`}>{v}</h2>
              <CardGrid entries={g} />
            </section>
          );
        })
      ) : (
        <CardGrid entries={list} empty={<EmptyHint />} />
      )}
    </>
  );
}

function EmptyHint() {
  return (
    <div className="empty">
      <p>条件に一致する項目がありませんでした。</p>
      <ul>
        <li>絞り込み条件を減らしてみてください。</li>
        <li><Link to="/search">サイト全体を検索</Link>すると、別の図鑑で見つかることがあります。</li>
      </ul>
    </div>
  );
}
