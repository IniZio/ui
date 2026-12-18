import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Table } from '@iniz/ui';
import { launch, open, style } from './support/styled-page.mjs';

// TableColumn width as a share: a percent is that share of the table in the fixed layout, and px stays
// exact. Shares and a column without a width fit a pane that exact widths alone could outgrow.

test('a share renders as the col width attribute, beside an exact width', () => {
  const out = renderToStaticMarkup(h(Table, { columns: [{ width: 320 }, { width: '30%' }, {}] }));
  assert.match(out, /<colgroup><col width="320"\/><col width="30%"\/><col\/><\/colgroup>/);
  assert.doesNotMatch(out, /style=/);
});

const LONG = 'Retry settlement batches on timeout and backfill every missing invoice id';
const title = `<td><span class="os-table-title"><span class="os-table-title-text">${LONG}</span></span></td>`;
const rows = `<tr>${title}<td data-truncate>${LONG}</td><td data-truncate>${LONG}</td></tr>`;
const head =
  '<thead><tr><th scope="col">Task</th><th scope="col">Outcome</th><th scope="col">Branch</th></tr></thead>';
const table = (widths, { thead = true } = {}) =>
  `<div id="pane" style="width:600px;overflow-x:auto"><table class="os-table" aria-label="Runs"><colgroup>${widths.map((w) => (w ? `<col width="${w}">` : '<col>')).join('')}</colgroup>${thead ? head : ''}<tbody>${rows}</tbody></table></div>`;

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const measure = (page) =>
  page.evaluate(() => {
    const pane = globalThis.document.getElementById('pane');
    const cells = [...globalThis.document.querySelectorAll('tbody td')];
    return {
      scrolls: pane.scrollWidth > pane.clientWidth,
      table: globalThis.document.querySelector('table').getBoundingClientRect().width,
      cells: cells.map((c) => c.getBoundingClientRect().width),
    };
  });

for (const thead of [true, false]) {
  test(`one 320px column, one 30% column and one without a width fit a 600px pane, ${thead ? 'with' : 'without'} column heads`, async () => {
    const page = await open(browser, table([320, '30%', 0], { thead }));
    assert.equal((await style(page, 'table', ['tableLayout'])).tableLayout, 'fixed');
    const { scrolls, table: width, cells } = await measure(page);
    assert.equal(scrolls, false, 'the pane scrolls sideways');
    assert.equal(width, 600);
    assert.deepEqual(cells, [320, 180, 100]);
  });
}

test('a share is a share of the table whatever the table is, so a narrower pane narrows it', async () => {
  const page = await open(browser, table([320, '30%', 0]).replace('600px', '500px'));
  const { cells } = await measure(page);
  assert.deepEqual(cells, [320, 150, 30]);
});

test('exact widths that add up to more than the pane make the table wider than the pane', async () => {
  const page = await open(browser, table([320, 400, 0]));
  const { scrolls, table: width } = await measure(page);
  assert.equal(scrolls, true);
  assert.ok(width > 600, `${width}`);
});

test('shares alone share the table, and the column without a width takes the rest', async () => {
  const page = await open(browser, table(['25%', '50%', 0]));
  const { scrolls, cells } = await measure(page);
  assert.equal(scrolls, false);
  assert.deepEqual(cells, [150, 300, 150]);
});
