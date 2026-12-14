import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { withStyles } from './support/styled-html.mjs';

// A table given a selection keeps the selected rows in the product's state: a click picks one
// row, Cmd or Ctrl adds or drops one, Shift picks a range, the arrow keys walk the rows with one
// tab stop, and the head checkbox selects every row, showing a dash while only some are.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Table, TableCell, TableRow, TableSelectAll, TableSelectCell, IconButton } from ${JSON.stringify(entry)};
const ROWS = ['alpha', 'bravo', 'charlie', 'delta'];
function Files() {
  const start = document.getElementById('root').dataset.initial;
  const [selected, setSelected] = useState(new Set(start ? start.split(' ') : []));
  return h('div', null,
    h('button', { id: 'before' }, 'Before'),
    h(Table, { 'aria-label': 'Files', selection: { rows: ROWS, selected, onSelectedChange: setSelected } },
      h('thead', null, h('tr', null,
        h(TableSelectAll, { label: 'Select all files' }),
        h(TableCell, { header: true }, 'Name'),
        h(TableCell, { header: true, kind: 'actions' }, 'Actions'),
      )),
      h('tbody', null, [...ROWS, 'echo'].map((name) =>
        h(TableRow, { key: name, value: name, disabled: name === 'echo' },
          h(TableSelectCell, { label: 'Select ' + name }),
          h(TableCell, null, name),
          h(TableCell, { kind: 'actions' }, h(IconButton, { icon: 'dots', label: 'Actions for ' + name, size: 'sm' })),
        ),
      )),
    ),
    h('button', { id: 'after' }, 'After'),
  );
}
createRoot(document.getElementById('root')).render(h(Files));`;

const bundle = async () => {
  const virtual = '\0selection-entry';
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'selection-entry',
        resolveId: (source) => (source.endsWith('selection-entry') ? virtual : null),
        load: (source) => (source === virtual ? SOURCE : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: {
        entry: 'selection-entry',
        formats: ['iife'],
        name: 'Selection',
        fileName: 'selection',
      },
    },
  });
  return [out].flat()[0].output[0].code;
};

let browser;
let page;
let script;
before(async () => {
  script = await bundle();
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ reducedMotion: 'reduce' });
});
after(() => browser?.close());

async function open(initial = '') {
  await page.setContent(
    withStyles(`<html><body><div id="root" data-initial="${initial}"></div></body></html>`, css),
  );
  await page.addScriptTag({ content: script });
  await page.getByRole('table').waitFor();
}

const cell = (name) => page.getByRole('cell', { name, exact: true });
const selected = () =>
  page.$$eval('tbody tr[aria-selected="true"]', (rows) =>
    rows.map((tr) => tr.cells[1].textContent),
  );
const focused = () =>
  page.evaluate(() => {
    const el = globalThis.document.activeElement;
    return el?.tagName === 'TR' ? 'row ' + el.cells[1].textContent : el?.id || el?.tagName;
  });
const all = () =>
  page.getByRole('checkbox', { name: 'Select all files' }).evaluate((box) => ({
    checked: box.checked,
    mixed: box.indeterminate,
  }));

beforeEach(() => open());

test('a click on a row selects that row alone', async () => {
  await open('bravo delta');
  await cell('charlie').click();
  assert.deepEqual(await selected(), ['charlie']);
  assert.equal(await focused(), 'row charlie');
});

test('Cmd or Ctrl click adds a row, and drops it on a second click', async () => {
  await cell('alpha').click();
  await cell('charlie').click({ modifiers: ['ControlOrMeta'] });
  assert.deepEqual(await selected(), ['alpha', 'charlie']);
  await cell('alpha').click({ modifiers: ['ControlOrMeta'] });
  assert.deepEqual(await selected(), ['charlie']);
});

test('Shift click selects the range from the last row clicked, and a new Shift click moves its end', async () => {
  await cell('bravo').click();
  await cell('delta').click({ modifiers: ['Shift'] });
  assert.deepEqual(await selected(), ['bravo', 'charlie', 'delta']);
  await cell('alpha').click({ modifiers: ['Shift'] });
  assert.deepEqual(await selected(), ['alpha', 'bravo']);
});

test('Shift click on a table given a selection starts the range from the selected row', async () => {
  await open('charlie');
  await cell('alpha').click({ modifiers: ['Shift'] });
  assert.deepEqual(await selected(), ['alpha', 'bravo', 'charlie']);
});

test('with several rows selected up front, Shift click starts from the first in table order', async () => {
  await open('delta bravo');
  await cell('charlie').click({ modifiers: ['Shift'] });
  assert.deepEqual(await selected(), ['bravo', 'charlie']);
});

test('Shift with an arrow on a table given a selection extends from the selected row', async () => {
  await open('bravo');
  await page.locator('tbody tr', { hasText: 'bravo' }).focus();
  assert.equal(await focused(), 'row bravo');
  await page.keyboard.press('Shift+ArrowDown');
  assert.equal(await focused(), 'row charlie');
  assert.deepEqual(await selected(), ['bravo', 'charlie']);
});

test('the arrow keys move focus and the selection with it, and Shift extends it', async () => {
  await cell('alpha').click();
  await page.keyboard.press('ArrowDown');
  assert.equal(await focused(), 'row bravo');
  assert.deepEqual(await selected(), ['bravo']);
  await page.keyboard.press('Shift+ArrowDown');
  await page.keyboard.press('Shift+ArrowDown');
  assert.equal(await focused(), 'row delta');
  assert.deepEqual(await selected(), ['bravo', 'charlie', 'delta']);
  await page.keyboard.press('ArrowDown');
  assert.equal(await focused(), 'row delta', 'the last row keeps focus');
  await page.keyboard.press('Home');
  assert.equal(await focused(), 'row alpha');
  assert.deepEqual(await selected(), ['alpha']);
});

test('Cmd or Ctrl with an arrow moves focus alone, and Space toggles the focused row', async () => {
  await cell('alpha').click();
  await page.keyboard.press('ControlOrMeta+ArrowDown');
  await page.keyboard.press('ControlOrMeta+ArrowDown');
  assert.equal(await focused(), 'row charlie');
  assert.deepEqual(await selected(), ['alpha']);
  await page.keyboard.press('Space');
  assert.deepEqual(await selected(), ['alpha', 'charlie']);
  await page.keyboard.press('Space');
  assert.deepEqual(await selected(), ['alpha']);
});

test('Cmd or Ctrl A selects every row', async () => {
  await cell('bravo').click();
  await page.keyboard.press('ControlOrMeta+a');
  assert.deepEqual(await selected(), ['alpha', 'bravo', 'charlie', 'delta']);
});

test('the rows are one tab stop, on the selected row, and their checkboxes are not stops', async () => {
  await open('charlie');
  const stops = [];
  await page.locator('#before').focus();
  for (let i = 0; i < 12; i += 1) {
    await page.keyboard.press('Tab');
    const at = await page.evaluate(() => {
      const el = globalThis.document.activeElement;
      if (el?.tagName === 'TR') return 'row ' + el.cells[1].textContent;
      return el?.id || el?.getAttribute('aria-label') || el?.tagName;
    });
    stops.push(at);
    if (at === 'after') break;
  }
  assert.equal(stops.filter((s) => s.startsWith('row ')).length, 1, stops.join(', '));
  assert.ok(stops.includes('row charlie'), stops.join(', '));
  assert.ok(!stops.some((s) => /^Select (alpha|bravo|charlie|delta)$/.test(s)), stops.join(', '));
});

test('the head checkbox shows a dash while some rows are selected, then selects and clears them all', async () => {
  assert.deepEqual(await all(), { checked: false, mixed: false });
  await cell('bravo').click();
  assert.deepEqual(await all(), { checked: false, mixed: true });
  await page.getByRole('checkbox', { name: 'Select all files' }).click();
  assert.deepEqual(await selected(), ['alpha', 'bravo', 'charlie', 'delta']);
  assert.deepEqual(await all(), { checked: true, mixed: false });
  await page.getByRole('checkbox', { name: 'Select all files' }).click();
  assert.deepEqual(await selected(), []);
  assert.deepEqual(await all(), { checked: false, mixed: false });
});

test('a row checkbox toggles its row and keeps the others', async () => {
  await open('alpha');
  await page.getByRole('checkbox', { name: 'Select charlie' }).click();
  assert.deepEqual(await selected(), ['alpha', 'charlie']);
  assert.equal(await page.getByRole('checkbox', { name: 'Select charlie' }).isChecked(), true);
  await page.getByRole('checkbox', { name: 'Select alpha' }).click();
  assert.deepEqual(await selected(), ['charlie']);
});

test('a button in a row does not change the selection', async () => {
  await open('alpha');
  await page.getByRole('button', { name: 'Actions for charlie' }).click();
  assert.deepEqual(await selected(), ['alpha']);
});

test('a disabled row is left out: a click, its checkbox and select all pass it by', async () => {
  await cell('echo').click();
  assert.deepEqual(await selected(), []);
  assert.equal(await page.getByRole('checkbox', { name: 'Select echo' }).isDisabled(), true);
  await page.getByRole('checkbox', { name: 'Select all files' }).click();
  assert.deepEqual(await selected(), ['alpha', 'bravo', 'charlie', 'delta']);
  assert.deepEqual(await all(), { checked: true, mixed: false });
});
