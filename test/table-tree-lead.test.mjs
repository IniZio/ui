import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Icon, Table, TableCell, TableRow, TableTitle, Thumb } from '@iniz/ui';
import { launch, open } from './support/styled-page.mjs';

// In a tree table every lead is one box as wide as a micro Thumb, so a bare glyph and a Thumb start the
// name at the same x at one level.

const glyph = (name) => h(Icon, { name });
const thumb = h(Thumb, { alt: '', fallback: glyph('file-text') });
const ROWS = [
  ['Reports', 1, true, glyph('folder')],
  ['site', 2, undefined, thumb],
  ['notes.md', 2, undefined, glyph('file-text')],
  ['Archive', 2, false, glyph('folder')],
  ['deck', 1, undefined, thumb],
];
const table = h(
  Table,
  { tree: true, 'aria-label': 'Files' },
  h(
    'tbody',
    null,
    ROWS.map(([name, level, isOpen, lead]) =>
      h(
        TableRow,
        { key: name, level, open: isOpen, onOpenChange: () => {} },
        h(TableCell, null, h(TableTitle, { lead }, name)),
      ),
    ),
  ),
);

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const measure = async (html, options) => {
  const page = await open(browser, html, options);
  const result = await page.evaluate(() => {
    const rows = [...globalThis.document.querySelectorAll('tbody tr')];
    return rows.map((tr) => ({
      level: Number(tr.getAttribute('aria-level')),
      name: tr.querySelector('.os-table-title-text').textContent,
      nameX: tr.querySelector('.os-table-title-text').getBoundingClientRect().left,
      leadWidth: tr.querySelector('.os-table-lead').getBoundingClientRect().width,
      thumbWidth: globalThis.document.querySelector('.os-thumb').getBoundingClientRect().width,
    }));
  });
  await page.context().close();
  return result;
};

const byLevel = (rows) => {
  const xs = new Map();
  for (const row of rows) xs.set(row.level, [...(xs.get(row.level) ?? []), row.nameX]);
  return xs;
};

test('names at one level share an x whether the lead is a glyph or a micro Thumb', async () => {
  const rows = await measure(renderToStaticMarkup(table));
  for (const [level, xs] of byLevel(rows)) {
    assert.equal(new Set(xs).size, 1, `level ${level}: ${xs}`);
  }
  assert.equal(byLevel(rows).get(2).length, 3);
});

test('every lead is as wide as the micro Thumb', async () => {
  const rows = await measure(renderToStaticMarkup(table));
  for (const row of rows) assert.equal(row.leadWidth, row.thumbWidth, row.name);
});

test('the same holds in a compact table and under a coarse pointer', async () => {
  const compact = renderToStaticMarkup(
    h(Table, { tree: true, density: 'compact', 'aria-label': 'Files' }, table.props.children),
  );
  for (const rows of [
    await measure(compact),
    await measure(renderToStaticMarkup(table), { touch: true }),
  ]) {
    for (const [level, xs] of byLevel(rows)) assert.equal(new Set(xs).size, 1, `level ${level}`);
    for (const row of rows) assert.equal(row.leadWidth, row.thumbWidth, row.name);
  }
});

test('the plain HTML form lines up the same way', async () => {
  const lead = (inner) => `<span class="os-table-lead">${inner}</span>`;
  const icon = '<svg class="os-icon" aria-hidden="true" data-glyph="folder"></svg>';
  const micro =
    '<span class="os-thumb" data-size="micro"><span class="os-thumb-fallback"></span></span>';
  const row = (name, inner) =>
    `<tr role="row" aria-level="1"><td><span class="os-table-title"><span class="os-table-tree-start"><span class="os-table-slot"></span>${lead(inner)}</span><span class="os-table-title-text">${name}</span></span></td></tr>`;
  const html = `<table class="os-table" role="treegrid" data-tree aria-label="Files"><tbody>${row('a', icon)}${row('b', micro)}</tbody></table>`;
  const rows = await measure(html);
  assert.equal(rows[0].nameX, rows[1].nameX);
  assert.equal(rows[0].leadWidth, rows[0].thumbWidth);
});
