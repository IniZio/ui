import { expect, test, type Locator } from '@playwright/test';
import {
  BUTTON_PROBES,
  CONTROL_RADIUS,
  DIALOG_PROBE,
  FLOAT_RADIUS_EXTRA,
  type Probe,
} from '../density.ts';
import { MATRIX, THEMES, type Theme } from '../env.ts';
import { openFixture, openStory } from '../pages.ts';
import { storyIdOf } from '../registry.ts';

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

function expected(probe: Probe, theme: Theme): Sizes {
  const control = CONTROL_RADIUS[theme];
  const radius = probe.radius === 'control' ? control : control + FLOAT_RADIUS_EXTRA;
  const sizes = {
    height: probe.height,
    fontSize: probe.fontSize,
    lineHeight: probe.lineHeight,
    fontWeight: probe.fontWeight,
    border: probe.border,
    padding: probe.padding,
    radius,
  };
  return Object.fromEntries(Object.entries(sizes).filter(([, v]) => v !== undefined)) as Sizes;
}

const pick = (all: Sizes, keys: Sizes) =>
  Object.fromEntries(Object.keys(keys).map((k) => [k, all[k]]));

for (const { theme, scheme } of MATRIX) {
  for (const rendering of ['react', 'html'] as const) {
    test(`G6 density: Button ${rendering} ${theme}/${scheme}`, async ({ page }) => {
      if (rendering === 'react') {
        await openStory(page, storyIdOf('Button', 'AllVariants'), theme, scheme);
      } else {
        await openFixture(page, 'Button', theme, scheme);
      }
      for (const probe of BUTTON_PROBES) {
        const want = expected(probe, theme);
        const got = await measure(page.locator(probe.selector).first());
        expect.soft(pick(got, want), probe.name).toEqual(want);
      }
    });
  }
}

for (const theme of THEMES) {
  test(`G6 density: Dialog react ${theme}/light`, async ({ page }) => {
    await openStory(page, storyIdOf('Dialog', 'Default'), theme, 'light');
    const want = expected(DIALOG_PROBE, theme);
    const got = await measure(page.locator(DIALOG_PROBE.selector));
    expect(pick(got, want), DIALOG_PROBE.name).toEqual(want);
  });
}
