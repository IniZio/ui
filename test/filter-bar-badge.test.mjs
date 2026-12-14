import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// The Filter button on a phone carries a badge with the number of chips. With no chip there is no
// number to show, so the badge is left out, in React and in the plain HTML fixture alike.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const fixture = await readFile(
  join(import.meta.dirname, '../src/components/FilterBar/FilterBar.html'),
  'utf8',
);
const SOURCE = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { FilterBar, FilterChip } from ${JSON.stringify(entry)};
const chip = (property) => h(FilterChip, { key: property, property, operator: 'is', value: 'x', onRemove() {} });
const bars = { none: [], one: [chip('Status')], two: [chip('Status'), chip('Branch')] };
createRoot(document.getElementById('root')).render(
  h('div', null, Object.entries(bars).map(([name, chips]) =>
    h(FilterBar, { key: name, label: name, count: 3 }, ...chips))),
);`;

let browser;
let page;
before(async () => {
  const script = await bundle(SOURCE);
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 400, height: 800 } });
  await page.setContent(withStyles('<html><body><div id="root"></div></body></html>', css));
  await page.addScriptTag({ content: script });
  await page.getByRole('toolbar', { name: 'two', exact: true }).waitFor();
});
after(() => browser?.close());

const badge = (name) =>
  page
    .getByRole('toolbar', { name, exact: true })
    .locator('.os-filter-bar-open')
    .evaluate((button) => button.querySelector('.os-filter-bar-badge')?.textContent ?? null);

test('a bar with no chips shows no badge on its Filter button', async () => {
  assert.equal(await badge('none'), null);
  assert.equal(
    await page
      .getByRole('toolbar', { name: 'none', exact: true })
      .getByRole('button', { name: 'Filter', exact: true })
      .count(),
    1,
  );
});

test('a bar with chips shows their number on its Filter button', async () => {
  assert.equal(await badge('one'), '1');
  assert.equal(await badge('two'), '2');
});

test('the plain HTML fixture has a bar at rest without a badge, and never a badge of 0', async () => {
  const bars = fixture.split('<div role="toolbar"').slice(1);
  const empty = bars.filter((bar) => !bar.includes('os-filter-chip"'));
  assert.ok(empty.length > 0, 'the fixture has a bar with no chips');
  for (const bar of empty)
    assert.ok(!bar.includes('os-filter-bar-badge'), 'no badge on an empty bar');
  assert.ok(!fixture.includes('os-filter-bar-badge">0<'), 'no badge reads 0');
});
