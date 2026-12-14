import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// A ref the caller puts on a TableRow reaches the row, in a table with selection too, and the
// table keeps its own hold on the row, so the arrow keys still move focus along the rows.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Table, TableCell, TableRow } from ${JSON.stringify(entry)};
const ROWS = ['alpha', 'bravo', 'charlie'];
globalThis.refs = {};
function Files() {
  const [selected, setSelected] = useState(new Set());
  return h(Table, { 'aria-label': 'Files', selection: { rows: ROWS, selected, onSelectedChange: setSelected } },
    h('tbody', null, ROWS.map((name) =>
      h(TableRow, { key: name, value: name, ref: (el) => { globalThis.refs[name] = el; } },
        h(TableCell, null, name),
      ),
    )),
    h('tbody', null,
      h(TableRow, { ref: (el) => { globalThis.refs.plain = el; } }, h(TableCell, null, 'plain')),
    ),
  );
}
createRoot(document.getElementById('root')).render(h(Files));`;

let browser;
let page;
before(async () => {
  const script = await bundle(SOURCE);
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage();
  await page.setContent(withStyles('<html><body><div id="root"></div></body></html>', css));
  await page.addScriptTag({ content: script });
  await page.getByRole('table').waitFor();
});
after(() => browser?.close());

test('a ref on a selectable row and on a plain row receives its tr', async () => {
  const got = await page.evaluate(() =>
    Object.fromEntries(
      Object.entries(globalThis.refs).map(([name, el]) => [
        name,
        el?.tagName + ' ' + el?.textContent,
      ]),
    ),
  );
  assert.deepEqual(got, {
    alpha: 'TR alpha',
    bravo: 'TR bravo',
    charlie: 'TR charlie',
    plain: 'TR plain',
  });
});

test('with a caller ref the arrow keys still move focus along the rows', async () => {
  await page.getByRole('cell', { name: 'alpha', exact: true }).click();
  await page.keyboard.press('ArrowDown');
  const focused = await page.evaluate(() => globalThis.document.activeElement?.textContent);
  assert.equal(focused, 'bravo');
});
