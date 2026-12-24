import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, afterEach, before, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { build } from 'vite';
import { scopedName } from '../vite.config.ts';
import { withStyles } from './support/styled-html.mjs';

// The five hard cases of DataTable, one test each, on the stories themselves: a server with 100,000
// rows, groups with totals, 199 columns, select all over rows not loaded, and edits in a sorted and
// filtered table. The rules of the engine alone are in data-table-engine.test.mjs.

const STORIES = fileURLToPath(
  new URL('../src/components/DataTable/DataTable.stories.tsx', import.meta.url),
);
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const TABLE = fileURLToPath(new URL('../src/components/DataTable/index.ts', import.meta.url));
const SOURCE = `import { createElement as h, StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DataTable } from ${JSON.stringify(TABLE)};
import * as stories from ${JSON.stringify(STORIES)};

// A server that never answers, with the signal of each request.
globalThis.signals = [];
const silent = {
  load: (query, { signal }) => {
    globalThis.signals.push(signal);
    return new Promise(() => {});
  },
};
const rowId = (row) => row.id;
const Silent = { render: () => h(DataTable, { label: 'Silent', data: silent, columns: [{ id: 'id', header: 'Id' }], rowId }) };

// One price that was wrong before anybody edited it.
const PRICES = [{ id: 'price', header: 'Price', type: 'number', edit: { validate: (price) => (price < 0 ? 'Below zero' : undefined) } }];
function Prices() {
  const [rows, setRows] = useState([{ id: 'a', price: -1 }]);
  return h(DataTable, { label: 'Prices', data: rows, columns: PRICES, rowId, onEdit: ({ row }) => setRows([row]) });
}

// Sixty rows on the last page of ten, then in pages of fifty, then cut to twenty.
const NUMBERS = Array.from({ length: 60 }, (_, at) => ({ id: 'n' + (at + 1) }));
const NUMBER_COLUMNS = [{ id: 'id', header: 'Id' }];
const numbers = { load: async ({ start, end }) => ({ rows: NUMBERS.slice(start, end), count: 60 }) };
const LAST = { page: 5 };
function Paged({ data }) {
  const [size, setSize] = useState(10);
  const [rows, setRows] = useState(data);
  globalThis.setSize = setSize;
  globalThis.setRows = setRows;
  return h(DataTable, { label: 'Paged', data: rows, columns: NUMBER_COLUMNS, rowId, pageSize: size, defaultState: LAST });
}
const PagedRows = { render: () => h(Paged, { data: NUMBERS }) };
const PagedServer = { render: () => h(Paged, { data: numbers }) };
// 1 pinned column and 12 bands of 10 columns, each 100px wide, in 3 groups of 200 rows.
const WIDE_COLUMNS = [
  { id: 'id', header: 'Id', width: 100, pin: 'start' },
  { id: 'team', header: 'Team', width: 100, hidden: true },
  ...Array.from({ length: 120 }, (_, at) => ({
    id: 'c' + at, header: 'Column ' + at, width: 100, band: ['Band ' + Math.floor(at / 10)],
  })),
];
const WIDE_ROWS = Array.from({ length: 600 }, (_, at) => ({ id: 'r' + at, team: 'Team ' + Math.floor(at / 200) }));
const GROUPED = { groupBy: ['team'], expanded: ['["Team 0"]'] };
const wide = (state) => () =>
  h(DataTable, { label: 'Wide', data: WIDE_ROWS, columns: WIDE_COLUMNS, rowId, height: 400, defaultState: state });
const WideBands = { render: wide({}) };
const GroupedBands = { render: wide(GROUPED) };

// Two columns with one header, in a list row below 640px.
const LIST_COLUMNS = [
  { id: 'id', header: 'Id', phone: 'title' },
  { id: 'a', header: 'Amount', band: 'First', type: 'number', aggregate: 'sum' },
  { id: 'b', header: 'Amount', band: 'Second', type: 'number', aggregate: 'sum' },
];
const LIST_ROWS = [{ id: 'x', a: 1, b: 2 }, { id: 'y', a: 3, b: 4 }];
const ListBands = { render: () => h(DataTable, { label: 'List', data: LIST_ROWS, columns: LIST_COLUMNS, rowId, tools: ['filter', 'columns'] }) };
// A grouped table with its handle, over an array or a server that never answers.
const STOCK = [
  { id: 'a', kind: 'Lamp', count: 2 },
  { id: 'b', kind: 'Bowl', count: 5 },
  { id: 'c', kind: 'Lamp', count: 1 },
];
const STOCK_COLUMNS = [
  { id: 'kind', header: 'Kind' },
  { id: 'count', header: 'Count', type: 'number', edit: true, aggregate: 'sum' },
  { id: 'id', header: 'Id', hidden: true },
];
const STOCK_STATE = { sort: [{ column: 'count', direction: 'ascending' }] };
const STOCK_GROUPS = { ...STOCK_STATE, groupBy: ['kind'] };
function Stock({ state, data }) {
  const [rows, setRows] = useState(STOCK);
  return h(DataTable, {
    label: 'Stock', data: data ?? rows, columns: STOCK_COLUMNS, rowId, defaultState: state,
    ref: (handle) => { if (handle) globalThis.handle = handle; },
    onEdit: ({ rowId: id, row }) => setRows((now) => now.map((one) => (one.id === id ? row : one))),
  });
}
const StockRows = { render: () => h(Stock, { state: STOCK_STATE }) };
const StockGroups = { render: () => h(Stock, { state: STOCK_GROUPS }) };
const StockSilent = { render: () => h(Stock, { data: silent }) };
const all = { ...stories, StockRows, StockGroups, StockSilent, PagedRows, PagedServer, WideBands, GroupedBands, ListBands, Silent, Prices: { render: () => h(Prices) } };

globalThis.show = (name, strict) => {
  const root = createRoot(globalThis.document.getElementById('root'));
  const { render, args } = all[name];
  const story = h(() => render({ ...stories.default.args, ...args }));
  root.render(strict ? h(StrictMode, null, story) : story);
  globalThis.leave = () => root.unmount();
};`;

async function bundle(mode) {
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': JSON.stringify(mode) },
    css: { modules: { generateScopedName: scopedName } },
    plugins: [
      {
        name: 'data-table-entry',
        resolveId: (source) => (source.endsWith('data-table-entry') ? '\0data-table-entry' : null),
        load: (source) => (source === '\0data-table-entry' ? SOURCE : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'data-table-entry', formats: ['iife'], name: 'Entry', fileName: 'data-table' },
    },
  });
  return [out].flat()[0].output.find((file) => file.type === 'chunk').code;
}

const HTML = '<html><body><div id="root"></div></body></html>';
const ORIGIN = 'http://data-table.test/';
let browser;
let page;
/** The page's script, with React as products ship it and as they develop with it. */
const code = {};
before(async () => {
  code.production = await bundle('production');
  code.development = await bundle('development');
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
afterEach(() => page?.close());
after(() => browser?.close());

/** Opens a page with an address, so session storage works and a reload keeps it. */
async function open(headers = {}) {
  page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.route(ORIGIN, (route) =>
    route.fulfill({ contentType: 'text/html', headers, body: withStyles(HTML, css) }),
  );
}
async function show(name) {
  await open();
  await load(name);
}
async function load(name) {
  await page.goto(ORIGIN);
  await page.addScriptTag({ content: code.production });
  await page.evaluate((story) => globalThis.show(story), name);
  await rows().first().waitFor();
}
/** Shows a story in StrictMode with the React of development, and gives back what React complains of. */
async function showStrict(name) {
  await open();
  const complaints = [];
  page.on('console', (line) => line.type() === 'error' && complaints.push(line.text()));
  await page.goto(ORIGIN);
  await page.addScriptTag({ content: code.development });
  await page.evaluate((story) => globalThis.show(story, true), name);
  return complaints;
}

const table = () => page.locator('table[role]');
const rows = () => page.locator('tbody tr[data-key]:not([data-kind="loading"])');
const head = (column) => page.locator(`thead th[data-col="${column}"]`);
const cell = (column, at) =>
  page.locator(`tbody tr[data-kind="row"] td[data-col="${column}"]`).nth(at);
const said = (text) =>
  page
    .locator('.os-data-table > [role="status"]')
    .filter({ hasText: text })
    .first()
    .waitFor({ state: 'attached' });
const scroll = (to) =>
  table().evaluate((element, top) => {
    element.parentElement.scrollTop = top;
  }, to);
const rowOf = (key) => page.locator(`tbody tr[data-key="${key}"]`);
const focused = () =>
  page.evaluate(() => {
    const at = globalThis.document.activeElement;
    return {
      row: at.closest('tr')?.dataset.key,
      index: Number(at.closest('tr')?.getAttribute('aria-rowindex')),
      column: at.closest('[data-col]')?.dataset.col,
    };
  });
const figure = (text) => Number(text.replaceAll(',', ''));

async function filterStatus(name) {
  await page.getByRole('button', { name: 'Filter', exact: true }).click();
  const form = page.getByRole('dialog', { name: 'Filter' });
  await form.getByLabel('Column').selectOption('status');
  await form.getByRole('checkbox', { name, exact: true }).check();
  await form.getByRole('button', { name: 'Apply' }).click();
}

test('100,000 server rows: only the view is loaded and drawn, and a failed range can be asked for again', async () => {
  await show('ServerRows');
  await said('100,000 results');
  const asked = () => page.locator('[data-log]').innerText();

  await cell('customer', 0).click();
  await page.keyboard.press('Control+End');
  await rowOf('ORD-100000').waitFor();
  assert.deepEqual(await focused(), { row: 'ORD-100000', index: 100_001, column: 'note' });
  assert.match(await asked(), /Requests: 2\. Last: 99900 to 100000/);
  assert.ok((await page.locator('tbody tr[data-key]').count()) < 60);

  await head('amount').click();
  await head('region').click({ modifiers: ['Shift'] });
  await page.waitForFunction(
    () => globalThis.document.querySelectorAll('th[aria-sort]').length === 2,
  );
  assert.equal(await head('amount').getAttribute('aria-sort'), 'ascending');
  await page.waitForFunction(
    () => globalThis.document.querySelector('table[role]').parentElement.scrollTop === 0,
  );

  await page.getByRole('switch', { name: 'Server fails' }).click();
  await scroll(36 * 5040);
  const retry = page.getByRole('button', { name: 'Retry' }).first();
  await retry.waitFor();
  await page.getByRole('switch', { name: 'Server fails' }).click();
  await retry.click();
  await retry.waitFor({ state: 'detached' });
  await cell('customer', 12).waitFor();
});

test('groups: totals come from the server, an open group stays in view, and closing it keeps focus', async () => {
  await show('Grouped');
  const group = (key) => page.locator(`tbody tr[data-kind="group"][data-key='${key}']`);
  const region = group('["Central Coast"]');
  const packed = group('["Central Coast","packed"]');

  await region.locator('td[data-col="id"]').click();
  await page.keyboard.press('ArrowRight');
  await packed.waitFor();
  assert.equal(await packed.getAttribute('aria-level'), '2');
  const before = await region.locator('td[data-col="amount"]').innerText();
  await packed.locator('button').click();
  await page.locator('tbody tr[aria-level="3"][data-kind="row"]').first().waitFor();
  assert.equal(await region.locator('td[data-col="amount"]').innerText(), before);

  await scroll(2000);
  await packed.locator('xpath=self::*[@data-stuck="1"]').waitFor();
  await page.locator('tbody tr[data-kind="row"] td[data-col="id"]').nth(15).click();
  await page.keyboard.press('ArrowLeft');
  assert.equal((await focused()).row, '["Central Coast","packed"]');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await packed.getAttribute('aria-expanded'), 'false');
  assert.equal((await focused()).row, '["Central Coast","packed"]');

  await filterStatus('Failed');
  await packed.waitFor({ state: 'detached' });
  assert.equal(await region.getAttribute('aria-expanded'), 'true');
});

test('199 columns: few are drawn, and widths, order and pins come back after a reload', async () => {
  await show('WideTable');
  assert.equal(await table().getAttribute('aria-colcount'), '200');
  assert.ok((await page.locator('thead th').count()) < 30);

  const width = (column) => head(column).evaluate((element) => element.offsetWidth);
  const handle = await head('name').locator('span[aria-hidden]').last().boundingBox();
  await page.mouse.move(handle.x + 3, handle.y + 10);
  await page.mouse.down();
  await page.mouse.move(handle.x + 63, handle.y + 10, { steps: 4 });
  await page.mouse.up();
  assert.equal(await width('name'), 260);
  await head('name').focus();
  await page.keyboard.press('Alt+ArrowRight');
  await page.waitForFunction(
    () => globalThis.document.querySelector('th[data-col="name"]').offsetWidth === 276,
  );

  const [from, to] = [await head('w3').boundingBox(), await head('name').boundingBox()];
  await page.mouse.move(from.x + 60, from.y + 14);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width - 20, to.y + 14, { steps: 8 });
  await page.mouse.up();
  await page.locator('thead th[data-col="w3"][data-pin="start"]').waitFor();
  assert.equal(await head('name').getAttribute('aria-sort'), null, 'a drag must not sort');

  await load('WideTable');
  await page.locator('thead th[data-col="w3"][data-pin="start"]').waitFor();
  assert.equal(await width('name'), 276);
});

test('select all: it holds every row that matches, and the product gets the filter, not the ids', async () => {
  await show('SelectAll');
  const bar = page.getByRole('toolbar', { name: 'Selection' });
  const all = page.locator('thead input[type="checkbox"]');
  await said('100,000 results');
  await all.click();
  await bar.getByText('100,000 selected').waitFor();
  for (const at of [0, 1]) await page.locator('tbody input[type="checkbox"]').nth(at).click();
  await bar.getByText('99,998 selected').waitFor();
  assert.equal(await all.evaluate((box) => box.indeterminate), true);

  await scroll(36 * 60_000);
  await page.locator('tbody tr[data-kind="row"][data-selected]').nth(20).waitFor();
  await bar.getByRole('button', { name: 'Send again' }).click();
  assert.deepEqual(JSON.parse(await page.locator('[data-sent]').innerText()), {
    mode: 'exclude',
    ids: ['ORD-000001', 'ORD-000002'],
    scope: { filter: { match: 'all', rules: [] }, search: '' },
    count: 100_000,
  });

  await bar.getByRole('button', { name: /Clear selection/ }).click();
  await filterStatus('Failed');
  await said('18,068 results');
  await all.click();
  await bar.getByText('18,068 selected').waitFor();
  await page.getByRole('button', { name: /^Remove/ }).click();
  await bar.waitFor({ state: 'detached' });
});

test('edits: a wrong value keeps the editor open, and an edited row waits for focus to leave it', async () => {
  await show('Editing');
  const total = () => page.locator('tfoot td[data-col="price"]').innerText();
  const key = await cell('price', 3).evaluate((element) => element.closest('tr').dataset.key);
  const price = rowOf(key).locator('td[data-col="price"]');
  const old = figure(await price.innerText());
  const sum = figure(await total());

  await price.click();
  await page.keyboard.type('-5');
  await page.keyboard.press('Enter');
  const field = price.locator('input');
  await price.getByText('A price cannot be below zero').waitFor();
  assert.equal(await field.getAttribute('aria-invalid'), 'true');
  await scroll(20_000);
  await scroll(0);
  assert.equal(await field.inputValue(), '-5');
  await page.keyboard.press('Escape');
  assert.equal(figure(await price.innerText()), old);

  await page.keyboard.press('F2');
  await page.keyboard.type('60');
  await page.keyboard.press('Tab');
  await rowOf(key).locator('xpath=self::*[@data-held]').waitFor();
  assert.deepEqual([(await focused()).row, (await focused()).column], [key, 'stock']);
  assert.equal(figure(await total()).toFixed(2), (sum - old + 60).toFixed(2));
  assert.equal(await cell('price', 3).innerText(), '60.00');

  await page.keyboard.press('ArrowDown');
  await said('The row moved to row');
  assert.notEqual(await cell('price', 3).innerText(), '60.00');
});

test('undo: Ctrl+Z puts the last value back through a save, also for a row that left the filter', async () => {
  await show('Editing');
  const total = () => page.locator('tfoot td[data-col="price"]').innerText();
  const key = await cell('price', 3).evaluate((element) => element.closest('tr').dataset.key);
  const price = rowOf(key).locator('td[data-col="price"]');
  const [old, sum] = [await price.innerText(), await total()];

  await price.click();
  await page.keyboard.press('F2');
  await page.keyboard.type('60');
  await page.keyboard.press('Tab');
  await said('Saved');
  assert.notEqual(await total(), sum);
  await page.keyboard.press('Control+z');
  await said('Undone');
  assert.equal(await price.innerText(), old);
  assert.equal(await total(), sum);
  assert.deepEqual([(await focused()).row, (await focused()).column], [key, 'price']);

  await page.keyboard.press('F2');
  await page.keyboard.type('500');
  await page.keyboard.press('Enter');
  await said('The row left this result');
  assert.equal(await rowOf(key).count(), 0);
  await page.keyboard.press('Control+z');
  await rowOf(key).waitFor();
  assert.equal(await price.innerText(), old);
  assert.equal(await total(), sum);
});

test('undo: an old value the column refuses is not saved, and the message says why', async () => {
  await show('Prices');
  const price = cell('price', 0);
  await price.click();
  await page.keyboard.type('5');
  await page.keyboard.press('Enter');
  await said('Saved');
  await page.keyboard.press('Control+z');
  await price.getByText('Below zero').waitFor();
  await page.keyboard.press('Escape');
  assert.equal(await price.innerText(), '5');
});

test('between: the form takes both ends, and the chip says them', async () => {
  await show('Default');
  await page.getByRole('button', { name: 'Filter', exact: true }).click();
  const form = page.getByRole('dialog', { name: 'Filter' });
  await form.getByLabel('Column').selectOption('amount');
  await form.getByLabel('Test').selectOption('between');
  await form.getByLabel('From').fill('100');
  await form.getByRole('button', { name: 'Apply' }).click();
  assert.equal(await form.isVisible(), true, 'one end is not a filter yet');
  await form.getByLabel('To').fill('1000');
  await form.getByRole('button', { name: 'Apply' }).click();
  await said('results');
  const amounts = (await page.locator('tbody td[data-col="amount"]').allInnerTexts()).map(figure);
  assert.ok(amounts.length > 0 && amounts.every((amount) => amount >= 100 && amount <= 1000));
  await page.getByText('100.00 and 1,000.00').waitFor();
});

test('StrictMode: a server and an array both load, and React has nothing to say', async () => {
  const complaints = await showStrict('ServerRows');
  await said('100,000 results');
  await scroll(36 * 1000);
  await rowOf('ORD-001010').waitFor();
  await head('amount').click();
  await page.waitForFunction(
    () => globalThis.document.querySelector('table[role]').parentElement.scrollTop === 0,
  );
  await page.locator('th[aria-sort]').waitFor();
  await cell('customer', 0).waitFor();
  assert.deepEqual(complaints, []);
  await page.close();

  const quiet = await showStrict('Editing');
  await cell('price', 0).waitFor();
  assert.deepEqual(quiet, []);
});

test('pages: a larger page size or fewer rows end on the last page, never past it', async () => {
  for (const story of ['PagedRows', 'PagedServer']) {
    await show(story);
    await page.getByText('51-60 of 60').waitFor();
    await page.evaluate(() => globalThis.setSize(50));
    await page.getByText('51-60 of 60').waitFor();
    await rowOf('n60').waitFor();
    assert.equal(await rows().count(), 10);
    if (story === 'PagedRows') {
      await page.evaluate(() => globalThis.setRows((now) => now.slice(0, 20)));
      await page.getByText('1-20 of 20').waitFor();
      await rowOf('n1').waitFor();
    }
    await page.close();
  }
});

test('a table that leaves the page aborts every request it made', async () => {
  await showStrict('Silent');
  await page.waitForFunction(() => globalThis.signals.some((signal) => !signal.aborted));
  await page.evaluate(() => globalThis.leave());
  assert.equal(await page.evaluate(() => globalThis.signals.every((one) => one.aborted)), true);
});

test('a page that forbids style attributes sees no violation and the same widths', async () => {
  await open({ 'content-security-policy': "style-src-attr 'none'" });
  await page.addInitScript(() => {
    globalThis.violations = [];
    globalThis.document.addEventListener('securitypolicyviolation', (event) =>
      globalThis.violations.push(event.violatedDirective),
    );
  });
  for (const name of ['AllVariants', 'WideTable']) {
    await load(name);
    await page.evaluate(() => globalThis.document.body.setAttribute('style', 'top: 0'));
    await page.waitForFunction(() => globalThis.violations.length > 0);
    assert.deepEqual(await page.evaluate(() => globalThis.violations), ['style-src-attr'], name);
  }
  assert.equal(await head('name').evaluate((element) => element.offsetWidth), 200);
});

const band = (name) => page.locator('thead th[data-band]').filter({ hasText: name });
const boxOf = (locator) => locator.evaluate((element) => element.getBoundingClientRect().toJSON());
const sideways = (to) =>
  table().evaluate((element, left) => {
    element.parentElement.scrollLeft = left;
  }, to);

test('bands: one partly out of view keeps its true place and span, and its name stays clear of the pinned column', async () => {
  await show('WideBands');
  await sideways(3800);
  await band('Band 3').waitFor();
  const place = await band('Band 3').evaluate((element) => ({
    column: element.getAttribute('aria-colindex'),
    span: element.getAttribute('aria-colspan'),
    drawn: element.colSpan,
  }));
  assert.equal(place.column, '32');
  assert.equal(place.span, '10');
  assert.ok(place.drawn < 10, 'the columns far out of view are one gap');
  const [box, first, pinned] = [
    await boxOf(band('Band 3')),
    await boxOf(head('c39')),
    await boxOf(head('id')),
  ];
  const name = await boxOf(band('Band 3').locator('span'));
  assert.equal(Math.round(box.width), 1000);
  assert.equal(Math.round(box.right), Math.round(first.right));
  assert.equal(Math.round(name.left), Math.round(pinned.right));
  assert.equal(await table().getAttribute('aria-rowcount'), '602');
  assert.equal(await rows().first().getAttribute('aria-rowindex'), '3');
});

test('bands: arrows go up into a band and down to the column they came from, and Alt+Shift+Arrow moves the whole band', async () => {
  await show('Bands');
  await head('sold2').focus();
  for (const name of ['Quarter 2', 'First half', 'First half']) {
    await page.keyboard.press('ArrowUp');
    assert.equal(await page.evaluate(() => globalThis.document.activeElement.innerText), name);
  }
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  assert.equal((await focused()).column, 'sold2');

  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Alt+Shift+ArrowLeft');
  await said('First half moved before Region');
  const order = () =>
    page.locator('thead th[data-head]').evaluateAll((heads) =>
      heads
        .sort((a, b) => a.ariaColIndex - b.ariaColIndex)
        .map((one) => one.dataset.col)
        .slice(0, 6),
    );
  assert.deepEqual(await order(), ['name', 'planned1', 'sold1', 'planned2', 'sold2', 'region']);
  assert.equal(
    await page.evaluate(() => globalThis.document.activeElement.innerText),
    'First half',
    'focus stays on the band that moved',
  );
  await page.keyboard.press('Enter');
  assert.equal(await page.locator('th[aria-sort]').count(), 0, 'a band does not sort');
});

test('bands: a dragged band moves whole and takes the pin it lands in, and one column dragged out splits it', async () => {
  await show('Bands');
  const drag = async (from, to, side) => {
    const [a, b] = [await boxOf(from), await boxOf(to)];
    await page.mouse.move(a.left + 20, a.top + 14);
    await page.mouse.down();
    await page.mouse.move(b.left + (side === 'before' ? 5 : b.width - 5), a.top + 14, { steps: 8 });
    await page.mouse.up();
  };
  await drag(band('Quarter 1'), head('name'), 'after');
  await page.locator('thead th[data-band="1"][data-pin="start"]').waitFor();
  assert.equal(await band('First half').count(), 2);
  assert.equal(await page.locator('thead th[data-head][data-pin="start"]').count(), 3);

  await drag(head('opened'), head('sold2'), 'after');
  await said('Opened moved');
  assert.equal(await band('About').count(), 2);
});

test('bands: group rows stick under every head row, and a row scrolled to is clear of them', async () => {
  await show('GroupedBands');
  await scroll(1000);
  await page.locator('tbody tr[data-stuck="0"]').waitFor();
  const headBottom = (await boxOf(page.locator('thead'))).bottom;
  const stuck = await boxOf(page.locator('tr[data-stuck="0"] td').first());
  assert.equal(stuck.top, (await boxOf(head('id'))).bottom);
  assert.ok(headBottom <= stuck.top);
  await cell('c0', 14).click();
  for (let step = 0; step < 14; step++) await page.keyboard.press('ArrowUp');
  const at = await page.evaluate(() =>
    globalThis.document.activeElement.getBoundingClientRect().toJSON(),
  );
  assert.ok(at.top >= stuck.bottom, `${at.top} is under ${stuck.bottom}`);
});

test('bands: a list row has none, and menus tell two columns with one header apart', async () => {
  await show('ListBands');
  await page.getByRole('button', { name: 'Columns' }).click();
  await page.getByRole('checkbox', { name: 'First / Amount' }).waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Filter', exact: true }).click();
  const options = page.getByLabel('Column', { exact: true }).locator('option');
  assert.deepEqual(await options.allInnerTexts(), ['Id', 'First / Amount', 'Second / Amount']);
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 390, height: 800 });
  await page.locator('[data-list]').waitFor();
  assert.equal(await page.locator('thead th[data-band]').count(), 0);
  assert.equal(await page.locator('thead tr').count(), 1);
  await page.getByRole('button', { name: 'Sort' }).click();
  await page.getByRole('menuitem', { name: 'Second / Amount' }).waitFor();
});

const exportAs = async (group, kind) => {
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  await page.getByRole('group', { name: group }).getByRole('menuitem', { name: kind }).click();
};

test('export: a long one shows how far it is and can be cancelled, and the rows on show stay', async () => {
  await show('Export');
  await said('100,000 results');
  const before = await page.locator('tbody').innerText();
  await exportAs('All 100,000 rows', 'CSV');
  await page.getByText(/^[1-9]\d?,000 of 100,000 rows$/).waitFor();
  assert.equal(await page.locator('tbody').innerText(), before);
  await page.getByRole('button', { name: 'Cancel' }).click();
  await said('Export cancelled');
  assert.equal(await page.getByRole('progressbar').count(), 0);
  assert.equal(await page.evaluate(() => globalThis.document.activeElement.innerText), 'Export');
});

test('export: a failure says why and can be tried again, and selected rows go to a file', async () => {
  await show('Export');
  await said('100,000 results');
  await page.locator('tbody input[type="checkbox"]').nth(2).click();
  await page.locator('tbody input[type="checkbox"]').nth(0).click();
  await page.getByRole('switch', { name: 'Server fails' }).click();
  await exportAs('All 100,000 rows', 'Excel');
  await said('The export failed. The server answered 503');
  await page.getByRole('button', { name: 'Try again' }).click();
  await page.getByRole('button', { name: 'Dismiss' }).click();

  const download = page.waitForEvent('download');
  await exportAs('2 selected', 'CSV');
  const file = await download;
  assert.equal(file.suggestedFilename(), 'Orders.csv');
  await said('Exported 2 rows to Orders.csv');
  const lines = (await readFile(await file.path(), 'utf8')).trim().split('\r\n');
  assert.deepEqual(
    lines.map((line) => line.split(',')[0].replace(/^\W/, '')),
    ['Order', 'ORD-000001', 'ORD-000003'],
  );
});

test('export: the handle gives a grouped table as plain rows, the shown columns alone, with totals', async () => {
  await show('StockGroups');
  const before = await page.locator('tbody').innerHTML();
  const table = await page.evaluate(() => globalThis.handle.exportRows({ totals: true }));
  assert.deepEqual(
    table.columns.map((column) => column.id),
    ['kind', 'count'],
  );
  assert.deepEqual(table.rows, [
    ['Lamp', 1],
    ['Lamp', 2],
    ['Bowl', 5],
  ]);
  assert.deepEqual(table.totals, ['Total', 8]);
  assert.equal(await page.locator('tbody').innerHTML(), before);
  const wrong = page.evaluate(() => globalThis.handle.exportRows({ columns: ['nope'] }));
  await assert.rejects(wrong, /no column "nope"/);
});

test('export: a saved edit is in it while its row still waits, and one still open is not', async () => {
  await show('StockRows');
  const counts = () =>
    page.evaluate(async () => (await globalThis.handle.exportRows()).rows.map((row) => row[1]));
  await cell('count', 0).click();
  await page.keyboard.type('9');
  assert.deepEqual(await counts(), [1, 2, 5]);
  await page.keyboard.press('Tab');
  await said('Saved');
  await page.locator('tr[data-held]').waitFor();
  assert.deepEqual(await counts(), [2, 5, 9]);
});

test('export: a table that leaves the page ends its export', async () => {
  await open();
  await page.goto(ORIGIN);
  await page.addScriptTag({ content: code.production });
  await page.evaluate(() => globalThis.show('StockSilent'));
  await table().waitFor();
  const name = await page.evaluate(async () => {
    const work = globalThis.handle.exportRows().catch((reason) => reason.name);
    globalThis.leave();
    return work;
  });
  assert.equal(name, 'AbortError');
  assert.equal(await page.evaluate(() => globalThis.signals.every((one) => one.aborted)), true);
});
