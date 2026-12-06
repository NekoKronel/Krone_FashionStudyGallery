import { Link } from 'react-router-dom';

export interface Crumb { label: string; to?: string }

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  const all = [{ label: 'トップ', to: '/' }, ...items];
  return (
    <nav aria-label="パンくずリスト" className="breadcrumbs">
      <ol>
        {all.map((c, i) => (
          <li key={i}>{c.to && i < all.length - 1 ? <Link to={c.to}>{c.label}</Link> : <span aria-current="page">{c.label}</span>}</li>
        ))}
      </ol>
    </nav>
  );
}
