import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Table } from '@iniz/ui';
import { launch, open, style, token } from './support/styled-page.mjs';

// rows="lined": a hairline under every row including the last, square row ends with no clip, and a
// hover fill that runs edge to edge. In a phone list the same line sits under each row.

test('rows="lined" renders data-rows on the table, and rounded renders nothing', () => {
  assert.match(
    renderToStaticMarkup(h(Table, { rows: 'lined' })),
    /^<table class="os-table" data-rows="lined">/,
  );
  assert.doesNotMatch(renderToStaticMarkup(h(Table, { rows: 'rounded' })), /data-rows/);
  assert.doesNotMatch(renderToStaticMarkup(h(Table, null)), /data-rows/);
});

const row = (n) =>
  `<tr data-interactive id="r${n}"><td data-part="title"><span class="os-table-title"><span class="os-table-title-text">Run ${n}</span></span></td><td data-part="meta">Passed</td></tr>`;
const table = (attrs) =>
  `<table class="os-table" aria-label="Runs"${attrs}><thead><tr><th scope="col">Run</th><th scope="col">State</th></tr></thead><tbody>${row(1)}${row(2)}${row(3)}</tbody></table>`;

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const under = (page, selector) => style(page, selector, ['boxShadow']).then((s) => s.boxShadow);
const hairline = async (page) => {
  const line = await token(page, 'line-row');
  return (shadow) => shadow.includes(line) && shadow.includes('-1px') && shadow.includes('inset');
};

test('desktop: a lined table draws a hairline under every row, the last included', async () => {
  const page = await open(browser, table(' data-rows="lined"'), { width: 1280 });
  const isLine = await hairline(page);
  for (const n of [1, 2, 3]) assert.ok(isLine(await under(page, `#r${n} td`)), `row ${n}`);
  assert.ok(!isLine(await under(page, 'thead th')));
});

test('desktop: a rounded table has no line under its rows', async () => {
  const page = await open(browser, table(''), { width: 1280 });
  assert.equal(await under(page, '#r3 td'), 'none');
});

test('desktop: lined rows have square ends, no clip, and the hover fill runs edge to edge', async () => {
  const page = await open(browser, table(' data-rows="lined"'), { width: 1280 });
  const own = await style(page, '#r2', [
    'borderTopLeftRadius',
    'borderBottomRightRadius',
    'clipPath',
  ]);
  assert.deepEqual(own, {
    borderTopLeftRadius: '0px',
    borderBottomRightRadius: '0px',
    clipPath: 'none',
  });
  await page.locator('#r2').hover();
  assert.equal(
    (await style(page, '#r2', ['backgroundColor'])).backgroundColor,
    await token(page, 'hover'),
  );
  const [row2, table2] = await Promise.all([
    page.locator('#r2').boundingBox(),
    page.locator('table').boundingBox(),
  ]);
  assert.deepEqual([row2.x, row2.width], [table2.x, table2.width]);
});

test('desktop: a rounded table keeps its rounded, clipped rows', async () => {
  const page = await open(browser, table(''), { width: 1280 });
  const own = await style(page, '#r2', ['borderTopLeftRadius', 'clipPath']);
  assert.notEqual(own.borderTopLeftRadius, '0px');
  assert.notEqual(own.clipPath, 'none');
});

const LIST = (attrs) => table(' data-phone="list"' + attrs);

test('phone: a lined list gives each row the same line under it, on the row and not its cells', async () => {
  const page = await open(browser, LIST(' data-rows="lined"'), { width: 390, touch: true });
  const isLine = await hairline(page);
  for (const n of [1, 2, 3]) {
    assert.ok(isLine(await under(page, `#r${n}`)), `row ${n}`);
    assert.equal(await under(page, `#r${n} td`), 'none', `cell ${n}`);
  }
});

test('phone: a rounded list keeps its line between rows only', async () => {
  const page = await open(browser, LIST(''), { width: 390, touch: true });
  assert.equal(await under(page, '#r1'), 'none');
  assert.notEqual(await under(page, '#r2'), 'none');
});
