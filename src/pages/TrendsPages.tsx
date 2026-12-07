import { Link, useParams } from 'react-router-dom';
import { formatMonth, isCurrentTrend, trendMonths, trends } from '../data';
import type { Trend } from '../data/schema';
import { TREND_TYPES } from '../data/labels';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { CardGrid } from '../components/EntryCard';
import { useHead } from '../utils/seo';
import { EntryDetail } from './DetailPage';
import { NotFoundPage } from './NotFoundPage';

const SECTION_TITLES: Record<keyof typeof TREND_TYPES, string> = {
  genre: '今月の注目ジャンル',
  item: '今月の注目アイテム',
  color: '今月の注目カラー',
  coordinate: '今月のコーディネート傾向',
  material: '注目されている素材',
  term: '最近登場したファッション用語',
  hair: '注目されている髪型',
  makeup: '注目されているメイク',
  vrchat: 'VRChat・バーチャルファッションの注目情報',
};

function Policy() {
  return (
    <aside className="notice">
      <h2>トレンド情報の扱いについて</h2>
      <ul>
        <li>トレンドは時間とともに変わるため、<strong>対象年月・情報取得日・情報源・信頼度</strong>を必ず表示しています。</li>
        <li>「最新トレンド」ラベルは、最新の収集月に複数の情報源で確認できた情報だけに付けます。</li>
        <li>情報源が1つしかない情報は「要観察」として区別し、現行トレンドとしては扱いません。</li>
        <li>過去のトレンドは削除せず、<Link to="/trends/archive">トレンド履歴</Link>として閲覧できます。</li>
      </ul>
    </aside>
  );
}

export function TrendsPage() {
  useHead({ title: '最新ファッショントレンド', description: '毎月更新のファッショントレンド。注目ジャンル・アイテム・カラー・コーディネート傾向・VRChatファッションを出典付きで紹介します。', path: '/trends' });
  const latest = trendMonths[0];
  const current = trends.filter(isCurrentTrend);
  const watch = trends.filter((t) => t.targetMonth === latest && !isCurrentTrend(t));
  return (
    <>
      <Breadcrumbs items={[{ label: '最新トレンド' }]} />
      <h1>最新ファッショントレンド{latest && <small>（{formatMonth(latest)}）</small>}</h1>
      <p className="lead">注目されているスタイルの「背景」と「特徴」を、基礎知識へのリンクとあわせて紹介します。</p>
      <Policy />
      {current.length === 0 && <p className="empty">現在、最新トレンドとして確認できた情報はありません。</p>}
      {(Object.keys(SECTION_TITLES) as (keyof typeof TREND_TYPES)[]).map((k) => {
        const list = current.filter((t) => t.trendType === k);
        if (!list.length) return null;
        return (
          <section key={k} aria-labelledby={`t-${k}`}>
            <h2 id={`t-${k}`}>{SECTION_TITLES[k]}</h2>
            <CardGrid entries={list} />
          </section>
        );
      })}
      {watch.length > 0 && (
        <section aria-labelledby="t-watch">
          <h2 id="t-watch">要観察・定番化候補</h2>
          <p className="muted">情報源が不足している、または定番化しつつある情報です。現行トレンドとしては扱っていません。</p>
          <CardGrid entries={watch} />
        </section>
      )}
      <section aria-labelledby="t-archive">
        <h2 id="t-archive">過去のトレンド一覧</h2>
        <MonthList />
      </section>
    </>
  );
}

function MonthList() {
  if (!trendMonths.length) return <p className="muted">まだトレンド履歴はありません。</p>;
  return (
    <ul className="month-list">
      {trendMonths.map((m, i) => (
        <li key={m}>
          <Link to={`/trends/${m}`}>{formatMonth(m)}のトレンド</Link>
          <span className="muted small">（{trends.filter((t) => t.targetMonth === m).length}件{i === 0 ? '・最新' : '・アーカイブ'}）</span>
        </li>
      ))}
    </ul>
  );
}

export function TrendArchivePage() {
  useHead({ title: 'トレンド履歴（月別アーカイブ）', description: '過去のファッショントレンドを月ごとに閲覧できます。', path: '/trends/archive' });
  return (
    <>
      <Breadcrumbs items={[{ label: '最新トレンド', to: '/trends' }, { label: 'トレンド履歴' }]} />
      <h1>トレンド履歴（月別アーカイブ）</h1>
      <p className="lead">トレンドの移り変わりを比較できるよう、過去の情報も削除せずに残しています。</p>
      <MonthList />
    </>
  );
}

export function TrendMonthPage() {
  const { month = '' } = useParams();
  const list = trends.filter((t) => t.targetMonth === month);
  useHead({ title: `${/^\d{4}-\d{2}$/.test(month) ? formatMonth(month) : month}のトレンド`, description: `${month}のファッショントレンド一覧（出典・信頼度付き）`, path: `/trends/${month}` });
  if (!list.length) return <NotFoundPage />;
  const isLatest = month === trendMonths[0];
  const byType = (Object.keys(TREND_TYPES) as Trend['trendType'][]).map((k) => [k, list.filter((t) => t.trendType === k)] as const).filter(([, l]) => l.length);
  return (
    <>
      <Breadcrumbs items={[{ label: '最新トレンド', to: '/trends' }, { label: formatMonth(month) }]} />
      <h1>{formatMonth(month)}のトレンド</h1>
      {!isLatest && <p className="notice small">これは過去（アーカイブ）の情報です。現在も流行しているとは限りません。最新情報は<Link to="/trends">最新トレンド</Link>をご覧ください。</p>}
      {byType.map(([k, l]) => (
        <section key={k} aria-labelledby={`m-${k}`}>
          <h2 id={`m-${k}`}>{TREND_TYPES[k]}</h2>
          <CardGrid entries={l} />
        </section>
      ))}
    </>
  );
}

export function TrendDetailPage() {
  const { month = '', id = '' } = useParams();
  const t = trends.find((x) => x.id === id && x.targetMonth === month);
  if (!t) return <NotFoundPage />;
  return <EntryDetail e={t} />;
}
