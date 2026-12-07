import { Link } from 'react-router-dom';
import type { Entry } from '../data/schema';
import { entryPath } from '../data';
import { Badges } from './Badges';
import { Swatches } from './Swatches';
import { excerpt } from '../utils/text';

export function EntryCard({ e }: { e: Entry }) {
  const colors = e.kind === 'style' || e.kind === 'trend' || e.kind === 'hairstyle' || e.kind === 'makeup' ? e.colors.slice(0, 5) : [];
  return (
    <article className="card">
      <Link to={entryPath(e)} className="card-link">
        <h3 className="card-title">{e.name}</h3>
        <p className="card-reading">{e.reading}</p>
        <p className="card-summary">{excerpt(e.summary, 70)}</p>
        {colors.length > 0 && <Swatches colors={colors} size="sm" />}
      </Link>
      <Badges e={e} compact />
    </article>
  );
}

export function CardGrid({ entries, empty }: { entries: Entry[]; empty?: React.ReactNode }) {
  if (!entries.length) return <>{empty ?? <p className="muted">該当する項目がありません。</p>}</>;
  return (
    <div className="card-grid">
      {entries.map((e) => (
        <EntryCard key={e.kind + e.id} e={e} />
      ))}
    </div>
  );
}
