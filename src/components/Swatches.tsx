import type { ColorSwatch } from '../data/schema';

export function Swatches({ colors, size = 'md' }: { colors: ColorSwatch[]; size?: 'sm' | 'md' }) {
  return (
    <ul className={`swatches swatches-${size}`}>
      {colors.map((c) => (
        <li key={c.name + c.hex}>
          <span className="swatch" style={{ background: c.hex }} aria-hidden="true" />
          <span className="swatch-name">{c.name}</span>
        </li>
      ))}
    </ul>
  );
}
