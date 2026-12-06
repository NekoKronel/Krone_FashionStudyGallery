import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function SearchBox({ initial = '', large = false, placeholder = 'ジャンル名・用語・アイテム・テクニックを検索' }: { initial?: string; large?: boolean; placeholder?: string }) {
  const [q, setQ] = useState(initial);
  const nav = useNavigate();
  return (
    <form
      role="search"
      className={`searchbox${large ? ' searchbox-large' : ''}`}
      action={`${import.meta.env.BASE_URL}search/`}
      onSubmit={(ev) => {
        ev.preventDefault();
        nav(`/search?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      <label className="visually-hidden" htmlFor={large ? 'q-large' : 'q'}>サイト内検索</label>
      <input id={large ? 'q-large' : 'q'} name="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} autoComplete="off" />
      <button type="submit">検索</button>
    </form>
  );
}
