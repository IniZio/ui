import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { axeFailures } from '../axe-scan.ts';
import { PATHS, SCHEMES, storyUrl, viewportOf } from '../env.ts';
import { openStory, switchStory } from '../pages.ts';

type Entry = { id: string; type: string; title: string; tags?: string[] };

const index = JSON.parse(readFileSync(join(PATHS.storybook, 'index.json'), 'utf8')) as {
  entries: Record<string, Entry>;
};
const screens = Object.values(index.entries).filter(
  (e) => e.type === 'story' && e.title.startsWith('Screens/'),
);

test('Screens: the Storybook index lists the screen stories', () => {
  expect(screens.length).toBeGreaterThan(0);
});

test('Screens pane bar: the header bar draws its hairline once content scrolls under it', async ({
  page,
}, info) => {
  test.skip(viewportOf(info).name !== 'desktop', 'the pane bar is read at desktop width');
  await page.goto(storyUrl('screens-runs--table', 'default', 'light'));
  await page.waitForSelector('body.sb-show-main', { state: 'attached' });
  const bar = page.locator('.os-top-bar[data-variant="pane"]');
  const edge = () =>
    bar.evaluate(
      (el) =>
        new Promise<string>((done) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => done(getComputedStyle(el).boxShadow)),
          ),
        ),
    );
  const drawn = (shadow: string) => shadow !== 'none' && !shadow.startsWith('rgba(0, 0, 0, 0)');
  expect(drawn(await edge()), 'no line while the pane is at its top').toBe(false);
  await bar.evaluate((el) => {
    let scroller = el.parentElement;
    while (scroller && scroller.scrollHeight <= scroller.clientHeight)
      scroller = scroller.parentElement;
    if (!scroller) throw new Error('nothing around the pane bar scrolls');
    scroller.scrollTop = 80;
  });
  expect(drawn(await edge()), 'a line once rows pass under the bar').toBe(true);
});

for (const screen of screens) {
  const overlay = screen.tags?.includes('overlay') ?? false;
  test(`Screens axe: ${screen.id} default`, async ({ page }) => {
    for (const [i, scheme] of SCHEMES.entries()) {
      if (i === 0) await openStory(page, screen.id, 'default', scheme);
      else await switchStory(page, 'default', scheme);
      expect
        .soft(
          await axeFailures(page, 'react', overlay, overlay),
          `Screens axe | ${screen.id} | default/${scheme}`,
        )
        .toEqual([]);
    }
  });
}
