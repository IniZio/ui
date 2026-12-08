import { interpolate, wcagContrast, type Rgb } from 'culori';
import { PAIRS, type Pair } from './contrast-pairs.ts';

/** Red, green, blue and alpha, each 0 to 255, as the browser paints the token. */
export type Rgba = readonly [number, number, number, number];

export const tokensOf = (pairs: readonly Pair[]) => [
  ...new Set(pairs.flatMap((p) => [p.fg, ...p.on])),
];

const channel = (v: number): Rgb['r'] => v / 255;

function over(color: Rgba, under?: Rgb): Rgb {
  const [r, g, b, a] = color;
  const flat: Rgb = { mode: 'rgb', r: channel(r), g: channel(g), b: channel(b) };
  if (!under || a === 255) return flat;
  const mixed = interpolate([under, flat], 'rgb')(a / 255);
  return { mode: 'rgb', r: mixed.r, g: mixed.g, b: mixed.b };
}

export type Measured = { pair: string; ratio: number; min: number };

/** Measures every pair. A translucent colour is composited over its background first. */
export function measure(
  resolved: Record<string, Rgba>,
  pairs: readonly Pair[] = PAIRS,
): Measured[] {
  const rgba = (token: string) => {
    const value = resolved[token];
    if (value === undefined) throw new Error(`token --${token} was not resolved`);
    return value;
  };
  const page = over(rgba('bg'));
  return pairs.flatMap((p) =>
    p.on.map((surface) => {
      const bg = over(rgba(surface), page);
      const fg = over(rgba(p.fg), bg);
      return {
        pair: `${p.group}: --${p.fg} on --${surface}`,
        ratio: wcagContrast(fg, bg),
        min: p.min,
      };
    }),
  );
}
