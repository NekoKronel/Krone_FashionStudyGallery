import { Link } from 'react-router-dom';
import { SearchBox } from '../components/SearchBox';
import { useHead } from '../utils/seo';

export function NotFoundPage() {
  useHead({ title: 'ページが見つかりません', description: 'お探しのページは見つかりませんでした。', noindex: true });
  return (
    <section className="not-found">
      <h1>ページが見つかりません（404）</h1>
      <p>URLが間違っているか、ページが移動・削除された可能性があります。</p>
      <SearchBox />
      <ul>
        <li><Link to="/">トップページへ戻る</Link></li>
        <li><Link to="/styles">ジャンル図鑑</Link>／<Link to="/terms">用語図鑑</Link>／<Link to="/items">アイテム図鑑</Link>／<Link to="/techniques">テクニック</Link>／<Link to="/trends">最新トレンド</Link></li>
      </ul>
    </section>
  );
}
