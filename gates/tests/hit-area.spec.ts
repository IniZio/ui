import { test, type Page } from '@playwright/test';
import type { CheckAt } from '../checks.ts';
import { pageRoot, smallTargets } from '../hit-area.ts';
import { find, openOverlay } from '../overlay.ts';
import { openFixture, openStory } from '../pages.ts';
import { checkedList, type Mismatch } from '../record.ts';
import { discover, gated, type Gated } from '../registry.ts';

// G9 runs where the pointer is coarse. Every target a component renders, at rest and inside its
// open overlay, must take a 44 by 44 tap, unless its gates name it as an exception with a reason.

const at = (component: string, rendering: 'react' | 'html'): CheckAt => ({
  gate: 'G9 hit-area',
  component,
  rendering,
  theme: 'default',
  scheme: 'light',
});

/** The targets on the page as it loads; then, for an overlay, the targets inside it once open. */
async function targets(page: Page, c: Gated, rendering: 'react' | 'html'): Promise<Mismatch[]> {
  const exceptions = c.gates.hitAreaExceptions ?? [];
  const found = await smallTargets(pageRoot(page, rendering), exceptions);
  const { open } = c.gates;
  if (!open) return found;
  await openOverlay(page, open);
  const inside = await smallTargets(find(page, open.shows), exceptions);
  return [...found, ...inside.map((m) => ({ ...m, label: `open: ${m.label}` }))];
}

for (const c of gated(await discover())) {
  test(`G9 hit-area: ${c.name}`, async ({ page }, info) => {
    await checkedList(info, at(c.name, 'react'), async () => {
      await openStory(page, c.storyId, 'default', 'light');
      return targets(page, c, 'react');
    });
    if (c.kind === 'dual') {
      await checkedList(info, at(c.name, 'html'), async () => {
        await openFixture(page, c.name, 'default', 'light');
        return targets(page, c, 'html');
      });
    }
  });
}
