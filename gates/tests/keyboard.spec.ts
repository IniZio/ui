import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { runKeyboard } from '../overlay.ts';
import { openFixture, openStory, openTokens } from '../pages.ts';
import { discover, gated } from '../registry.ts';

for (const component of gated(await discover())) {
  const steps = component.gates.keyboard;
  if (!steps) continue;
  test(`G7 keyboard react: ${component.name}`, async ({ page }) => {
    await openStory(page, component.storyId, 'default', 'light');
    await runKeyboard(page, steps, 'react');
  });
  if (component.kind !== 'dual') continue;
  test(`G7 keyboard html: ${component.name}`, async ({ page }) => {
    await openFixture(page, component.name, 'default', 'light');
    await runKeyboard(page, steps, 'html');
  });
  test(`G7 keyboard html inserted after load: ${component.name}`, async ({ page }) => {
    await openTokens(page, 'default', 'light');
    const markup = readFileSync(component.fixture, 'utf8');
    await page.evaluate((html) => {
      document.body.innerHTML = html;
    }, markup);
    await runKeyboard(page, steps, 'html inserted');
  });
}
