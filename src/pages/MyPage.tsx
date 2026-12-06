import { Link } from 'react-router-dom';
import { getEntry } from '../data';
import type { Entry } from '../data/schema';
import type { Kind } from '../data/labels';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { CardGrid } from '../components/EntryCard';
import { clearHistory, useFavorites, useHistory } from '../utils/storage';
import { useHead } from '../utils/seo';

const resolve = (keys: string[]) =>
  keys.map((k) => { const [kind, id] = k.split(':'); return getEntry(kind as Kind, id); }).filter((e): e is Entry => !!e);

export function MyPage() {
  useHead({ title: 'お気に入り・閲覧履歴', description: 'お気に入り登録した記事と最近閲覧した記事の一覧です（この端末のブラウザにのみ保存）。', path: '/mypage', noindex: true });
  const { favs } = useFavorites();
  const hist = useHistory();
  return (
    <>
      <Breadcrumbs items={[{ label: 'お気に入り・閲覧履歴' }]} />
      <h1>お気に入り・閲覧履歴</h1>
      <p className="muted small">この情報はお使いのブラウザ（LocalStorage）にのみ保存され、サーバーには送信されません。</p>
      <section aria-labelledby="h-fav">
        <h2 id="h-fav">お気に入り</h2>
        <CardGrid entries={resolve(favs)} empty={<p className="muted">まだお気に入りはありません。各記事の「☆ お気に入りに追加」ボタンで登録できます。</p>} />
      </section>
      <section aria-labelledby="h-hist">
        <h2 id="h-hist">最近閲覧した記事</h2>
        <CardGrid entries={resolve(hist)} empty={<p className="muted">閲覧履歴はありません。<Link to="/random">ランダムに1件見てみる</Link></p>} />
        {hist.length > 0 && <button type="button" className="btn" onClick={clearHistory}>閲覧履歴を消去</button>}
      </section>
    </>
  );
}
