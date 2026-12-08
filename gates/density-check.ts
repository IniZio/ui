import type { Locator, Page } from '@playwright/test';
import { CONTROL_RADIUS, FLOAT_RADIUS_EXTRA, type DensityRow } from './density.ts';
import type { Theme } from './env.ts';

type Sizes = Record<string, number>;

/** A row whose selector matches nothing fails after this, so the pairs after it still run. */
const MISSING_ROW_MS = 5_000;

async function measure(target: Locator): Promise<Sizes> {
  return target.evaluate(
    (el) => {
      const s = getComputedStyle(el);
      const px = (v: string) => Number.parseFloat(v);
      return {
        height: el.getBoundingClientRect().height,
        fontSize: px(s.fontSize),
        lineHeight: px(s.lineHeight),
        fontWeight: Number(s.fontWeight),
        border: px(s.borderTopWidth),
        padding: px(s.paddingTop),
        radius: px(s.borderTopLeftRadius),
      };
    },
    undefined,
    { timeout: MISSING_ROW_MS },
  );
}

function radiusOf(row: DensityRow, theme: Theme): number | undefined {
  if (row.radius === undefined) return undefined;
  const control = CONTROL_RADIUS[theme];
  return row.radius === 'control' ? control : control + FLOAT_RADIUS_EXTRA;
}

function expected(row: DensityRow, theme: Theme): Sizes {
  const sizes = {
    height: row.height,
    fontSize: row.fontSize,
    lineHeight: row.lineHeight,
    fontWeight: row.fontWeight,
    border: row.border,
    padding: row.padding,
    radius: radiusOf(row, theme),
  };
  return Object.fromEntries(Object.entries(sizes).filter(([, v]) => v !== undefined)) as Sizes;
}

const pick = (all: Sizes, keys: Sizes): Sizes =>
  Object.fromEntries(Object.keys(keys).map((k) => [k, all[k] as number]));

/** One row per fixed size a component names: what the page computes against what the design says. */
export async function measureRows(page: Page, rows: readonly DensityRow[], theme: Theme) {
  const out: { row: DensityRow; got: Sizes; want: Sizes }[] = [];
  for (const row of rows) {
    const want = expected(row, theme);
    const got = pick(await measure(page.locator(row.selector).first()), want);
    out.push({ row, got, want });
  }
  return out;
}
