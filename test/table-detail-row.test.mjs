import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TableRow } from '@iniz/ui';
import { launch, open, style, token } from './support/styled-page.mjs';

// A detail row is the row after the one it belongs to: one cell as tall as its text. In a lined table
// it takes over the hairline of the row before it while it is shown, and hidden takes it out.

test('detail renders data-detail, and a detail row is never interactive', () => {
  const markup = renderToStaticMarkup(
    h('table', null, h('tbody', null, h(TableRow, { detail: true, interactive: true }))),
  );
  assert.match(markup, /<tr data-detail="">/);
  assert.doesNotMatch(markup, /data-interactive/);
  assert.doesNotMatch(
    renderToStaticMarkup(h('table', null, h('tbody', null, h(TableRow)))),
    /data-detail/,
  );
});

const row = (n) =>
  `<tr id="r${n}" data-interactive><td data-part="title"><span class="os-table-title"><span class="os-table-title-text">Build ${n}</span></span></td><td data-part="meta">main</td></tr>`;
const detail = (n, text, attrs = '') =>
  `<tr id="d${n}" data-detail ${attrs}><td colspan="2" id="c${n}">${text}</td></tr>`;
const LONG =
  'step 4/6 migrate: connection to db-eu-02.internal:5432 refused, retrying in 30s. '.repeat(10);
const body = (attrs) =>
  `<table class="os-table" aria-label="Builds" ${attrs}><tbody>${row(1)}${detail(1, 'One line')}${row(2)}${detail(2, 'First line<br>Second line')}${row(3)}${detail(3, LONG)}${row(4)}${detail(4, 'Hidden', 'hidden')}${row(5)}</tbody></table>`;

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const heightOf = (page, id) =>
  page.locator(`#${id}`).evaluate((el) => el.getBoundingClientRect().height);

const WIDTHS = [
  ['1024px', { width: 1024 }, 'cells'],
  ['390px list', { width: 390, touch: true }, 'rows'],
];

for (const [name, view, where] of WIDTHS) {
  const attrs = 'data-rows="lined"' + (where === 'rows' ? ' data-phone="list"' : '');
  const shadow = (page, selector) => style(page, selector, ['boxShadow']).then((s) => s.boxShadow);
  const ownLine = (id) => (where === 'rows' ? `#${id}` : `#${id} > td`);

  test(`${name}: the detail row grows with its text and wraps`, async () => {
    const page = await open(browser, body(attrs), view);
    const [one, two, long] = await Promise.all([
      heightOf(page, 'd1'),
      heightOf(page, 'd2'),
      heightOf(page, 'd3'),
    ]);
    const line = await page
      .locator('#c1')
      .evaluate((el) => Number.parseFloat(globalThis.getComputedStyle(el).lineHeight));
    assert.ok(Math.abs(two - one - line) <= 1, `${one} then ${two}, a line is ${line}`);
    assert.ok(long > two, `${long} for the long text`);
    const overflow = await page.locator('#c3').evaluate((el) => el.scrollWidth - el.clientWidth);
    assert.equal(overflow, 0);
  });

  test(`${name}: the detail row carries the line while shown, and the row before it gets it back when hidden`, async () => {
    const page = await open(browser, body(attrs), view);
    const line = await token(page, 'line-row');
    const isLine = (value) =>
      value.includes(line) && value.includes('inset') && value.includes('-1px');
    assert.ok(!isLine(await shadow(page, ownLine('r1'))), 'row before, open');
    assert.ok(isLine(await shadow(page, ownLine('d1'))), 'detail row, open');
    assert.ok(isLine(await shadow(page, ownLine('r4'))), 'row before a hidden detail row');
    assert.ok(isLine(await shadow(page, ownLine('r5'))), 'a row with no detail row');
    await page.locator('#d1').evaluate((el) => (el.hidden = true));
    assert.ok(isLine(await shadow(page, ownLine('r1'))), 'row before, hidden');
    await page.locator('#d4').evaluate((el) => (el.hidden = false));
    assert.ok(!isLine(await shadow(page, ownLine('r4'))), 'row before, shown again');
  });

  test(`${name}: a hidden detail row takes no space`, async () => {
    const page = await open(browser, body(attrs), view);
    assert.equal(await heightOf(page, 'd4'), 0);
  });
}

test('1024px: a detail row has no hover fill, and an interactive row before it has one', async () => {
  const page = await open(browser, body('data-rows="lined"'), { width: 1024 });
  await page.locator('#d1 td').hover();
  assert.equal((await style(page, '#d1', ['backgroundColor'])).backgroundColor, 'rgba(0, 0, 0, 0)');
  await page.locator('#r2').hover();
  assert.equal(
    (await style(page, '#r2', ['backgroundColor'])).backgroundColor,
    await token(page, 'hover'),
  );
});

test('1024px: the detail cell keeps the block padding of a space token, at either density', async () => {
  for (const density of ['', 'data-density="compact"']) {
    const page = await open(browser, body(density), { width: 1024 });
    const pad = await style(page, '#c1', ['paddingTop', 'paddingBottom']);
    assert.deepEqual(pad, { paddingTop: '8px', paddingBottom: '8px' });
  }
});

test('390px: a detail row of a phone list needs no part, and keeps its block padding at either density', async () => {
  for (const density of ['', ' data-density="compact"']) {
    const page = await open(browser, body('data-phone="list"' + density), {
      width: 390,
      touch: true,
    });
    assert.ok((await heightOf(page, 'd1')) > 0);
    const cell = await style(page, '#c1', ['display', 'paddingTop', 'paddingBottom']);
    assert.deepEqual(cell, { display: 'block', paddingTop: '8px', paddingBottom: '8px' });
  }
});
