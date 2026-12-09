import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { axeFailures } from '../axe-scan.ts';
import { PATHS, SCHEMES } from '../env.ts';
import { openStory } from '../pages.ts';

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

for (const screen of screens) {
  const overlay = screen.tags?.includes('overlay') ?? false;
  for (const scheme of SCHEMES) {
    test(`Screens axe: ${screen.id} default/${scheme}`, async ({ page }) => {
      await openStory(page, screen.id, 'default', scheme);
      expect(await axeFailures(page, 'react', overlay, overlay)).toEqual([]);
    });
  }
}
