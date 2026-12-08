import { expect, test, type Locator } from '@playwright/test';
import { CONTROL_RADIUS, FLOAT_RADIUS_EXTRA, type DensityRow } from '../density.ts';
import { MATRIX, type Theme } from '../env.ts';
import { openOverlay } from '../overlay.ts';
import { openFixture, openStory } from '../pages.ts';
import { discover, gated } from '../registry.ts';

type Sizes = Record<string, number>;

async function measure(target: Locator): Promise<Sizes> {
  return target.evaluate((el) => {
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
  });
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

const pick = (all: Sizes, keys: Sizes) =>
  Object.fromEntries(Object.keys(keys).map((k) => [k, all[k]]));

// G6. Every row in a component's <Name>.gates.ts, in the story and, when it exists, the fixture.
// An overlay is measured open.
for (const component of gated(await discover())) {
  if (component.gates.density.length === 0) continue;
  const renderings =
    component.kind === 'dual' ? (['react', 'html'] as const) : (['react'] as const);
  for (const { theme, scheme } of MATRIX) {
    for (const rendering of renderings) {
      test(`G6 density: ${component.name} ${rendering} ${theme}/${scheme}`, async ({ page }) => {
        if (rendering === 'react') await openStory(page, component.storyId, theme, scheme);
        else await openFixture(page, component.name, theme, scheme);
        if (component.gates.open) await openOverlay(page, component.gates.open);
        for (const row of component.gates.density) {
          const want = expected(row, theme);
          const got = await measure(page.locator(row.selector).first());
          expect.soft(pick(got, want), row.name).toEqual(want);
        }
      });
    }
  }
}
