import type { Entry } from '../data/schema';
import { CONFIDENCE, ERA, FORMALITY, GENDER, HAIR_GROUPS, ITEM_GROUPS, MAKEUP_GROUPS, KINDS, LEVEL, STYLE_GROUPS, TECHNIQUE_GROUPS, TERM_GROUPS, TREND_STATUS, TREND_TYPES } from '../data/labels';
import { formatMonth, isCurrentTrend } from '../data';

export function groupLabel(e: Entry): string {
  switch (e.kind) {
    case 'style': return STYLE_GROUPS[e.group];
    case 'term': return TERM_GROUPS[e.group];
    case 'item': return ITEM_GROUPS[e.group];
    case 'technique': return TECHNIQUE_GROUPS[e.group];
    case 'hairstyle': return HAIR_GROUPS[e.group];
    case 'makeup': return MAKEUP_GROUPS[e.group];
    case 'trend': return TREND_TYPES[e.trendType];
  }
}

export function TrendStatusBadge({ e }: { e: Extract<Entry, { kind: 'trend' }> }) {
  if (isCurrentTrend(e)) return <span className="badge badge-new">最新トレンド（{formatMonth(e.targetMonth)}）</span>;
  const label = e.status === 'current' ? '過去のトレンド' : TREND_STATUS[e.status];
  return <span className="badge badge-old">{label}（{formatMonth(e.targetMonth)}）</span>;
}

export function Badges({ e, compact = false }: { e: Entry; compact?: boolean }) {
  return (
    <div className="badges">
      <span className={`badge badge-kind badge-${e.kind}`}>{e.kind === 'trend' ? '最新トレンド' : `基礎知識・${KINDS[e.kind]}`}</span>
      <span className="badge">{groupLabel(e)}</span>
      {e.kind === 'trend' && <TrendStatusBadge e={e} />}
      <span className={`badge badge-level-${e.attributes.level}`}>{LEVEL[e.attributes.level]}</span>
      {e.attributes.vrchat && <span className="badge badge-vrc">VRChat向け</span>}
      {!compact && (
        <>
          <span className="badge">{e.attributes.gender.map((g) => GENDER[g]).join('・')}</span>
          <span className="badge">{FORMALITY[e.attributes.formality]}</span>
          <span className="badge">{ERA[e.attributes.era]}</span>
          {e.kind === 'trend' && <span className="badge">信頼度：{CONFIDENCE[e.confidence]}</span>}
        </>
      )}
    </div>
  );
}
