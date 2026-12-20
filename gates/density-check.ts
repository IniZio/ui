import type { Locator, Page } from '@playwright/test';
import {
  COLOUR_READS,
  CONTROL_RADIUS,
  RADIUS_ROLE,
  readsColour,
  type DensityRow,
  type Measure,
  type Side,
  type SideWidths,
  type Sides,
  type SideMeasure,
  type Sizes,
} from './density.ts';
import type { Theme, Viewport } from './env.ts';
import { edgeOf } from './shadow.ts';

/** What the page computes for one element: the measures, and the box-shadow the edge read parses. */
type Reading = Sizes & { boxShadow: string };

/** A row whose selector matches nothing fails after this, so the pairs after it still run. */
const MISSING_ROW_MS = 5_000;

const SIDES: readonly Side[] = ['top', 'right', 'bottom', 'left'];
const CAP = {
  top: 'Top',
  right: 'Right',
  bottom: 'Bottom',
  left: 'Left',
} as const satisfies Record<Side, Capitalize<Side>>;

/** Every element the selector finds, measured one by one. */
async function measure(
  target: Locator,
  pseudo: DensityRow['pseudo'],
  onTop: boolean,
): Promise<Reading[]> {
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
          background: s.backgroundColor,
          boxShadow: s.boxShadow,
          onTop: onTop ? topAt(el) : 0,
          visibility: s.visibility,
          clipped: el.scrollWidth > el.clientWidth ? 1 : 0,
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

const isUniform = (sides: Sides): sides is number => Number.isFinite(sides);

/** The width of each side a row names. A bare number is the width of all four sides. */
function parseSides(sides: Sides): SideWidths {
  if (!isUniform(sides)) return sides;
  return { top: sides, right: sides, bottom: sides, left: sides };
}

function sidesOf(prefix: 'border' | 'padding', sides: Sides | undefined): Sizes {
  if (sides === undefined) return {};
  const widths = parseSides(sides);
  const out: Sizes = {};
  for (const side of SIDES) {
    const width = widths[side];
    const key: SideMeasure = `${prefix}${CAP[side]}`;
    if (width !== undefined) out[key] = width;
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
    visibility: row.visibility,
    clipped: row.clipped === undefined ? undefined : Number(row.clipped),
  };
  const defined = Object.entries(sizes).filter(([, v]) => v !== undefined) as [
    Measure,
    number | string,
  ][];
  return {
    ...(Object.fromEntries(defined) as Sizes),
    ...sidesOf('border', row.border),
    ...sidesOf('padding', row.padding),
  };
}

const measures = (sizes: Sizes) => Object.keys(sizes) as Measure[];

const pick = (all: Sizes, keys: Sizes): Sizes =>
  Object.fromEntries(measures(keys).map((k) => [k, all[k]]));

export type Measured = { row: DensityRow; index: number; count: number; got: Sizes; want: Sizes };

/** The colour the page computes for a token, as getComputedStyle reports it. */
const tokenColor = (page: Page, token: string) =>
  page.evaluate((name) => {
    const probe = document.createElement('i');
    probe.style.setProperty('color', `var(--os-${name})`);
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, token);

/** The colours a row names, resolved from their tokens in the page. */
async function colourWant(page: Page, row: DensityRow): Promise<Sizes> {
  const want: Sizes = {};
  for (const read of COLOUR_READS) {
    const token = row[read];
    if (token !== undefined) want[read] = await tokenColor(page, token);
  }
  return want;
}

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
    if (reads === 'colour' && !readsColour(row)) continue;
    const want =
      reads === 'geometry' || !readsColour(row)
        ? expected(row, theme, viewport)
        : await colourWant(page, row);
    const found = await measure(page.locator(row.selector), row.pseudo, want.onTop === 1);
    found.forEach((reading, index) => {
      const all: Sizes =
        want.edge === undefined
          ? reading
          : { ...reading, edge: edgeOf(reading.boxShadow, String(want.edge)) };
      out.push({ row, index, count: found.length, got: pick(all, want), want });
    });
  }
  return out;
}
