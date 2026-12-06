import type { Diagram as D } from '../data/schema';

const LABEL: Record<D, string> = {
  'a-line': 'Aライン：上が細く、裾に向かって広がる',
  'i-line': 'Iライン：上下とも細く、縦にまっすぐ',
  'y-line': 'Yライン：上にボリューム、下は細く',
  'x-line': 'Xライン：肩と裾を広げ、ウエストを絞る',
  'o-line': 'Oライン：胴回りに丸みのあるボリューム',
  'color-wheel': '色相環（12色）：隣り合う色は類似色、向かい合う色は補色',
  balance: 'ボリュームバランス：上下どちらか一方にボリュームを置く',
  layer: 'レイヤード：丈・色・素材の違う服を重ねて見せる',
};

/** シルエットや色相環などの簡易図解（画像を使わずSVGで描画） */
export function Diagram({ type }: { type: D }) {
  return (
    <figure className="diagram">
      <svg viewBox="0 0 200 200" role="img" aria-label={LABEL[type]} width="180" height="180">
        {shape(type)}
      </svg>
      <figcaption>{LABEL[type]}</figcaption>
    </figure>
  );
}

const fill = 'var(--accent-soft)';
const stroke = 'var(--accent)';
function shape(t: D) {
  const head = <circle cx="100" cy="28" r="14" fill="none" stroke={stroke} strokeWidth="3" />;
  switch (t) {
    case 'a-line':
      return (<>{head}<path d="M85 48 H115 L150 170 H50 Z" fill={fill} stroke={stroke} strokeWidth="3" /></>);
    case 'i-line':
      return (<>{head}<path d="M84 48 H116 L114 180 H86 Z" fill={fill} stroke={stroke} strokeWidth="3" /></>);
    case 'y-line':
      return (<>{head}<path d="M50 50 H150 L125 110 H75 Z" fill={fill} stroke={stroke} strokeWidth="3" /><path d="M82 110 H118 L112 185 H88 Z" fill={fill} stroke={stroke} strokeWidth="3" /></>);
    case 'x-line':
      return (<>{head}<path d="M60 48 H140 L110 105 L150 180 H50 L90 105 Z" fill={fill} stroke={stroke} strokeWidth="3" /></>);
    case 'o-line':
      return (<>{head}<ellipse cx="100" cy="110" rx="55" ry="62" fill={fill} stroke={stroke} strokeWidth="3" /></>);
    case 'balance':
      return (<><rect x="40" y="25" width="120" height="70" rx="10" fill={fill} stroke={stroke} strokeWidth="3" /><rect x="78" y="100" width="44" height="85" rx="6" fill="none" stroke={stroke} strokeWidth="3" /></>);
    case 'layer':
      return (<><rect x="50" y="30" width="100" height="150" rx="8" fill="#e9e2d8" stroke={stroke} strokeWidth="3" /><rect x="62" y="40" width="76" height="120" rx="6" fill={fill} stroke={stroke} strokeWidth="2" /><rect x="74" y="50" width="52" height="135" rx="4" fill="#fff" stroke={stroke} strokeWidth="2" /></>);
    case 'color-wheel': {
      const hues = Array.from({ length: 12 }, (_, i) => i * 30);
      return (
        <>
          {hues.map((h, i) => {
            const a0 = ((i * 30 - 105) * Math.PI) / 180;
            const a1 = ((i * 30 - 75) * Math.PI) / 180;
            const r = 90;
            const p = (a: number, rr: number) => `${(100 + rr * Math.cos(a)).toFixed(1)} ${(100 + rr * Math.sin(a)).toFixed(1)}`;
            return <path key={h} d={`M${p(a0, 40)} L${p(a0, r)} A${r} ${r} 0 0 1 ${p(a1, r)} L${p(a1, 40)} A40 40 0 0 0 ${p(a0, 40)} Z`} fill={`hsl(${h} 70% 55%)`} />;
          })}
        </>
      );
    }
  }
}
