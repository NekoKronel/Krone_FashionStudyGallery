import { useEffect, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { backlinks, entryPath, findTermOrItem, getEntry, hairstylesForStyle, makeupForStyle, resolveIds, trendsRelatedTo } from '../data';
import type { Entry, Hairstyle, Item, Makeup, Style, Technique, Term } from '../data/schema';
import { HAIR_LENGTH, KIND_PATHS, KINDS, VERIFICATION } from '../data/labels';
import { Badges, groupLabel } from '../components/Badges';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { Diagram } from '../components/Diagram';
import { FavoriteButton } from '../components/FavoriteButton';
import { BulletList, LinkedText, Paragraphs } from '../components/LinkedText';
import { Swatches } from '../components/Swatches';
import { recordView } from '../utils/storage';
import { useHead } from '../utils/seo';
import { NotFoundPage } from './NotFoundPage';

const LIST_TITLE = { style: 'ジャンル図鑑', term: '用語図鑑', item: 'アイテム図鑑', technique: 'テクニック', hairstyle: '髪型図鑑', makeup: 'メイク図鑑', trend: '最新トレンド' } as const;

export function DetailPage({ kind }: { kind: 'style' | 'term' | 'item' | 'technique' | 'hairstyle' | 'makeup' }) {
  const { id = '' } = useParams();
  const e = getEntry(kind, id);
  if (!e) return <NotFoundPage />;
  return <EntryDetail e={e} />;
}

export function EntryDetail({ e }: { e: Entry }) {
  const key = `${e.kind}:${e.id}`;
  useEffect(() => recordView(key), [key]);
  useHead({
    title: e.kind === 'trend' ? `${e.name}（トレンド）` : `${e.name}とは`,
    description: e.summary,
    path: entryPath(e),
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': e.kind === 'technique' ? 'HowTo' : e.kind === 'trend' ? 'Article' : 'DefinedTerm',
      name: e.name,
      description: e.summary,
      dateModified: e.updatedAt,
      ...(e.kind === 'technique' ? { step: e.howTo.map((t) => ({ '@type': 'HowToStep', text: t })) } : {}),
    },
  });
  const listPath = e.kind === 'trend' ? '/trends' : KIND_PATHS[e.kind];
  const crumbs =
    e.kind === 'trend'
      ? [{ label: LIST_TITLE.trend, to: '/trends' }, { label: e.targetMonth.replace('-', '年') + '月', to: `/trends/${e.targetMonth}` }, { label: e.name }]
      : [{ label: LIST_TITLE[e.kind], to: listPath }, { label: groupLabel(e), to: `${listPath}?group=${e.group}` }, { label: e.name }];

  return (
    <article className="detail">
      <Breadcrumbs items={crumbs} />
      <header className="detail-header">
        <p className="kicker">{e.kind === 'trend' ? '最新トレンド' : `基礎知識｜${KINDS[e.kind]}`}</p>
        <h1>{e.name}</h1>
        <p className="reading">
          読み方：{e.reading}
          {e.aliases.length > 0 && <>　／　別名：{e.aliases.join('、')}</>}
        </p>
        <Badges e={e} />
        <FavoriteButton k={key} />
      </header>

      <nav className="toc" aria-label="この記事の目次">
        <details>
          <summary>目次</summary>
          <ol>{tocOf(e).map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}</ol>
        </details>
      </nav>

      <section className="summary-box" id="summary" aria-labelledby="h-summary">
        <h2 id="h-summary">ひとことで言うと（初心者向け）</h2>
        <p><LinkedText text={e.summary} selfId={e.id} /></p>
      </section>

      <Section id="detail" title="詳しい説明">
        <Paragraphs text={e.description} selfId={e.id} />
        {e.diagram && <Diagram type={e.diagram} />}
      </Section>

      {e.kind === 'style' && <StyleBody e={e} />}
      {(e.kind === 'term' || e.kind === 'item') && <TermBody e={e} />}
      {e.kind === 'technique' && <TechniqueBody e={e} />}
      {e.kind === 'hairstyle' && <HairstyleBody e={e} />}
      {e.kind === 'makeup' && <MakeupBody e={e} />}
      {e.kind === 'trend' && <TrendBody e={e} />}

      <RelatedBlock e={e} />
      <SourcesBlock e={e} />
      <p className="more"><Link to={listPath}>← {LIST_TITLE[e.kind]}の一覧へ戻る</Link></p>
    </article>
  );
}

function tocOf(e: Entry): [string, string][] {
  const t: [string, string][] = [['summary', 'ひとことで言うと'], ['detail', '詳しい説明']];
  if (e.kind === 'style') t.push(['history', '歴史・由来'], ['features', '特徴とシルエット'], ['colors', 'よく使われる色'], ['items', '代表的なアイテム'], ['points', 'コーディネートのポイント'], ['compare', '相性・似ているジャンル'], ['vrchat', 'VRChatで再現するポイント']);
  if (e.kind === 'term' || e.kind === 'item') t.push(['usage', '使用例'], ['compare', '似た用語・間違えやすい用語'], ['vrchat', 'VRChatでの活用例']);
  if (e.kind === 'technique') t.push(['whatis', 'どんな技術か'], ['howto', '具体的な使い方'], ['why', 'なぜ効果的か'], ['examples', '良い例・悪い例'], ['combos', '組み合わせの例'], ['vrchat', 'VRChatでの応用']);
  if (e.kind === 'hairstyle') t.push(['history', '由来・広まった経緯'], ['features', '特徴'], ['order', '美容室での頼み方'], ['styling', 'セット・お手入れ'], ['suited', '似合いやすい人・選び方'], ['points', '服装と合わせるポイント'], ['compare', '合うジャンル・似ている髪型'], ['vrchat', 'VRChatでの取り入れ方']);
  if (e.kind === 'makeup') t.push(['history', '由来・広まった経緯'], ['features', '特徴'], ['steps', 'やり方'], ['tips', 'うまく仕上げるコツ'], ['points', '服装・髪型と合わせるポイント'], ['compare', '合うジャンル・似ているメイク'], ['cautions', '注意点'], ['vrchat', 'VRChatでの取り入れ方']);
  if (e.kind === 'trend') t.push(['reasons', '注目されている理由'], ['features', '特徴'], ['examples', 'コーディネート例']);
  t.push(['related', '関連情報'], ['sources', '出典・情報の状態']);
  return t;
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`h-${id}`} className="detail-section">
      <h2 id={`h-${id}`}>{title}</h2>
      {children}
    </section>
  );
}

function ItemTable({ rows, selfId }: { rows: [string, string[]][]; selfId: string }) {
  return (
    <dl className="item-table">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v.map((t, i) => <span key={i} className="pill"><LinkedText text={t} selfId={selfId} /></span>)}</dd>
        </div>
      ))}
    </dl>
  );
}

function StyleBody({ e }: { e: Style }) {
  const confusing = e.confusing.map((c) => ({ c, s: getEntry('style', c.id) })).filter((x) => x.s);
  return (
    <>
      <Section id="history" title="歴史・由来"><Paragraphs text={e.history} selfId={e.id} /></Section>
      <Section id="features" title="ファッションの特徴と代表的なシルエット">
        <h3>特徴</h3>
        <BulletList items={e.features} selfId={e.id} />
        <h3>代表的なシルエット</h3>
        <BulletList items={e.silhouettes} selfId={e.id} />
      </Section>
      <Section id="colors" title="よく使用される色"><Swatches colors={e.colors} /></Section>
      <Section id="items" title="代表的なアイテム">
        <ItemTable selfId={e.id} rows={[['トップス', e.tops], ['ボトムス', e.bottoms], ['靴', e.shoes], ['小物・アクセサリー', e.accessories]]} />
      </Section>
      <Section id="points" title="コーディネートのポイント"><BulletList items={e.points} selfId={e.id} /></Section>
      <Section id="compare" title="相性の良いジャンル・似ているジャンル">
        <LinkRow label="相性の良いジャンル" entries={resolveIds('style', e.compatible)} />
        <LinkRow label="似ているジャンル" entries={resolveIds('style', e.similar)} />
        <LinkRow label="このジャンルに合う髪型" entries={hairstylesForStyle(e.id)} />
        <LinkRow label="このジャンルに合うメイク" entries={makeupForStyle(e.id)} />
        {confusing.length > 0 && (
          <>
            <h3>違いが分かりにくいジャンル</h3>
            <dl className="compare-list">
              {confusing.map(({ c, s }) => (
                <div key={c.id}>
                  <dt><Link to={entryPath(s!)}>{s!.name}</Link>との違い</dt>
                  <dd><LinkedText text={c.difference} selfId={e.id} /></dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </Section>
      <Section id="vrchat" title="VRChatで再現する際のポイント"><BulletList items={e.vrchatTips} selfId={e.id} /></Section>
    </>
  );
}

function HairstyleBody({ e }: { e: Hairstyle }) {
  const confusing = e.confusing.map((c) => ({ c, h: getEntry('hairstyle', c.id) })).filter((x) => x.h);
  return (
    <>
      <Section id="history" title="由来・広まった経緯"><Paragraphs text={e.history} selfId={e.id} /></Section>
      <Section id="features" title="特徴">
        <p><span className="pill">長さの目安：{HAIR_LENGTH[e.length]}</span></p>
        <BulletList items={e.features} selfId={e.id} />
        {e.colors.length > 0 && <><h3>代表的な色</h3><Swatches colors={e.colors} /></>}
      </Section>
      <Section id="order" title="美容室での頼み方・伝え方"><BulletList items={e.howToOrder} selfId={e.id} /></Section>
      <Section id="styling" title="セット・スタイリング・お手入れ"><BulletList items={e.styling} selfId={e.id} /></Section>
      <Section id="suited" title="似合いやすい人・選び方の目安">
        <BulletList items={e.suitedFor} selfId={e.id} />
        <p className="muted small">あくまで目安です。髪質・顔立ち・好みによって印象は変わるので、美容師に相談しながら調整してください。</p>
      </Section>
      <Section id="points" title="服装と合わせるときのポイント"><BulletList items={e.points} selfId={e.id} /></Section>
      <Section id="compare" title="合うファッションジャンル・似ている髪型">
        <LinkRow label="合うファッションジャンル" entries={resolveIds('style', e.matchingStyles)} />
        <LinkRow label="似ている髪型" entries={resolveIds('hairstyle', e.similar)} />
        {confusing.length > 0 && (
          <>
            <h3>違いが分かりにくい髪型</h3>
            <dl className="compare-list">
              {confusing.map(({ c, h }) => (
                <div key={c.id}>
                  <dt><Link to={entryPath(h!)}>{h!.name}</Link>との違い</dt>
                  <dd><LinkedText text={c.difference} selfId={e.id} /></dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </Section>
      <Section id="vrchat" title="VRChatでの取り入れ方"><BulletList items={e.vrchatTips} selfId={e.id} /></Section>
    </>
  );
}

function TermBody({ e }: { e: Term | Item }) {
  const confusing = e.confusingTerms.map((c) => ({ c, t: findTermOrItem(c.id) })).filter((x) => x.t);
  return (
    <>
      <Section id="usage" title="使用例"><BulletList items={e.usage} selfId={e.id} /></Section>
      <Section id="compare" title="似た意味の用語・間違えやすい用語">
        <LinkRow label="似た意味の用語" entries={resolveIds('termOrItem', e.similarTerms)} />
        {confusing.length > 0 ? (
          <dl className="compare-list">
            {confusing.map(({ c, t }) => (
              <div key={c.id}>
                <dt><Link to={entryPath(t!)}>{t!.name}</Link>との違い</dt>
                <dd><LinkedText text={c.difference} selfId={e.id} /></dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="muted">特に間違えやすい用語は登録されていません。</p>
        )}
      </Section>
      <Section id="vrchat" title="VRChatでの活用例"><p><LinkedText text={e.vrchatUsage} selfId={e.id} /></p></Section>
    </>
  );
}

function TechniqueBody({ e }: { e: Technique }) {
  return (
    <>
      <Section id="whatis" title="どのような技術なのか"><Paragraphs text={e.whatIs} selfId={e.id} /></Section>
      <Section id="howto" title="具体的な使用方法">
        <ol className="steps">{e.howTo.map((t, i) => <li key={i}><LinkedText text={t} selfId={e.id} /></li>)}</ol>
      </Section>
      <Section id="why" title="なぜ効果的なのか"><Paragraphs text={e.why} selfId={e.id} /></Section>
      <Section id="examples" title="良い例・悪い例">
        <div className="good-bad">
          <div className="good"><h3>◯ 良い例</h3><BulletList items={e.goodExamples} selfId={e.id} /></div>
          <div className="bad"><h3>✕ 悪い例</h3><BulletList items={e.badExamples} selfId={e.id} /></div>
        </div>
        {e.palettes.length > 0 && (
          <div className="palettes">
            {e.palettes.map((p, i) => (
              <figure key={i} className={p.good ? 'good' : 'bad'}>
                <figcaption>{p.good ? '◯' : '✕'} {p.label}</figcaption>
                <div className="palette-bar">{p.colors.map((c, j) => <span key={j} style={{ background: c.hex }} title={c.name} />)}</div>
                <p className="small muted">{p.colors.map((c) => c.name).join(' ＋ ')}{p.note ? `｜${p.note}` : ''}</p>
              </figure>
            ))}
          </div>
        )}
      </Section>
      <Section id="combos" title="組み合わせの例"><BulletList items={e.combinations} selfId={e.id} /></Section>
      <Section id="vrchat" title="VRChatでの応用方法"><Paragraphs text={e.vrchat} selfId={e.id} /></Section>
    </>
  );
}

function TrendBody({ e }: { e: Extract<Entry, { kind: 'trend' }> }) {
  return (
    <>
      <Section id="reasons" title="注目されている理由"><BulletList items={e.reasons} selfId={e.id} /></Section>
      <Section id="features" title="特徴">
        <BulletList items={e.features} selfId={e.id} />
        {e.colors.length > 0 && <Swatches colors={e.colors} />}
      </Section>
      <Section id="examples" title="具体的なコーディネート例"><BulletList items={e.examples} selfId={e.id} /></Section>
    </>
  );
}

function MakeupBody({ e }: { e: Makeup }) {
  const confusing = e.confusing.map((c) => ({ c, m: getEntry('makeup', c.id) })).filter((x) => x.m);
  return (
    <>
      <Section id="history" title="由来・広まった経緯"><Paragraphs text={e.history} selfId={e.id} /></Section>
      <Section id="features" title="特徴">
        <BulletList items={e.features} selfId={e.id} />
        {e.colors.length > 0 && <><h3>よく使われる色</h3><Swatches colors={e.colors} /></>}
      </Section>
      <Section id="steps" title="やり方（基本の手順）">
        <ol className="steps">{e.steps.map((t, i) => <li key={i}><LinkedText text={t} selfId={e.id} /></li>)}</ol>
        {e.tools.length > 0 && <><h3>使う道具・アイテム</h3><ul className="chip-list">{e.tools.map((t) => <li key={t}><span className="pill">{t}</span></li>)}</ul></>}
      </Section>
      <Section id="tips" title="うまく仕上げるコツ"><BulletList items={e.tips} selfId={e.id} /></Section>
      <Section id="points" title="服装・髪型と合わせるときのポイント"><BulletList items={e.points} selfId={e.id} /></Section>
      <Section id="compare" title="合うファッションジャンル・似ているメイク">
        <LinkRow label="合うファッションジャンル" entries={resolveIds('style', e.matchingStyles)} />
        <LinkRow label="似ている・一緒に使うメイク" entries={resolveIds('makeup', e.similar)} />
        {confusing.length > 0 && (
          <>
            <h3>違いが分かりにくいもの</h3>
            <dl className="compare-list">
              {confusing.map(({ c, m }) => (
                <div key={c.id}>
                  <dt><Link to={entryPath(m!)}>{m!.name}</Link>との違い</dt>
                  <dd><LinkedText text={c.difference} selfId={e.id} /></dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </Section>
      <Section id="cautions" title="注意点">
        {e.cautions.length > 0 && <BulletList items={e.cautions} selfId={e.id} />}
        <p className="muted small">化粧品は製品ごとに使い方や注意事項が異なります。使用前にパッケージの表示を確認し、肌や目に赤み・かゆみ・痛みなどの異常が出たら使用をやめ、必要に応じて皮膚科・眼科に相談してください。</p>
      </Section>
      <Section id="vrchat" title="VRChatでの取り入れ方"><BulletList items={e.vrchatTips} selfId={e.id} /></Section>
    </>
  );
}

function LinkRow({ label, entries }: { label: string; entries: Entry[] }) {
  if (!entries.length) return null;
  return (
    <div className="link-row">
      <h3>{label}</h3>
      <ul className="chip-list">
        {entries.map((x) => <li key={x.kind + x.id}><Link className="chip" to={entryPath(x)} title={x.summary}>{x.name}</Link></li>)}
      </ul>
    </div>
  );
}

function RelatedBlock({ e }: { e: Entry }) {
  const rs = resolveIds('style', e.related.styles);
  const rt = resolveIds('termOrItem', [...e.related.terms, ...e.related.items]);
  const rq = resolveIds('technique', e.related.techniques);
  const rh = resolveIds('hairstyle', e.related.hairstyles);
  const rm = resolveIds('makeup', e.related.makeup);
  const rtr = trendsRelatedTo(e);
  const back = backlinks(e).filter((b) => ![...rs, ...rt, ...rq, ...rh, ...rm].includes(b)).slice(0, 12);
  const has = rs.length + rt.length + rq.length + rh.length + rm.length + rtr.length + back.length > 0;
  return (
    <section id="related" aria-labelledby="h-related" className="detail-section related">
      <h2 id="h-related">関連情報</h2>
      {!has && <p className="muted">関連情報は現在登録されていません。</p>}
      <LinkRow label={e.kind === 'trend' ? '関連する基礎知識：ジャンル' : '関連ジャンル'} entries={rs} />
      <LinkRow label={e.kind === 'trend' ? '関連する基礎知識：用語・アイテム' : '関連する用語・アイテム'} entries={rt} />
      <LinkRow label={e.kind === 'trend' ? '関連する基礎知識：テクニック' : '関連テクニック'} entries={rq} />
      <LinkRow label={e.kind === 'trend' ? '関連する基礎知識：髪型' : '関連する髪型'} entries={rh} />
      <LinkRow label={e.kind === 'trend' ? '関連する基礎知識：メイク' : '関連するメイク'} entries={rm} />
      {rtr.length > 0 && <LinkRow label="関連する最新トレンド記事" entries={rtr} />}
      <LinkRow label="この項目に言及している記事" entries={back} />
      <div className="tags">
        <h3>タグ</h3>
        <ul className="chip-list">{e.tags.map((t) => <li key={t}><Link className="chip chip-tag" to={`/search?tag=${encodeURIComponent(t)}`}>#{t}</Link></li>)}</ul>
      </div>
    </section>
  );
}

function SourcesBlock({ e }: { e: Entry }) {
  return (
    <section id="sources" aria-labelledby="h-sources" className="detail-section sources">
      <h2 id="h-sources">出典・情報の状態</h2>
      <ul>
        {e.sources.map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a>
            {s.publisher && <>（{s.publisher}）</>}
            {s.publishedAt && <span className="muted small">　公開日：{s.publishedAt}</span>}
            {s.accessedAt && <span className="muted small">　参照日：{s.accessedAt}</span>}
          </li>
        ))}
      </ul>
      <dl className="meta">
        <div><dt>情報の確認状態</dt><dd>{VERIFICATION[e.verification]}</dd></div>
        <div><dt>登録日</dt><dd>{e.createdAt}</dd></div>
        <div><dt>最終更新日</dt><dd>{e.updatedAt}</dd></div>
        {e.kind === 'trend' && (
          <>
            <div><dt>対象年月</dt><dd>{e.targetMonth}</dd></div>
            <div><dt>情報取得日</dt><dd>{e.fetchedAt}</dd></div>
            <div><dt>記事の作成</dt><dd>{e.generatedBy === 'ai' ? 'AIが出典をもとに要約し、自動検証を通過' : '編集者が出典をもとに作成'}</dd></div>
          </>
        )}
      </dl>
      <p className="small muted">本文は出典をもとに独自の文章で要約したものです。誤りに気づいた場合はGitHubのIssueでお知らせください。</p>
    </section>
  );
}
