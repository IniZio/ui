import { expect, test } from '@playwright/test';
import { viewportOf } from '../env.ts';
import { openTokens } from '../pages.ts';

test('viewport: the page sees the project width and pointer', async ({ page }, info) => {
  const viewport = viewportOf(info);
  await openTokens(page, 'default', 'light');
  const seen = await page.evaluate(() => ({
    width: innerWidth,
    height: innerHeight,
    coarse: matchMedia('(pointer: coarse)').matches,
    fine: matchMedia('(pointer: fine)').matches,
    control: getComputedStyle(document.documentElement).getPropertyValue('--os-h-control').trim(),
  }));
  expect(seen).toEqual({
    width: viewport.width,
    height: viewport.height,
    coarse: viewport.coarse,
    fine: !viewport.coarse,
    control: viewport.coarse ? '36px' : '28px',
  });
});
