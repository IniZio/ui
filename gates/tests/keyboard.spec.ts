import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { CheckAt } from '../checks.ts';
import { runKeyboard } from '../overlay.ts';
import { openFixture, openStory, openTokens } from '../pages.ts';
import { record } from '../record.ts';
import { discover, gated } from '../registry.ts';

const at = (component: string, rendering: CheckAt['rendering']): CheckAt => ({
  gate: 'G7 keyboard',
  component,
  rendering,
  theme: 'default',
  scheme: 'light',
});

for (const component of gated(await discover())) {
  const steps = component.gates.keyboard;
  if (!steps) continue;
  test(`G7 keyboard react: ${component.name}`, async ({ page }, info) => {
    record(info, at(component.name, 'react'));
    await openStory(page, component.storyId, 'default', 'light');
    await runKeyboard(page, steps, `G7 keyboard | ${component.name} | react | default/light`);
  });
  if (component.kind !== 'dual') continue;
  test(`G7 keyboard html: ${component.name}`, async ({ page }, info) => {
    record(info, at(component.name, 'html'));
    await openFixture(page, component.name, 'default', 'light');
    await runKeyboard(page, steps, `G7 keyboard | ${component.name} | html | default/light`);
  });
  test(`G7 keyboard html inserted after load: ${component.name}`, async ({ page }, info) => {
    record(info, at(component.name, 'html inserted'));
    await openTokens(page, 'default', 'light');
    const markup = readFileSync(component.fixture, 'utf8');
    await page.evaluate((html) => {
      document.body.innerHTML = html;
    }, markup);
    await runKeyboard(
      page,
      steps,
      `G7 keyboard | ${component.name} | html inserted | default/light`,
    );
  });
}
