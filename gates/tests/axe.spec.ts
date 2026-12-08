import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { AXE_DIALOG_EXCLUDED, AXE_DISABLED, AXE_REVIEWED_INCOMPLETE } from '../axe-rules.ts';
import { MATRIX } from '../env.ts';
import { openOverlay } from '../overlay.ts';
import { fixtureRoot, openFixture, openStory } from '../pages.ts';
import { forceStates } from '../pseudo.ts';
import { discover, duals } from '../registry.ts';

type Scope = { include?: string; exclude?: readonly string[] };

async function scan(page: Page, scope: Scope) {
  let builder = new AxeBuilder({ page }).disableRules(AXE_DISABLED.map((d) => d.rule));
  if (scope.include) builder = builder.include(scope.include);
  for (const selector of scope.exclude ?? []) builder = builder.exclude(selector);
  return builder.analyze();
}

type Results = Awaited<ReturnType<typeof scan>>;

const nodesOf = (results: Results['violations']) =>
  results.flatMap((v) =>
    v.nodes.map(
      (n) =>
        `${v.id} (${v.impact}): ${n.target.join(' ')} ${n.html.slice(0, 200)} ${n.any[0]?.message ?? ''}`,
    ),
  );

const reviewed = (line: string) =>
  AXE_REVIEWED_INCOMPLETE.some((r) => line.startsWith(r.rule) && line.includes(r.marker));

/** Violations, plus the focus-behind-aria-hidden check axe leaves incomplete for a modal. */
const failuresOf = ({ violations, incomplete }: Results, open: boolean, trapProven: boolean) => [
  ...nodesOf(violations),
  ...(open
    ? nodesOf(incomplete.filter((r) => r.id === 'aria-hidden-focus'))
        .filter((n) => !(trapProven && reviewed(n)))
        .map((n) => `incomplete ${n}`)
    : []),
];

// An open overlay is portalled outside #storybook-root, so the story is scanned as a whole page.
const OPEN_SCOPE: Scope = { exclude: AXE_DIALOG_EXCLUDED.map((e) => e.selector) };

for (const component of duals(await discover())) {
  const { open, interactive, keyboard } = component.gates;
  const trapProven = (keyboard ?? []).some((step) => /wraps/i.test(step.name));
  for (const { theme, scheme } of MATRIX) {
    const label = `${component.name}${open ? ' open' : ''} ${theme}/${scheme}`;
    test(`G2 axe react: ${label}`, async ({ page }) => {
      await openStory(page, component.storyId, theme, scheme);
      if (open) await openOverlay(page, open);
      const results = await scan(page, open ? OPEN_SCOPE : { include: '#storybook-root' });
      expect(failuresOf(results, open !== undefined, trapProven)).toEqual([]);
    });
    test(`G2 axe html: ${label}`, async ({ page, context }) => {
      await openFixture(page, component.name, theme, scheme);
      if (interactive !== false) await forceStates(context, page);
      await fixtureRoot(page).waitFor();
      if (open) await openOverlay(page, open);
      const results = await scan(page, { include: 'body' });
      expect(failuresOf(results, open !== undefined, trapProven)).toEqual([]);
    });
  }
}
