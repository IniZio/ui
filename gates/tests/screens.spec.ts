import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { axeFailures } from '../axe-scan.ts';
import { PATHS, SCHEMES } from '../env.ts';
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

// One page per screen: the first scheme loads the story and the next switches it, as the component gates do.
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
