import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Table, TableCell, TableRow, TableTitle } from '@iniz/ui';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// A table with tree draws its rows as a treegrid: each row has a level, a branch has an open state, and
// its Name area is the indent of its level, a 16px disclosure slot, the lead glyph and the title.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Table, TableCell, TableRow, TableSelectCell, TableTitle } from ${JSON.stringify(entry)};
const TREE = [
  ['Reports', 1, true],
  ['Archive', 2, true],
  ['old.txt', 3, undefined],
  ['Q1', 2, false],
  ['Q2', 2, undefined],
  ['Notes', 1, undefined],
];
globalThis.opens = [];
globalThis.picks = [];
function Files() {
  const [open, setOpen] = useState({ Reports: true, Archive: true, Q1: false });
  const [selected, setSelected] = useState(new Set());
  const rows = TREE.map(([name]) => name);
  return h('div', { id: 'area' },
    h(Table, {
      tree: true,
      'aria-label': 'Files',
      selection: {
        rows,
        selected,
        onSelectedChange: (next) => { globalThis.picks.push([...next]); setSelected(next); },
      },
    },
      h('tbody', null, TREE.map(([name, level, isOpen]) =>
        h(TableRow, {
          key: name,
          value: name,
          level,
          open: isOpen === undefined ? undefined : open[name],
          onOpenChange: (next) => { globalThis.opens.push([name, next]); setOpen({ ...open, [name]: next }); },
        },
          h(TableSelectCell, { label: 'Select ' + name }),
          h(TableCell, { part: 'title' }, h(TableTitle, { lead: h('span', { className: 'lead-mark' }, '*') }, name)),
          h(TableCell, { kind: 'muted', part: 'meta' }, 'Today'),
        ),
      )),
      h('tbody', null,
        h(TableRow, { detail: true, level: 2 }, h(TableCell, { colSpan: 3 }, 'Loading…')),
      ),
    ),
  );
}
createRoot(globalThis.document.getElementById('root')).render(h(Files));`;

let browser;
let page;
let script;
before(async () => {
  script = await bundle(SOURCE);
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
});
after(() => browser?.close());

async function open() {
  await page.goto('about:blank');
  await page.setContent(
    withStyles(
      '<html><head><style>body { margin: 0 }</style></head><body><div id="root"></div></body></html>',
      css,
    ),
  );
  await page.addScriptTag({ content: script });
  await page.getByRole('treegrid').waitFor();
}

const rowOf = (title) =>
  page.getByRole('row').filter({ has: page.getByText(title, { exact: true }) });
const left = (locator) => locator.evaluate((el) => el.getBoundingClientRect().left);
const nameLeft = (title) => left(rowOf(title).locator('.os-table-title-text'));
const opens = () => page.evaluate(() => globalThis.opens);
const picks = () => page.evaluate(() => globalThis.picks);
const focused = () =>
  page.evaluate(() => {
    const row = globalThis.document.activeElement?.closest('tbody tr');
    return row?.querySelector('.os-table-title-text')?.textContent;
  });

describe('markup and layout', () => {
  before(open);

  test('the table is a treegrid, its rows carry level and expanded', async () => {
    assert.equal(await page.getByRole('treegrid').count(), 1);
    const rows = await page.$$eval('tbody tr', (trs) =>
      trs.map((tr) => [
        tr.getAttribute('role'),
        tr.getAttribute('aria-level'),
        tr.getAttribute('aria-expanded'),
      ]),
    );
    assert.deepEqual(rows, [
      ['row', '1', 'true'],
      ['row', '2', 'true'],
      ['row', '3', null],
      ['row', '2', 'false'],
      ['row', '2', null],
      ['row', '1', null],
      ['row', '2', null],
    ]);
  });

  test('the name steps in 20px a level while the select cell and a meta cell stay', async () => {
    const [one, two, three] = await Promise.all([
      nameLeft('Reports'),
      nameLeft('Archive'),
      nameLeft('old.txt'),
    ]);
    assert.equal(two - one, 20);
    assert.equal(three - two, 20);
    const selects = await Promise.all(
      ['Reports', 'Archive', 'old.txt'].map((title) =>
        left(rowOf(title).locator('td[data-kind="select"]')),
      ),
    );
    assert.equal(new Set(selects).size, 1);
    const metas = await Promise.all(
      ['Reports', 'Archive', 'old.txt'].map((title) =>
        left(rowOf(title).locator('td[data-part="meta"]')),
      ),
    );
    assert.equal(new Set(metas).size, 1);
  });

  test('a leaf and a branch at one level share the name x, and the slot is 16px wide', async () => {
    assert.equal(await nameLeft('Q1'), await nameLeft('Q2'));
    for (const title of ['Q1', 'Q2', 'Reports']) {
      const width = await rowOf(title)
        .locator('.os-table-slot')
        .evaluate((el) => el.getBoundingClientRect().width);
      assert.equal(width, 16, title);
    }
  });

  test('the lead sits between the slot and the title', async () => {
    const row = rowOf('Q2');
    const [slot, lead, title] = await Promise.all([
      left(row.locator('.os-table-slot')),
      left(row.locator('.lead-mark')),
      left(row.locator('.os-table-title-text')),
    ]);
    assert.ok(slot < lead && lead < title, `${slot} ${lead} ${title}`);
  });

  test('a branch has a disclosure button named for its title, a leaf has none', async () => {
    assert.equal(await page.getByRole('button', { name: 'Collapse Reports' }).count(), 1);
    assert.equal(await page.getByRole('button', { name: 'Expand Q1' }).count(), 1);
    assert.equal(await rowOf('Q2').getByRole('button').count(), 0);
  });

  test('a detail row carries its level and sits in the treegrid', async () => {
    const detail = page.locator('tr[data-detail]');
    assert.equal(await detail.getAttribute('aria-level'), '2');
    assert.equal(await detail.getAttribute('role'), 'row');
  });

  test('a detail row starts under the lead of the rows of its level', async () => {
    const pad = await page
      .locator('tr[data-detail] > td')
      .evaluate((el) => globalThis.getComputedStyle(el).paddingLeft);
    assert.equal(pad, '52px');
  });

  test('nothing in the tree table has a style attribute', async () => {
    assert.equal(await page.locator('#area [style]').count(), 0);
  });
});

describe('phone list', () => {
  before(async () => {
    await open();
    await page.setViewportSize({ width: 390, height: 700 });
    await page.locator('table').evaluate((el) => el.setAttribute('data-phone', 'list'));
  });
  after(() => page.setViewportSize({ width: 1000, height: 700 }));

  test('the indent and slot apply the same way in a list row', async () => {
    const [one, two, three] = await Promise.all([
      nameLeft('Reports'),
      nameLeft('Archive'),
      nameLeft('old.txt'),
    ]);
    assert.equal(two - one, 20);
    assert.equal(three - two, 20);
    assert.equal(await nameLeft('Q1'), await nameLeft('Q2'));
    const width = await rowOf('Q2')
      .locator('.os-table-slot')
      .evaluate((el) => el.getBoundingClientRect().width);
    assert.equal(width, 16);
  });
});

describe('behaviour', () => {
  before(open);

  test('a press on the disclosure calls onOpenChange once and selects nothing', async () => {
    await page.getByRole('button', { name: 'Expand Q1' }).click();
    assert.deepEqual(await opens(), [['Q1', true]]);
    assert.deepEqual(await picks(), []);
    assert.equal(await page.locator('tbody tr[aria-selected="true"]').count(), 0);
  });

  test('Right on a closed branch opens it', async () => {
    await open();
    await rowOf('Q1').focus();
    await page.keyboard.press('ArrowRight');
    assert.deepEqual(await opens(), [['Q1', true]]);
  });

  test('Right on an open branch moves to its first child', async () => {
    await open();
    await rowOf('Reports').focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await focused(), 'Archive');
    assert.deepEqual(await opens(), []);
  });

  test('Left on an open branch closes it', async () => {
    await open();
    await rowOf('Archive').focus();
    await page.keyboard.press('ArrowLeft');
    assert.deepEqual(await opens(), [['Archive', false]]);
  });

  test('Left on a child or a closed branch moves to the parent', async () => {
    await open();
    await rowOf('old.txt').focus();
    await page.keyboard.press('ArrowLeft');
    assert.equal(await focused(), 'Archive');
    await rowOf('Q1').focus();
    await page.keyboard.press('ArrowLeft');
    assert.equal(await focused(), 'Reports');
    assert.deepEqual(await opens(), []);
  });

  test('the selection keys still work', async () => {
    await open();
    await rowOf('Reports').focus();
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(), 'Archive');
    assert.deepEqual((await picks()).at(-1), ['Archive']);
  });
});

describe('without tree', () => {
  const rows = (props, titleProps) =>
    renderToStaticMarkup(
      h(
        Table,
        { 'aria-label': 'Files' },
        h(
          'tbody',
          null,
          h(TableRow, props, h(TableCell, null, h(TableTitle, titleProps, 'Reports'))),
        ),
      ),
    );

  test('level, open and lead change no markup', () => {
    const plain = rows({}, {});
    const given = rows({ level: 3, open: true, onOpenChange() {} }, { lead: h('b', null, '*') });
    assert.equal(given, plain);
    assert.doesNotMatch(plain, /role=|aria-level|aria-expanded|os-table-slot/);
  });

  test('a tree table has no style attribute in its markup', () => {
    const markup = renderToStaticMarkup(
      h(
        Table,
        { tree: true, 'aria-label': 'Files' },
        h(
          'tbody',
          null,
          h(
            TableRow,
            { level: 8, open: false },
            h(TableCell, null, h(TableTitle, null, 'Reports')),
          ),
        ),
      ),
    );
    assert.match(markup, /role="treegrid"/);
    assert.doesNotMatch(markup, /style=/);
  });
});
