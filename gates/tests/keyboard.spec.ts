import { test, type TestInfo } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { CheckAt } from '../checks.ts';
import { viewportOf } from '../env.ts';
import { runKeyboard } from '../overlay.ts';
import { openFixture, openStory, openTokens } from '../pages.ts';
import { attachData } from '../gate-data.ts';
import { keyAt, record } from '../record.ts';
import { discover, gated, type Gated } from '../registry.ts';

const at = (component: string, rendering: CheckAt['rendering']): CheckAt => ({
  gate: 'G7 keyboard',
  component,
  rendering,
  theme: 'default',
  scheme: 'light',
});

/** Records the table the check ran: each row's name, its actions and what it expects. */
async function describeTable(info: TestInfo, check: CheckAt, steps: Gated['gates']['keyboard']) {
  const table = viewportOf(info).name === 'phone' ? 'phoneKeyboard' : 'keyboard';
  await attachData(info, keyAt(info, check), {
    kind: 'keyboard',
    table,
    rows: (steps ?? []).map(({ name, do: actions, expect }) => ({ name, do: actions, expect })),
  });
}

/** Desktop runs the keyboard table; phone runs the phone table, where overlays are bottom sheets. */
const tableAt = (component: Gated, info: TestInfo) => {
  const { name } = viewportOf(info);
  const steps = name === 'phone' ? component.gates.phoneKeyboard : component.gates.keyboard;
  test.skip(!steps, `${component.name} has no keyboard table for ${name}`);
  return steps ?? [];
};

for (const component of gated(await discover())) {
  if (!component.gates.keyboard && !component.gates.phoneKeyboard) continue;
  test(`G7 keyboard react: ${component.name}`, async ({ page }, info) => {
    const steps = tableAt(component, info);
    record(info, at(component.name, 'react'));
    await describeTable(info, at(component.name, 'react'), steps);
    await openStory(page, component.storyId, 'default', 'light');
    await runKeyboard(page, steps, `G7 keyboard | ${component.name} | react | default/light`);
  });
  if (component.kind !== 'dual') continue;
  test(`G7 keyboard html: ${component.name}`, async ({ page }, info) => {
    const steps = tableAt(component, info);
    record(info, at(component.name, 'html'));
    await describeTable(info, at(component.name, 'html'), steps);
    await openFixture(page, component.name, 'default', 'light');
    await runKeyboard(page, steps, `G7 keyboard | ${component.name} | html | default/light`);
  });
  test(`G7 keyboard html inserted after load: ${component.name}`, async ({ page }, info) => {
    const steps = tableAt(component, info);
    record(info, at(component.name, 'html inserted'));
    await describeTable(info, at(component.name, 'html inserted'), steps);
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
