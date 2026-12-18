import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Table } from '@iniz/ui';
import { launch, open, style, token } from './support/styled-page.mjs';

// stickyHead: the column heads stay under the title bar while the rows scroll, on the pane surface,
// with their hairline, and below menus.

const rows = Array.from({ length: 60 }, (_, i) => `<tr><td>Run ${i}</td><td>Passed</td></tr>`).join(
  '',
);
const table = (attrs) =>
  `<table class="os-table" aria-label="Runs"${attrs}><thead><tr><th scope="col">Run</th><th scope="col">State</th></tr></thead><tbody>${rows}</tbody></table>`;

test('stickyHead renders data-sticky-head on the table, and only when set', () => {
  assert.match(
    renderToStaticMarkup(h(Table, { stickyHead: true })),
    /^<table class="os-table" data-sticky-head="">/,
  );
  assert.doesNotMatch(renderToStaticMarkup(h(Table, null)), /sticky/);
});

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

for (const [name, opts] of [
  ['desktop', { width: 1280 }],
  ['phone', { width: 390, touch: true }],
]) {
  test(`${name}: the heads stay under the 48px title bar while the rows scroll`, async () => {
    const page = await open(browser, table(' data-sticky-head'), opts);
    await page.evaluate(() => globalThis.scrollTo(0, 600));
    const tops = await page
      .locator('th')
      .evaluateAll((ths) => ths.map((th) => th.getBoundingClientRect().top));
    assert.deepEqual(tops, [48, 48]);
  });

  test(`${name}: without it the heads scroll away`, async () => {
    const page = await open(browser, table(''), opts);
    await page.evaluate(() => globalThis.scrollTo(0, 600));
    const top = await page
      .locator('th')
      .first()
      .evaluate((th) => th.getBoundingClientRect().top);
    assert.ok(top < 0, String(top));
  });
}

test('the sticky heads sit on the pane surface, keep their hairline and stay below menus', async () => {
  const page = await open(browser, table(' data-sticky-head'));
  const [sticky, plain] = [
    await style(page, 'th', ['backgroundColor', 'boxShadow', 'zIndex', 'position']),
    await style(await open(browser, table('')), 'th', ['boxShadow']),
  ];
  assert.equal(sticky.position, 'sticky');
  assert.equal(sticky.backgroundColor, await token(page, 'raised'));
  assert.equal(sticky.boxShadow, plain.boxShadow);
  assert.notEqual(sticky.boxShadow, 'none');
  const pop = await page.evaluate(() =>
    Number(
      globalThis
        .getComputedStyle(globalThis.document.documentElement)
        .getPropertyValue('--os-z-pop'),
    ),
  );
  assert.ok(Number(sticky.zIndex) > 0 && Number(sticky.zIndex) < pop, `${sticky.zIndex} vs ${pop}`);
});
