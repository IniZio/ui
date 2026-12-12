import type { Locator, Page } from '@playwright/test';
import { CONTROL_RADIUS, RADIUS_ROLE, type DensityRow, type Side, type Sides } from './density.ts';
import type { Theme, Viewport } from './env.ts';

type Sizes = Record<string, number | string>;

/** A row whose selector matches nothing fails after this, so the pairs after it still run. */
const MISSING_ROW_MS = 5_000;

const SIDES: readonly Side[] = ['top', 'right', 'bottom', 'left'];
const cap = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

/** Every element the selector finds, measured one by one. */
async function measure(
  target: Locator,
  pseudo: DensityRow['pseudo'],
  onTop: boolean,
): Promise<Sizes[]> {
  await target.first().waitFor({ state: 'attached', timeout: MISSING_ROW_MS });
  return target.evaluateAll(
    (els, [pseudo, onTop]) => {
      const scroll = [scrollX, scrollY] as const;
      /* A hit test finds what is painted on top. The element takes hits for the test, since a glyph over a control usually lets them through. */
      const topAt = (el: Element) => {
        el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        const box = el.getBoundingClientRect();
        const style = (el as HTMLElement).style;
        const before = style.pointerEvents;
        style.pointerEvents = 'auto';
        const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
        style.pointerEvents = before;
        return hit !== null && el.contains(hit) ? 1 : 0;
      };
      const sizes = els.map((el) => {
        const s = getComputedStyle(el, pseudo);
        const px = (v: string) => Number.parseFloat(v);
        const box = el.getBoundingClientRect();
        return {
          height: pseudo ? px(s.height) : box.height,
          width: pseudo ? px(s.width) : box.width,
          bottom: innerHeight - box.bottom,
          fontSize: px(s.fontSize),
          lineHeight: px(s.lineHeight),
          fontWeight: Number(s.fontWeight),
          borderTop: px(s.borderTopWidth),
          borderRight: px(s.borderRightWidth),
          borderBottom: px(s.borderBottomWidth),
          borderLeft: px(s.borderLeftWidth),
          paddingTop: px(s.paddingTop),
          paddingRight: px(s.paddingRight),
          paddingBottom: px(s.paddingBottom),
          paddingLeft: px(s.paddingLeft),
          radius: px(s.borderTopLeftRadius),
          color: s.color,
          onTop: onTop ? topAt(el) : 0,
        };
      });
      scrollTo(...scroll);
      return sizes;
    },
    [pseudo, onTop] as const,
  );
}

function radiusOf(row: DensityRow, theme: Theme): number | undefined {
  if (row.radius === undefined) return undefined;
  return RADIUS_ROLE[row.radius](CONTROL_RADIUS[theme]);
}

/** A bare number is the width of all four sides. An object names only the sides it checks. */
function sidesOf(prefix: 'border' | 'padding', sides: Sides | undefined): Sizes {
  if (sides === undefined) return {};
  const out: Sizes = {};
  for (const side of SIDES) {
    const width = typeof sides === 'number' ? sides : sides[side];
    if (width !== undefined) out[prefix + cap(side)] = width;
  }
  return out;
}

/** What a density check reads: the sizes, or the colour of the rows that name a token. */
export type Reads = 'geometry' | 'colour';

function expected(base: DensityRow, theme: Theme, viewport: Viewport): Sizes {
  const row: DensityRow = { ...base };
  if (viewport.coarse) Object.assign(row, base.coarse);
  if (viewport.name === 'phone') Object.assign(row, base.phone);
  Object.assign(row, base.themes?.[theme]);
  const sizes = {
    height: row.height,
    width: row.width,
    fontSize: row.fontSize,
    lineHeight: row.lineHeight,
    fontWeight: row.fontWeight,
    radius: radiusOf(row, theme),
    bottom: row.bottom,
    onTop: row.onTop ? 1 : undefined,
  };
  const defined = Object.entries(sizes).filter(([, v]) => v !== undefined) as [string, number][];
  return {
    ...Object.fromEntries(defined),
    ...sidesOf('border', row.border),
    ...sidesOf('padding', row.padding),
  };
}

const pick = (all: Sizes, keys: Sizes): Sizes =>
  Object.fromEntries(Object.keys(keys).map((k) => [k, all[k] as number | string]));

export type Measured = { row: DensityRow; index: number; count: number; got: Sizes; want: Sizes };

/** The colour the page computes for a token, as getComputedStyle reports an element's color. */
const tokenColor = (page: Page, token: string) =>
  page.evaluate((name) => {
    const probe = document.createElement('i');
    probe.style.setProperty('color', `var(--os-${name})`);
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, token);

/** One entry per fixed size a component names and per element: what the page computes against what the design says. */
export async function measureRows(
  page: Page,
  rows: readonly DensityRow[],
  theme: Theme,
  viewport: Viewport,
  reads: Reads,
): Promise<Measured[]> {
  const out: Measured[] = [];
  for (const row of rows) {
    if (row.at && !row.at.includes(viewport.name)) continue;
    if (reads === 'colour' && row.color === undefined) continue;
    const want: Sizes =
      reads === 'geometry' || row.color === undefined
        ? expected(row, theme, viewport)
        : { color: await tokenColor(page, row.color) };
    const found = await measure(page.locator(row.selector), row.pseudo, want.onTop === 1);
    found.forEach((all, index) => {
      out.push({ row, index, count: found.length, got: pick(all, want), want });
    });
  }
  return out;
}
