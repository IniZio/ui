import { test, type Page } from '@playwright/test';
import type { CheckAt } from '../checks.ts';
import { MIN_HIT, pageRoot, smallTargets } from '../hit-area.ts';
import { find, openOverlay } from '../overlay.ts';
import { openFixture, openStory } from '../pages.ts';
import { checkedList, type Mismatch, type Note } from '../record.ts';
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
async function targets(
  page: Page,
  c: Gated,
  rendering: 'react' | 'html',
  note: Note,
): Promise<Mismatch[]> {
  const exceptions = c.gates.hitAreaExceptions ?? [];
  const origin = rendering === 'react' ? '#storybook-root > *' : 'body > *';
  const rest = await smallTargets(pageRoot(page, rendering), exceptions, origin);
  const { open } = c.gates;
  if (!open) {
    await note.data({ kind: 'hit-area', min: MIN_HIT, targets: rest.targets });
    return rest.found;
  }
  await openOverlay(page, open);
  const inside = await smallTargets(find(page, open.shows), exceptions, null);
  const opened = inside.targets.map((t) => ({ ...t, label: `open: ${t.label}` }));
  await note.data({ kind: 'hit-area', min: MIN_HIT, targets: [...rest.targets, ...opened] });
  return [...rest.found, ...inside.found.map((m) => ({ ...m, label: `open: ${m.label}` }))];
}

for (const c of gated(await discover())) {
  test(`G9 hit-area: ${c.name}`, async ({ page }, info) => {
    await checkedList(info, at(c.name, 'react'), async (_tag, note) => {
      await openStory(page, c.storyId, 'default', 'light');
      return targets(page, c, 'react', note);
    });
    if (c.kind === 'dual') {
      await checkedList(info, at(c.name, 'html'), async (_tag, note) => {
        await openFixture(page, c.name, 'default', 'light');
        return targets(page, c, 'html', note);
      });
    }
  });
}
