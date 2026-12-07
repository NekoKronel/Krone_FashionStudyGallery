import { Link } from 'react-router-dom';
import { items, lastUpdated, styles, techniques, terms, trends } from '../data';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { useHead } from '../utils/seo';

export function AboutPage() {
  useHead({ title: 'このサイトについて・掲載方針', description: 'ファッション総合図鑑の目的、情報の収集・掲載方針、自動更新の仕組みについて。', path: '/about' });
  return (
    <>
      <Breadcrumbs items={[{ label: 'このサイトについて' }]} />
      <h1>このサイトについて・掲載方針</h1>
      <section>
        <h2>目的</h2>
        <p>ファッションジャンル・用語・アイテム・コーディネートの考え方・髪型・メイクを体系的にまとめ、初心者から上級者、VRChatのアバター改変やキャラクター衣装を考える方まで使える図鑑を目指しています。</p>
        <p>収録数：ジャンル{styles.length}件／用語{terms.length}件／アイテム{items.length}件／テクニック{techniques.length}件／トレンド記事{trends.length}件（データ最終更新：{lastUpdated}）</p>
      </section>
      <section>
        <h2>基礎知識と最新トレンドの区別</h2>
        <ul className="bullets">
          <li><strong>基礎知識</strong>：時間がたっても変わりにくい知識（ジャンル・用語・アイテム・テクニック・髪型・メイク）。</li>
          <li><strong>最新トレンド</strong>：その時期に注目されている情報。対象年月・取得日・信頼度を明記し、過去の情報はアーカイブとして残します。</li>
          <li>定番化したトレンドは「定番化」ラベルを付け、基礎知識への移行候補として扱います。</li>
        </ul>
      </section>
      <section>
        <h2>情報の収集と掲載のルール</h2>
        <ul className="bullets">
          <li>各サイトの robots.txt・利用規約を守り、記事本文や画像の転載は行いません。</li>
          <li>情報は独自の文章で要約し、すべての記事に出典URLを記載します。</li>
          <li>出典が確認できない情報、複数の情報源で確認できない情報は「最新トレンド」として公開しません。</li>
          <li>「情報の確認状態」：<em>確認済み</em>＝編集者が出典と照合済み／<em>出典紐付け済み</em>＝出典はあるが編集者による詳細な照合が未了／<em>未確認</em>＝確認中。</li>
        </ul>
      </section>
      <section>
        <h2>毎月の自動更新</h2>
        <p>毎月1日（日本時間12時）にGitHub Actionsが情報源（RSS等）から公開情報を収集し、AIで日本語の要約記事を作成します。構文・必須項目・出典・重複・転載チェック・ビルド・テストをすべて通過した場合のみ自動で反映し、条件を満たさない場合はPull Requestとして保留され、人が確認します。</p>
      </section>
      <section>
        <h2>個人データについて</h2>
        <p>お気に入り・閲覧履歴はお使いのブラウザ（LocalStorage）だけに保存され、外部へは送信されません。アクセス解析は使用していません。</p>
      </section>
      <p><Link to="/">トップへ戻る</Link></p>
    </>
  );
}
