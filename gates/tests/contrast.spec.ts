import { expect, test } from '@playwright/test';
import { measure, tokensOf } from '../contrast.ts';
import { PAIRS } from '../contrast-pairs.ts';
import { PAIR_SCOPE } from '../checks.ts';
import { DESKTOP, pairsAt } from '../env.ts';
import { openTokens } from '../pages.ts';
import { attachData } from '../gate-data.ts';
import { keyAt, record } from '../record.ts';

for (const { theme, scheme } of pairsAt(DESKTOP, PAIR_SCOPE['G4 contrast'])) {
  test(`G4 contrast: ${theme}/${scheme}`, async ({ page }, info) => {
    const check = { gate: 'G4 contrast', component: '-', rendering: '-', theme, scheme } as const;
    record(info, check);
    await openTokens(page, theme, scheme);
    const resolved = await page.evaluate((names) => {
      const probe = document.createElement('i');
      document.body.append(probe);
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('no 2d canvas');
      const root = getComputedStyle(document.documentElement);
      const out: Record<string, [number, number, number, number]> = {};
      for (const name of names) {
        if (root.getPropertyValue(`--os-${name}`).trim() === '')
          throw new Error(`--os-${name} is not defined`);
        probe.style.setProperty('color', `var(--os-${name})`);
        const css = getComputedStyle(probe).color;
        if (!CSS.supports('color', css)) throw new Error(`--os-${name} computed to ${css}`);
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = css;
        ctx.fillRect(0, 0, 1, 1);
        const [r = 0, g = 0, b = 0, a = 0] = ctx.getImageData(0, 0, 1, 1).data;
        out[name] = [r, g, b, a];
      }
      return out;
    }, tokensOf(PAIRS));

    const measured = measure(resolved);
    info.annotations.push({ type: 'pairs', description: String(measured.length) });
    await attachData(info, keyAt(info, check), {
      kind: 'contrast',
      pairs: measured.map((m) => ({
        pair: m.pair,
        ratio: Math.round(m.ratio * 100) / 100,
        min: m.min,
      })),
    });
    const failing = measured
      .filter((m) => m.ratio < m.min)
      .map((m) => `${m.pair} = ${m.ratio.toFixed(2)}, needs ${m.min}`);
    expect(failing, `G4 contrast | - | - | ${theme}/${scheme}`).toEqual([]);
  });
}
