import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { allEntries, entryPath } from '../data';
import { KINDS } from '../data/labels';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { useHead } from '../utils/seo';

/** ランダム表示：ブラウザ上で無作為に1件選んで移動する（事前レンダリング時は選択肢だけを表示） */
export function RandomPage() {
  useHead({ title: 'ランダム表示', description: '図鑑の項目をランダムに表示します。', path: '/random', noindex: true });
  const nav = useNavigate();
  const [kind, setKind] = useState<string>('');
  const go = (k: string) => {
    const pool = allEntries.filter((e) => (k ? e.kind === k : e.kind !== 'trend'));
    if (pool.length) nav(entryPath(pool[Math.floor(Math.random() * pool.length)]));
  };
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('go') === '1') go('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <>
      <Breadcrumbs items={[{ label: 'ランダム表示' }]} />
      <h1>ランダム表示</h1>
      <p>知らなかったジャンルや用語に出会えるかもしれません。</p>
      <div className="filters">
        <label>対象
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">基礎知識すべて</option>
            {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <button type="button" className="btn btn-primary" onClick={() => go(kind)}>ランダムに表示する</button>
      </div>
      <p className="muted small"><Link to="/">トップへ戻る</Link></p>
    </>
  );
}
