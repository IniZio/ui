import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Table } from '@iniz/ui';
import { launch, open } from './support/styled-page.mjs';

// TableColumn hide: tablet gives way from 640 to 1023px wide, below-900 from 640 to 899 and
// below-1200 from 640 to 1199. The column, its head and every cell take no width then, in a fixed
// layout too. Under 640px the product or the phone list decides, as before.

test('a column hide renders as data-hide on its col', () => {
  const out = renderToStaticMarkup(
    h(Table, { columns: [{ hide: 'tablet' }, { hide: 'below-900' }, { hide: 'below-1200' }, {}] }),
  );
  assert.match(
    out,
    /<colgroup><col data-hide="tablet"\/><col data-hide="below-900"\/><col data-hide="below-1200"\/><col\/><\/colgroup>/,
  );
});

const cols = (list) =>
  `<colgroup>${list.map(([hide, width]) => `<col${hide ? ` data-hide="${hide}"` : ''}${width ? ` width="${width}"` : ''}>`).join('')}</colgroup>`;
const table = (list) =>
  `<table class="os-table" aria-label="Runs">${cols(list)}<thead><tr><th scope="col">Name</th><th scope="col">A</th><th scope="col">B</th><th scope="col">C</th></tr></thead><tbody><tr class="os-group-header-row"><th class="os-group-header-cell" scope="rowgroup" colspan="4"><div class="os-group-header"><span class="os-group-header-label"><span class="os-group-header-name">Group</span></span></div></th></tr><tr><td>Row</td><td>One</td><td>Two</td><td>Three</td></tr></tbody></table>`;

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

/** The width of each column's head and of its cell in the row. */
const widths = async (page) => ({
  head: await page
    .locator('thead th')
    .evaluateAll((c) => c.map((e) => e.getBoundingClientRect().width)),
  cell: await page
    .locator('tbody tr:last-child td')
    .evaluateAll((c) => c.map((e) => e.getBoundingClientRect().width)),
  shown: await page
    .locator('tbody tr:last-child td')
    .evaluateAll((c) => c.map((e) => globalThis.getComputedStyle(e).visibility)),
});

const LIST = [[], ['tablet'], ['below-900'], ['below-1200']];
// width: [name, A tablet, B below-900, C below-1200] hidden or shown
const CASES = [
  [600, [false, false, false, false]],
  [700, [false, true, true, true]],
  [899, [false, true, true, true]],
  [900, [false, true, false, true]],
  [1023, [false, true, false, true]],
  [1024, [false, false, false, true]],
  [1199, [false, false, false, true]],
  [1200, [false, false, false, false]],
];

const names = (hidden) =>
  hidden.flatMap((gone, i) => (gone ? [['Name', 'A', 'B', 'C'][i]] : [])).join(', ') || 'none';

for (const [width, hidden] of CASES) {
  test(`at ${width}px wide the hidden columns are ${names(hidden)}`, async () => {
    const page = await open(browser, table(LIST), { width });
    const { head, cell, shown } = await widths(page);
    hidden.forEach((gone, i) => {
      if (gone) {
        assert.equal(head[i], 0, `head ${i}`);
        assert.equal(cell[i], 0, `cell ${i}`);
        assert.equal(shown[i], 'hidden', `cell ${i} shows`);
      } else {
        assert.ok(head[i] > 0, `head ${i} is ${head[i]}`);
        assert.ok(cell[i] > 0, `cell ${i} is ${cell[i]}`);
        assert.equal(shown[i], 'visible', `cell ${i} hides`);
      }
    });
  });
}

test('a hidden column keeps its place, so a cell that spans the row still shows', async () => {
  const page = await open(browser, table(LIST), { width: 700 });
  const group = await page
    .locator('.os-group-header-cell')
    .evaluate((c) => c.getBoundingClientRect().width);
  const pane = await page.locator('table').evaluate((t) => t.getBoundingClientRect().width);
  assert.equal(group, pane);
});

test('a hidden column leaves no width behind in a fixed layout', async () => {
  const sized = [[], ['below-900', 300], ['below-1200', 150], [null, 200]];
  const page = await open(browser, table(sized), { width: 800 });
  const { head } = await widths(page);
  const pane = await page.locator('table').evaluate((t) => t.getBoundingClientRect().width);
  assert.deepEqual(head.slice(1, 3), [0, 0]);
  assert.equal(head[3], 200);
  assert.equal(head[0] + head[3], pane);
  const shared = await open(
    browser,
    table([[], ['below-900', '30%'], ['below-1200', 150], [null, 200]]),
    { width: 800 },
  );
  assert.deepEqual((await widths(shared)).head.slice(1, 3), [0, 0]);
  const wide = await open(browser, table(sized), { width: 1280 });
  assert.deepEqual((await widths(wide)).head.slice(1, 4), [300, 150, 200]);
});
