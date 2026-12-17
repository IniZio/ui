import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Byline, Table, TableCell, TableRow } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// A hug column that truncates stops at the xl width, 288px, and ends a longer line in an ellipsis.
// A hug column that does not truncate still grows with its content.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1400, height: 400 } });
});
after(() => browser?.close());

const LONG = 'Nightly regression across every supported browser, locale and screen size, then more';

const load = (cell, truncate) => {
  const table = h(
    Table,
    { 'aria-label': 'Runs' },
    h(
      'thead',
      null,
      h(
        'tr',
        null,
        h(TableCell, { header: true, width: 'hug', truncate }, 'By'),
        h(TableCell, { header: true }, 'Run'),
      ),
    ),
    h(
      'tbody',
      null,
      h(
        TableRow,
        null,
        h(TableCell, { width: 'hug', truncate }, cell),
        h(TableCell, null, 'Run 1505'),
      ),
    ),
  );
  return page.setContent(
    withStyles(
      '<html><body><div style="width:1200px">' +
        renderToStaticMarkup(table) +
        '</div></body></html>',
      css,
    ),
  );
};

const measure = () =>
  page
    .locator('tbody td')
    .first()
    .evaluate((el) => ({
      width: el.getBoundingClientRect().width,
      scroll: el.scrollWidth,
      client: el.clientWidth,
      overflow: globalThis.getComputedStyle(el).textOverflow,
    }));

test('a hug column that truncates stops at 288px and shows an ellipsis', async () => {
  await load(LONG, true);
  const cell = await measure();
  assert.equal(cell.width, 288);
  assert.equal(cell.overflow, 'ellipsis');
  assert.ok(cell.scroll > cell.client, 'the line is longer than the cell');
});

test('a hug column that truncates but fits its line keeps the line width', async () => {
  await load('Run 1505', true);
  const cell = await measure();
  assert.ok(cell.width < 150, cell.width + 'px');
});

test('a hug column without truncate grows past 288px with its content', async () => {
  await load(LONG, false);
  const cell = await measure();
  assert.ok(cell.width > 500, cell.width + 'px');
  assert.equal(cell.scroll, cell.client);
});

test('a Byline in a capped cell cuts its note and the cell adds no second ellipsis', async () => {
  await load(h(Byline, { name: 'Staff', note: LONG }), true);
  const cell = await measure();
  assert.equal(cell.width, 288);
  assert.equal(cell.scroll, cell.client, 'the cell has nothing left to cut');
  const parts = await page.evaluate(() => {
    const at = (selector) => {
      const el = globalThis.document.querySelector(selector);
      return { scroll: el.scrollWidth, client: el.clientWidth };
    };
    return { name: at('.os-byline-name'), note: at('.os-byline-note') };
  });
  assert.equal(parts.name.scroll, parts.name.client, 'the name is whole');
  assert.ok(parts.note.scroll > parts.note.client, 'the note is cut');
});
