import { Link } from 'react-router-dom';
import { allEntries, formatMonth, hairstyles, isCurrentTrend, makeup, styles, techniques, terms, items, trendMonths, trends } from '../data';
import { CardGrid } from '../components/EntryCard';
import { SearchBox } from '../components/SearchBox';
import { useHead, SITE_NAME } from '../utils/seo';
import { STYLE_GROUPS } from '../data/labels';

const SECTIONS = [
  { to: '/styles', title: 'ジャンル・コーディネート図鑑', desc: 'カジュアルからゴシック、ファンタジー衣装まで。歴史・配色・代表アイテム・着こなしを解説。', count: () => styles.length },
  { to: '/terms', title: 'ファッション用語図鑑', desc: 'シルエット・素材・装飾・専門用語。「抜け感」「差し色」などの意味が分かります。', count: () => terms.length },
  { to: '/items', title: 'アイテム図鑑', desc: 'トップス・アウター・靴・帽子など、服や小物の名称と特徴。', count: () => items.length },
  { to: '/techniques', title: 'コーディネートテクニック', desc: '配色・シルエット・レイヤード・小物使い。「なぜ効果的か」まで解説。', count: () => techniques.length },
  { to: '/hairstyles', title: '髪型図鑑', desc: 'ボブ・ウルフ・ツインテール・ツーブロック・インナーカラーなど。頼み方・セット方法・合う服装まで。', count: () => hairstyles.length },
  { to: '/makeup', title: 'メイク図鑑', desc: 'ベースメイク・アイメイク・リップから、地雷系・韓国風などの系統、メンズメイク、コスプレメイクまで。手順とコツ・合う服装を紹介。', count: () => makeup.length },
  { to: '/trends', title: '最新ファッショントレンド', desc: '毎月更新。出典・取得日・信頼度つきで、基礎知識とリンクしています。', count: () => trends.length },
];

const PICK_STYLES = ['simple-casual', 'kireime-casual', 'street', 'mode', 'french-casual', 'genderless', 'gothic', 'fantasy'];
const BEGINNER = ['color-count-balance', 'base-assort-accent', 'volume-balance', 'monotone-coordinate', 'main-item', 'nukekan'];
const VRC = allEntries.filter((e) => e.kind === 'technique' && e.group === 'vrchat').slice(0, 6);

export function HomePage() {
  useHead({
    title: SITE_NAME,
    description: 'ファッションジャンル・用語・アイテム・コーディネートテクニック・髪型・メイク・最新トレンドを図鑑形式で学べるサイト。初心者からVRChatのアバター改変・衣装デザインまで対応。',
    path: '/',
  });
  const latestMonth = trendMonths[0];
  const currentTrends = trends.filter(isCurrentTrend);
  const newest = [...allEntries].filter((e) => e.kind !== 'trend').sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id)).slice(0, 6);
  const pick = (ids: string[]) => ids.map((id) => allEntries.find((e) => e.id === id && e.kind !== 'trend')).filter((e) => !!e);
  return (
    <>
      <section className="hero">
        <h1>見て、調べて、理解して、<br className="sp-only" />自分のコーディネートに活かせるファッション図鑑</h1>
        <p className="lead">ジャンル・用語・アイテム・テクニック・髪型・メイクを体系的に。現実のファッションから、アニメ・ゲーム・ファンタジー、VRChatのアバター改変まで扱います。</p>
        <SearchBox large />
        <p className="hero-links">
          <Link to="/beginners" className="btn btn-primary">はじめての方へ（初心者ガイド）</Link>
          <Link to="/random" className="btn">ランダムに1件見る</Link>
        </p>
      </section>

      <section aria-labelledby="sec-cat">
        <h2 id="sec-cat">図鑑から探す</h2>
        <div className="category-grid">
          {SECTIONS.map((s) => (
            <Link key={s.to} to={s.to} className="category-card">
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
              <span className="count">{s.count()}件</span>
            </Link>
          ))}
        </div>
        <ul className="chip-list" aria-label="ジャンルの系統">
          {Object.entries(STYLE_GROUPS).map(([k, v]) => (
            <li key={k}><Link className="chip" to={`/styles?group=${k}`}>{v}</Link></li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="sec-trend">
        <h2 id="sec-trend">今月の注目トレンド{latestMonth ? `（${formatMonth(latestMonth)}）` : ''}</h2>
        <CardGrid entries={currentTrends.slice(0, 6)} empty={<p className="muted">現在、確認済みの最新トレンド情報はありません。過去の情報は<Link to="/trends/archive">トレンド履歴</Link>をご覧ください。</p>} />
        <p className="more"><Link to="/trends">最新トレンドをすべて見る →</Link></p>
      </section>

      <section aria-labelledby="sec-style">
        <h2 id="sec-style">おすすめのファッションジャンル</h2>
        <CardGrid entries={pick(PICK_STYLES)} />
        <p className="more"><Link to="/styles">ジャンル図鑑をすべて見る →</Link></p>
      </section>

      <section aria-labelledby="sec-beginner">
        <h2 id="sec-beginner">初心者におすすめ</h2>
        <p className="muted">まずはこの6つを押さえると、コーディネートの「なぜ」が分かるようになります。</p>
        <CardGrid entries={pick(BEGINNER)} />
      </section>

      <section aria-labelledby="sec-tech">
        <h2 id="sec-tech">テクニックのピックアップ</h2>
        <CardGrid entries={techniques.filter((t) => t.group !== 'vrchat' && t.attributes.level !== 'beginner').slice(0, 6)} />
        <p className="more"><Link to="/techniques">テクニックをすべて見る →</Link></p>
      </section>

      <section aria-labelledby="sec-vrc">
        <h2 id="sec-vrc">VRChat・アバター改変向け</h2>
        <CardGrid entries={VRC} />
        <p className="more"><Link to="/search?vrchat=1">VRChat向けの情報をすべて見る →</Link></p>
      </section>

      <section aria-labelledby="sec-new">
        <h2 id="sec-new">最近追加された情報</h2>
        <CardGrid entries={newest} />
        <p className="more"><Link to="/search?sort=newest">新着順で見る →</Link></p>
      </section>
    </>
  );
}
