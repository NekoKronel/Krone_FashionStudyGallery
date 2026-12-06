import { Link } from 'react-router-dom';
import { allEntries, entryPath } from '../data';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { useHead } from '../utils/seo';

const STEPS: { title: string; text: string; ids: string[] }[] = [
  { title: 'STEP1　服の名前と形を知る', text: 'まずは「どんな服があるか」「どんな形か」を知ると、ほかの説明が読みやすくなります。', ids: ['t-shirt', 'shirt', 'tailored-jacket', 'wide-pants', 'tapered', 'oversize', 'cropped'] },
  { title: 'STEP2　色の基本を押さえる', text: '色数を絞り、ベースカラーを決めるだけで、まとまりのある印象になります。', ids: ['color-count-balance', 'base-assort-accent', 'monotone-coordinate', 'one-tone-coordinate', 'accent-color-usage', 'sashiiro'] },
  { title: 'STEP3　シルエットを意識する', text: '上下どちらかにボリュームを寄せると、体型に関係なくバランスが整います。', ids: ['volume-balance', 'i-line-method', 'a-line-method', 'y-line-method', 'center-of-gravity'] },
  { title: 'STEP4　自分の好きなジャンルを見つける', text: '好きな雰囲気のジャンルを1つ決めると、選ぶべきアイテムが明確になります。', ids: ['simple-casual', 'kireime-casual', 'street', 'french-casual', 'mode', 'girly'] },
  { title: 'STEP5　慣れてきたら応用', text: '主役アイテムを決める、あえて外す、異なるジャンルを混ぜる──といった考え方で幅が広がります。', ids: ['main-item', 'hazushi-technique', 'genre-mixing', 'nukekan', 'layered'] },
  { title: 'VRChatで衣装を考える人へ', text: 'アバターの体型や世界観に合わせた考え方は、現実の着こなしの知識がそのまま活かせます。', ids: ['avatar-body-type', 'real-to-avatar', 'worldview-costume', 'texture-color-matching', 'photo-coordinate'] },
];

export function BeginnersPage() {
  useHead({ title: '初心者ガイド：ファッションの学び方', description: 'ファッション初心者向けに、服の名前・色・シルエット・ジャンルを順番に学べるガイドです。', path: '/beginners' });
  return (
    <>
      <Breadcrumbs items={[{ label: '初心者ガイド' }]} />
      <h1>初心者ガイド：ファッションの学び方</h1>
      <p className="lead">「何から知ればいいか分からない」という方のために、読む順番をまとめました。各記事の冒頭には「ひとことで言うと」の簡単な説明があり、詳しい説明は下に続きます。本文中の<span className="term-link">下線付きの言葉</span>は用語図鑑へのリンクです。</p>
      {STEPS.map((s) => {
        const list = s.ids.map((id) => allEntries.find((e) => e.id === id && e.kind !== 'trend')).filter((e) => !!e);
        return (
          <section key={s.title} className="step-card">
            <h2>{s.title}</h2>
            <p>{s.text}</p>
            <ul className="chip-list">
              {list.map((e) => <li key={e.kind + e.id}><Link className="chip" to={entryPath(e)} title={e.summary}>{e.name}</Link></li>)}
            </ul>
          </section>
        );
      })}
      <p><Link to="/search?level=beginner" className="btn btn-primary">初心者向けの記事をすべて見る</Link></p>
    </>
  );
}
