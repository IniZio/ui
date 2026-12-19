import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TableCell } from '@iniz/ui';
import { launch, open } from './support/styled-page.mjs';

// A th with scope row in a tbody is drawn as a body cell of its row. Column heads and group heads
// keep their look.

test('header with scope row renders a th with that scope', () => {
  const cell = (props) =>
    renderToStaticMarkup(
      h('table', null, h('tbody', null, h('tr', null, h(TableCell, props, 'Key')))),
    );
  assert.match(cell({ header: true, scope: 'row' }), /<th scope="row">Key<\/th>/);
  assert.match(cell({ header: true }), /<th scope="col">Key<\/th>/);
});

const body = (attrs) =>
  `<table class="os-table" aria-label="Settings" ${attrs}><thead><tr><th scope="col" id="head">Key</th><th scope="col">Value</th></tr></thead><tbody><tr id="row"><th scope="row" id="rowhead">API_BASE_URL</th><td id="cell">https://api.example.internal</td></tr><tr><th scope="row">CACHE_TTL_SECONDS</th><td>300</td></tr></tbody></table>`;

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const PROPS = [
  'height',
  'color',
  'fontWeight',
  'fontSize',
  'lineHeight',
  'boxShadow',
  'whiteSpace',
];
const read = (page, selector) =>
  page.locator(selector).evaluate((el, props) => {
    const cs = globalThis.getComputedStyle(el);
    return Object.fromEntries(props.map((p) => [p, cs[p]]));
  }, PROPS);

for (const [name, attrs] of [
  ['a lined compact table', 'data-rows="lined" data-density="compact"'],
  ['a default table', ''],
]) {
  test(`${name}: a row header is drawn as a td of its row`, async () => {
    const page = await open(browser, body(attrs));
    assert.deepEqual(await read(page, '#rowhead'), await read(page, '#cell'));
  });

  test(`${name}: a column head is still a head`, async () => {
    const page = await open(browser, body(attrs));
    const [head, cell] = await Promise.all([read(page, '#head'), read(page, '#cell')]);
    assert.equal(head.height, '28px');
    assert.notEqual(head.color, cell.color);
    assert.notEqual(head.fontWeight, cell.fontWeight);
  });
}

test('a lined table draws a hairline on the row header, as on the cells of its row', async () => {
  const page = await open(browser, body('data-rows="lined"'));
  const [rowhead, cell] = await Promise.all([read(page, '#rowhead'), read(page, '#cell')]);
  assert.notEqual(rowhead.boxShadow, 'none');
  assert.equal(rowhead.boxShadow, cell.boxShadow);
});

test('a disabled row dims its row header as it does its cells', async () => {
  const page = await open(
    browser,
    body('').replace('<tr id="row">', '<tr id="row" data-disabled>'),
  );
  assert.deepEqual(await read(page, '#rowhead'), await read(page, '#cell'));
});

// In a phone list a row header with a part is laid out as a td with that part, and one without a
// part is hidden as such a td is. From 640px it stays a cell of its row.

const PARTS = ['lead', 'title', 'meta', 'trailing', 'line'];
const CELLS = [
  ['lead', '●'],
  ['title', 'Primary database'],
  ['meta', 'eu-west'],
  ['meta', 'Updated 3 days ago'],
  ['trailing', '12 ms'],
  ['line', 'Replicates every five minutes to the standby in the second region'],
];
const listRow = (headPart) =>
  CELLS.map(([part, text], i) => {
    const head = part === headPart && (part !== 'meta' || i === 2);
    const tag = head ? 'th scope="row"' : 'td';
    return `<${tag} data-part="${part}" id="c${i}">${text}</${tag.split(' ')[0]}>`;
  }).join('');
const listTable = (headPart, extra = '') =>
  `<table class="os-table" data-phone="list" aria-label="Services"><tbody><tr id="row">${listRow(headPart)}${extra}</tr><tr><td data-part="title">Cache</td><td data-part="meta">eu-west</td></tr></tbody></table>`;

const LAYOUT = [
  'display',
  'gridRowStart',
  'gridRowEnd',
  'gridColumnStart',
  'gridColumnEnd',
  'fontSize',
  'lineHeight',
  'color',
  'fontWeight',
  'whiteSpace',
  'paddingLeft',
  'paddingRight',
  'boxShadow',
];
const layout = (page) =>
  page.evaluate((props) => {
    const row = globalThis.document.querySelector('#row');
    const origin = row.getBoundingClientRect();
    return [...row.children].map((el) => {
      const box = el.getBoundingClientRect();
      const cs = globalThis.getComputedStyle(el);
      return {
        x: box.x - origin.x,
        y: box.y - origin.y,
        width: box.width,
        height: box.height,
        cut: el.scrollWidth - el.clientWidth,
        ...Object.fromEntries(props.map((p) => [p, cs[p]])),
      };
    });
  }, LAYOUT);

for (const part of PARTS) {
  test(`390px phone list: a row header with part ${part} is placed as a td with that part`, async () => {
    const [cells, headed] = await Promise.all([
      open(browser, listTable(null), { width: 390, touch: true }).then(layout),
      open(browser, listTable(part), { width: 390, touch: true }).then(layout),
    ]);
    assert.deepEqual(headed, cells);
  });
}

test('390px phone list: a row header without a part is hidden as a td without one', async () => {
  const page = await open(browser, listTable(null, '<th scope="row" id="bare">Primary</th>'), {
    width: 390,
    touch: true,
  });
  assert.equal(
    await page.locator('#bare').evaluate((el) => globalThis.getComputedStyle(el).display),
    'none',
  );
});

test('1024px phone list: a row header with a part is still a cell of its row', async () => {
  const [cells, headed] = await Promise.all([
    open(browser, listTable(null), { width: 1024 }).then(layout),
    open(browser, listTable('title'), { width: 1024 }).then(layout),
  ]);
  assert.deepEqual(headed, cells);
  assert.equal(headed[1].display, 'table-cell');
});
