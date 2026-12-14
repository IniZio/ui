import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  IconButton,
  Table,
  TableCell,
  TableRow,
  TableSelectAll,
  TableSelectCell,
  TableTitle,
} from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// In a table with selection the checkbox sits on the text line of its row and of the head, at
// either density. The row menu column is as wide as its button and the 4px after it, so a row has
// no blank column at its end while the menu hides. A selected row's fill has the row's rounded ends.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const ROWS = ['alpha', 'bravo', 'charlie'];
const table = (density) =>
  h(
    Table,
    {
      'aria-label': 'Files ' + (density ?? 'default'),
      'data-case': density ?? 'default',
      density,
      selection: { rows: ROWS, selected: new Set(['bravo']), onSelectedChange: () => {} },
    },
    h(
      'thead',
      null,
      h(
        'tr',
        null,
        h(TableSelectAll, { label: 'Select all files' }),
        h(TableCell, { header: true, width: 'fill' }, 'Name'),
        h(TableCell, { header: true, align: 'end', width: 'sm' }, 'Updated'),
        h(TableCell, { header: true, kind: 'actions' }, ''),
      ),
    ),
    h(
      'tbody',
      null,
      ROWS.map((name) =>
        h(
          TableRow,
          { key: name, value: name },
          h(TableSelectCell, { label: 'Select ' + name }),
          h(TableCell, null, name),
          h(TableCell, { kind: 'muted', align: 'end' }, '2h ago'),
          h(
            TableCell,
            { kind: 'actions' },
            h(IconButton, { icon: 'dots', label: 'Actions for ' + name, size: 'sm' }),
          ),
        ),
      ),
    ),
  );
const markup = renderToStaticMarkup(
  h('body', null, h('div', { style: { width: '720px' } }, table(undefined), table('compact'))),
);

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1000, height: 800 } });
  await page.setContent(
    withStyles(`<!doctype html><html data-scheme="light">${markup}</html>`, css),
  );
  await page.mouse.move(999, 799);
});
after(() => browser?.close());

/** For each row of a table, head first: the checkbox box's centre less the row's, and less the next cell's text line. */
const offsets = (name) =>
  page.locator(`[data-case="${name}"]`).evaluate((table) =>
    [...table.rows].map((tr) => {
      const centre = (b) => b.y + b.height / 2;
      const range = globalThis.document.createRange();
      range.selectNodeContents(tr.cells[1]);
      const box = tr.querySelector('input[type="checkbox"]').parentElement.getBoundingClientRect();
      return {
        row: centre(box) - centre(tr.getBoundingClientRect()),
        text: centre(box) - centre(range.getBoundingClientRect()),
      };
    }),
  );

for (const name of ['default', 'compact']) {
  test(`the checkbox sits on the text line of every row and the head, ${name}`, async () => {
    for (const [i, o] of (await offsets(name)).entries()) {
      assert.ok(Math.abs(o.row) <= 0.5, `row ${i}: ${o.row}px off the row centre`);
      assert.ok(Math.abs(o.text) <= 0.5, `row ${i}: ${o.text}px off the text line`);
    }
  });
}

test('the row menu column is as wide as its button and 4px after it', async () => {
  const widths = await page
    .locator('[data-case="default"] tbody tr')
    .first()
    .evaluate((tr) => ({
      cell: tr.cells[3].getBoundingClientRect().width,
      button: tr.querySelector('button').getBoundingClientRect().width,
      end:
        tr.getBoundingClientRect().right - tr.querySelector('button').getBoundingClientRect().right,
    }));
  assert.equal(widths.cell, widths.button + 4);
  assert.equal(widths.end, 4);
});

test("a selected row's fill has rounded ends", async () => {
  const row = await page
    .locator('[data-case="default"] tbody tr[aria-selected="true"]')
    .boundingBox();
  const pixel = async (x, y) => {
    const png = await page.screenshot({ clip: { x, y, width: 1, height: 1 } });
    return page.evaluate(
      async (src) => {
        const img = new globalThis.Image();
        img.src = src;
        await img.decode();
        const canvas = globalThis.document.createElement('canvas');
        canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        return [...ctx.getImageData(0, 0, 1, 1).data].join(',');
      },
      'data:image/png;base64,' + png.toString('base64'),
    );
  };
  const page0 = await pixel(row.x + row.width / 2, row.y - 6);
  const fill = await pixel(row.x + row.width / 2, row.y + row.height / 2);
  assert.notEqual(fill, page0, 'the selected row has no fill');
  for (const [x, y] of [
    [row.x, row.y],
    [row.x + row.width - 1, row.y],
    [row.x, row.y + row.height - 1],
    [row.x + row.width - 1, row.y + row.height - 1],
  ]) {
    assert.equal(await pixel(x, y), page0, `the corner at ${x},${y} is square`);
  }
});

test('on a phone, a list row checkbox sits on the title line', async () => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  const phone = await context.newPage();
  const list = renderToStaticMarkup(
    h(
      Table,
      {
        'aria-label': 'Files',
        phone: 'list',
        selection: { rows: ROWS, selected: new Set(['bravo']), onSelectedChange: () => {} },
      },
      h(
        'tbody',
        null,
        ROWS.map((name) =>
          h(
            TableRow,
            { key: name, value: name },
            h(TableSelectCell, { label: 'Select ' + name }),
            h(TableCell, { part: 'title' }, h(TableTitle, null, name)),
            h(TableCell, { part: 'meta' }, '2h ago'),
          ),
        ),
      ),
    ),
  );
  await phone.setContent(
    withStyles(
      `<!doctype html><html data-scheme="light"><head><meta name="viewport" content="width=device-width"></head><body>${list}</body></html>`,
      css,
    ),
  );
  const offsets = await phone.locator('tbody tr').evaluateAll((rows) =>
    rows.map((tr) => {
      const box = tr.querySelector('input[type="checkbox"]').parentElement.getBoundingClientRect();
      const title = tr.querySelector('[class*="title-text"]');
      const line = parseFloat(globalThis.getComputedStyle(title).lineHeight);
      return box.y + box.height / 2 - (title.getBoundingClientRect().y + line / 2);
    }),
  );
  await context.close();
  for (const [i, o] of offsets.entries())
    assert.ok(Math.abs(o) <= 0.5, `row ${i}: ${o}px off the title line`);
});
