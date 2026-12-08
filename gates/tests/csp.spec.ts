import { expect, test } from '@playwright/test';
import { MATRIX } from '../env.ts';
import { openFixture, openStory } from '../pages.ts';
import { discover, duals } from '../registry.ts';
import { readFileSync } from 'node:fs';

const FORBIDDEN = [
  { what: 'a style attribute', pattern: /<[a-z][^>]*\sstyle\s*=/i },
  { what: 'a style element', pattern: /<style[\s>]/i },
  { what: 'a script element', pattern: /<script[\s>]/i },
];

for (const component of duals(await discover())) {
  test(`G3 csp: ${component.name} fixture has no style or script`, () => {
    const source = readFileSync(component.fixture, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    const found = FORBIDDEN.flatMap((f) => (f.pattern.test(source) ? [f.what] : []));
    expect(found, `${component.name}.html contains`).toEqual([]);
  });

  test(`G3 csp: ${component.name} AllVariants story has no inline style`, async ({ page }) => {
    await openStory(page, component.storyId, 'default', 'light');
    const styled = await page
      .locator('#storybook-root [style]')
      .evaluateAll((els) => els.map((el) => el.outerHTML.slice(0, 120)));
    expect(styled).toEqual([]);
  });

  for (const { theme, scheme } of MATRIX) {
    test(`G3 csp: ${component.name} ${theme}/${scheme} loads clean`, async ({ page }) => {
      const problems: string[] = [];
      await page.addInitScript(() => {
        document.addEventListener(
          'securitypolicyviolation',
          (e) => console.error(`CSP ${e.violatedDirective} blocked ${e.blockedURI || e.sample}`),
          true,
        );
      });
      page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`));
      page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
      page.on('requestfailed', (r) => problems.push(`request failed: ${r.url()}`));
      page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()}: ${r.url()}`));
      await openFixture(page, component.name, theme, scheme);
      expect(problems).toEqual([]);
    });
  }
}
