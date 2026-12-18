import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Table } from '@iniz/ui';
import { launch, open, style } from './support/styled-page.mjs';

// TableColumn width: an exact width in px. When any column has one the table lays out fixed, each col
// gets its width and a column without one shares the rest. A truncate cell cuts with an ellipsis.

test('a column width renders as the col width attribute, with no style', () => {
  const out = renderToStaticMarkup(h(Table, { columns: [{ width: 232 }, {}, { width: 48 }] }));
  assert.match(out, /<colgroup><col width="232"\/><col\/><col width="48"\/><\/colgroup>/);
  assert.doesNotMatch(out, /style=/);
});

const LONG = 'Nightly regression across every supported browser, locale and screen size';
const cols = (widths) =>
  `<colgroup>${widths.map((w) => (w ? `<col width="${w}">` : '<col>')).join('')}</colgroup>`;
const table = (widths, attrs = '') =>
  `<table class="os-table" aria-label="Runs" style="width:1000px"${attrs}>${cols(widths)}<thead><tr><th scope="col">Name</th><th scope="col">Starts</th><th scope="col">Runs on</th><th scope="col">Age</th><th scope="col">Next</th></tr></thead><tbody><tr><td>${LONG}</td><td data-truncate data-part="meta">${LONG}</td><td data-truncate>${LONG}</td><td data-align="end" data-part="meta">3d</td><td data-truncate>${LONG}</td></tr></tbody></table>`;

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const widths = (page, row) =>
  page
    .locator(`${row} > *`)
    .evaluateAll((cells) => cells.map((c) => c.getBoundingClientRect().width));

test('every sized column is exactly its width and the others share the rest', async () => {
  const page = await open(browser, table([232, 156, 0, 48, 0]), { width: 1280 });
  assert.equal((await style(page, 'table', ['tableLayout'])).tableLayout, 'fixed');
  for (const row of ['thead tr', 'tbody tr']) {
    const [name, starts, runs, age, next] = await widths(page, row);
    assert.deepEqual([name, starts, age], [232, 156, 48], row);
    assert.equal(runs, next, row);
    assert.equal(name + starts + runs + age + next, 1000, row);
  }
});

test('a truncate cell cuts with an ellipsis in its column and never collapses', async () => {
  const page = await open(browser, table([232, 156, 0, 48, 0]), { width: 1280 });
  const cut = await page.locator('tbody td[data-truncate]').evaluateAll((cells) =>
    cells.map((c) => {
      const s = globalThis.getComputedStyle(c);
      return [
        c.getBoundingClientRect().width > 0,
        s.textOverflow,
        s.overflowX,
        c.scrollWidth > c.clientWidth,
      ];
    }),
  );
  assert.deepEqual(cut, [
    [true, 'ellipsis', 'hidden', true],
    [true, 'ellipsis', 'hidden', true],
    [true, 'ellipsis', 'hidden', true],
  ]);
});

test('a truncate meta cell of a list table is cut in a sized column on a wide screen too', async () => {
  const page = await open(browser, table([232, 156, 0, 48, 0], ' data-phone="list"'), {
    width: 1280,
  });
  const [, starts] = await widths(page, 'tbody tr');
  assert.equal(starts, 156);
  const cell = page.locator('tbody td[data-part="meta"][data-truncate]');
  assert.equal(
    (await style(page, 'tbody td[data-part="meta"][data-truncate]', ['textOverflow'])).textOverflow,
    'ellipsis',
  );
  assert.ok(await cell.evaluate((c) => c.scrollWidth > c.clientWidth));
});

test('a table with no column width keeps its auto layout', async () => {
  const page = await open(browser, table([0, 0, 0, 0, 0]), { width: 1280 });
  assert.equal((await style(page, 'table', ['tableLayout'])).tableLayout, 'auto');
});
