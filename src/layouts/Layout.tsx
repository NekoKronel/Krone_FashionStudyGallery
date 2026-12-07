import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { lastUpdated } from '../data';

const NAV = [
  { to: '/styles', label: 'ジャンル図鑑' },
  { to: '/terms', label: '用語図鑑' },
  { to: '/items', label: 'アイテム図鑑' },
  { to: '/techniques', label: 'テクニック' },
  { to: '/hairstyles', label: '髪型図鑑' },
  { to: '/makeup', label: 'メイク図鑑' },
  { to: '/trends', label: '最新トレンド' },
  { to: '/search', label: '検索' },
  { to: '/mypage', label: 'お気に入り・履歴' },
];

export function Layout() {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => {
    setOpen(false);
    if (!loc.hash) window.scrollTo(0, 0);
  }, [loc.pathname, loc.hash]);
  return (
    <div className="app">
      <a className="skip-link" href="#main">本文へスキップ</a>
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="logo" aria-label="ファッション総合図鑑 トップへ">
            <span className="logo-mark" aria-hidden="true">F</span>
            <span className="logo-text">ファッション総合図鑑<small>Fashion Study Gallery</small></span>
          </Link>
          <button type="button" className="menu-btn" aria-expanded={open} aria-controls="global-nav" onClick={() => setOpen((o) => !o)}>
            {open ? '閉じる' : 'メニュー'}
          </button>
          <nav id="global-nav" className={`global-nav${open ? ' open' : ''}`} aria-label="メインメニュー">
            <ul>
              {NAV.map((n) => (
                <li key={n.to}>
                  <NavLink to={n.to}>{n.label}</NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <main id="main" className="container main">
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="container footer-inner">
          <nav aria-label="フッターメニュー">
            <ul>
              <li><Link to="/beginners">初心者ガイド</Link></li>
              <li><Link to="/styles">ジャンル図鑑</Link></li>
              <li><Link to="/terms">用語図鑑</Link></li>
              <li><Link to="/items">アイテム図鑑</Link></li>
              <li><Link to="/techniques">テクニック</Link></li>
              <li><Link to="/hairstyles">髪型図鑑</Link></li>
              <li><Link to="/makeup">メイク図鑑</Link></li>
              <li><Link to="/trends">最新トレンド</Link></li>
              <li><Link to="/trends/archive">トレンド履歴</Link></li>
              <li><Link to="/random">ランダム表示</Link></li>
              <li><Link to="/about">このサイトについて・掲載方針</Link></li>
            </ul>
          </nav>
          <p className="muted small">データ最終更新：{lastUpdated} ／ 掲載情報は出典をもとに独自の文章で要約しています。画像・文章の無断転載は行っていません。</p>
        </div>
      </footer>
    </div>
  );
}
