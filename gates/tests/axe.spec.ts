import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { AXE_DIALOG_EXCLUDED, AXE_DISABLED } from '../axe-rules.ts';
import { MATRIX, SCHEMES } from '../env.ts';
import { fixtureRoot, openFixture, openStory } from '../pages.ts';
import { forceStates } from '../pseudo.ts';
import { discover, duals, storyIdOf } from '../registry.ts';

type Scope = { include?: string; exclude?: readonly string[] };

async function scan(page: Page, scope: Scope) {
  let builder = new AxeBuilder({ page }).disableRules(AXE_DISABLED.map((d) => d.rule));
  if (scope.include) builder = builder.include(scope.include);
  for (const selector of scope.exclude ?? []) builder = builder.exclude(selector);
  return builder.analyze();
}

const nodesOf = (results: Awaited<ReturnType<typeof scan>>['violations']) =>
  results.flatMap((v) =>
    v.nodes.map(
      (n) =>
        `${v.id} (${v.impact}): ${n.target.join(' ')} ${n.html.slice(0, 200)} ${n.any[0]?.message ?? ''}`,
    ),
  );

for (const component of duals(await discover())) {
  for (const { theme, scheme } of MATRIX) {
    const label = `${component.name} ${theme}/${scheme}`;
    test(`G2 axe react: ${label}`, async ({ page }) => {
      await openStory(page, component.storyId, theme, scheme);
      const { violations } = await scan(page, { include: '#storybook-root' });
      expect(nodesOf(violations)).toEqual([]);
    });
    test(`G2 axe html: ${label}`, async ({ page, context }) => {
      await openFixture(page, component.name, theme, scheme);
      if (component.gates.interactive !== false) await forceStates(context, page);
      await fixtureRoot(page).waitFor();
      const { violations } = await scan(page, { include: 'body' });
      expect(nodesOf(violations)).toEqual([]);
    });
  }
}

for (const scheme of SCHEMES) {
  test(`G2 axe Dialog open: default/${scheme}`, async ({ page }) => {
    await openStory(page, storyIdOf('Dialog', 'Default'), 'default', scheme);
    await page.getByRole('dialog').waitFor();
    const exclude = AXE_DIALOG_EXCLUDED.map((e) => e.selector);
    const { violations, incomplete } = await scan(page, { exclude });
    const unresolved = incomplete.filter((r) => r.id === 'aria-hidden-focus');
    expect(nodesOf([...violations, ...unresolved])).toEqual([]);
  });
}
