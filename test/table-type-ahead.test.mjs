import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import process from 'node:process';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';
import { defineTypeAhead, ITEMS, typeKeys } from './support/type-ahead-cases.mjs';

// Typing a name on a focused row of a Table with selection jumps to the next row whose title starts
// with it. The cases are the contract in support/type-ahead-cases.mjs, run on a grouped table in React
// and in plain HTML marked data-selectable; the rest are the table's own: group headers are not rows.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const GROUPS = [
  ['Reports', ITEMS.slice(0, 4)],
  ['Rest', ITEMS.slice(4)],
];

const SOURCE = `import { createElement as h, Fragment, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { GroupHeader, Table, TableCell, TableRow, TableSelectAll, TableSelectCell, TableTitle } from ${JSON.stringify(entry)};
const GROUPS = ${JSON.stringify(GROUPS)};
const NAMES = GROUPS.flatMap(([, names]) => names);
globalThis.picks = [];
function Files() {
  const [selected, setSelected] = useState(new Set(['Budget']));
  const onSelectedChange = (next) => {
    globalThis.picks.push([...next]);
    setSelected(next);
  };
  return h('div', { id: 'area' },
    h(Table, { 'aria-label': 'Files', selection: { rows: NAMES, selected, onSelectedChange } },
      h('thead', null, h('tr', null,
        h(TableSelectAll, { label: 'Select all files' }),
        h(TableCell, { header: true }, 'Name'),
        h(TableCell, { header: true }, 'Size'),
        h(TableCell, { header: true, kind: 'actions' }, 'Actions'),
      )),
      GROUPS.map(([group, names]) => h('tbody', { key: group },
        h(GroupHeader, { as: 'row', colSpan: 4, name: group, count: names.length, expanded: true, controls: 'none' }),
        names.map((name) => h(TableRow, {
          key: name,
          value: name,
          textValue: name === 'Archive' ? 'omega' : undefined,
          onKeyDown: (event) => { if (event.key === 'k') event.preventDefault(); },
        },
          h(TableSelectCell, { label: 'Select ' + name }),
          h(TableCell, null, h(TableTitle, null, name === 'Archive' ? h('em', null, 'Ω Archive') : name === 'Roadmap' ? '  Roadmap' : name)),
          h(TableCell, null, 'Some text 12 KB'),
          h(TableCell, { kind: 'actions' },
            h('button', { type: 'button' }, 'More'),
            name === 'Budget' ? h('input', { 'aria-label': 'Rename' }) : null),
        )),
      )),
    ),
  );
}
createRoot(globalThis.document.getElementById('root')).render(h(Files));`;

const rowOf = (name, i) =>
  '<tr data-interactive="" tabindex="' +
  (i === 0 ? 0 : -1) +
  '"' +
  (name === 'Archive' ? ' data-text-value="omega"' : '') +
  (i === 0 ? ' aria-selected="true" data-selected=""' : '') +
  '><td data-kind="select"><label class="os-checkbox"><span class="os-checkbox-box">' +
  '<input class="os-checkbox-input" type="checkbox" aria-label="Select ' +
  name +
  '" data-select-row' +
  (i === 0 ? ' checked' : '') +
  '></span></label></td><td><span class="os-table-title"><span class="os-table-title-text">' +
  (name === 'Archive' ? '<em>Ω Archive</em>' : name === 'Roadmap' ? '  Roadmap' : name) +
  '</span></span></td><td>Some text 12 KB</td><td data-kind="actions"><button type="button">More</button>' +
  (name === 'Budget' ? '<input aria-label="Rename">' : '') +
  '</td></tr>';

let at = 0;
const PLAIN =
  '<div id="area"><table class="os-table" aria-label="Files" data-selectable="">' +
  '<thead><tr><th scope="col" data-kind="select"><label class="os-checkbox"><span class="os-checkbox-box">' +
  '<input class="os-checkbox-input" type="checkbox" aria-label="Select all files" data-select-all></span></label></th>' +
  '<th scope="col">Name</th><th scope="col">Size</th><th scope="col" data-kind="actions">Actions</th></tr></thead>' +
  GROUPS.map(
    ([group, names]) =>
      '<tbody><tr><th colspan="4">' +
      group +
      '</th></tr>' +
      names.map((name) => rowOf(name, at++)).join('') +
      '</tbody>',
  ).join('') +
  '</table></div>';

const HEAD =
  '<style>body { margin: 0 } #area { width: 720px; height: 220px; overflow: auto }</style>';

let browser;
let page;
let script;
let behaviour;
before(async () => {
  script = await bundle(SOURCE);
  behaviour = await readFile(join(import.meta.dirname, '../dist/os.js'), 'utf8');
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
});
after(() => browser?.close());

async function show(body) {
  await page.goto('about:blank');
  await page.setContent(withStyles(`<html><head>${HEAD}</head><body>${body}</body></html>`, css));
}

async function openReact() {
  await show('<div id="root"></div>');
  await page.addScriptTag({ content: script });
  await page.getByRole('table').waitFor();
  await page.locator('tbody tr[tabindex="0"]').focus();
}

async function openPlain() {
  await show(PLAIN);
  await page.addScriptTag({ content: behaviour });
  await page.evaluate(() => {
    globalThis.document.querySelectorAll('tbody').forEach((body) =>
      body.addEventListener('keydown', (event) => {
        if (event.key === 'k') event.preventDefault();
      }),
    );
  });
  await page.locator('tbody tr[tabindex="0"]').focus();
}

const name = (row) =>
  row.querySelector('.os-table-title-text').textContent.trim().replace(/^Ω /, '');
const selected = () =>
  page.$$eval(
    'tbody tr[aria-selected="true"]',
    (rows, source) => {
      const read = new Function('row', 'return (' + source + ')(row)');
      return rows.map(read);
    },
    name.toString(),
  );
const focused = () =>
  page.evaluate((source) => {
    const read = new Function('row', 'return (' + source + ')(row)');
    const row = globalThis.document.activeElement.closest('tbody tr');
    return row?.querySelector('.os-table-title-text') ? read(row) : undefined;
  }, name.toString());
const picks = () => page.evaluate(() => globalThis.picks);

const fixture = (rendering, open) => ({
  rendering,
  open,
  selected,
  focused,
  picks: rendering === 'React' ? picks : async () => undefined,
  press: (title) =>
    page.locator('tbody tr').filter({ hasText: title }).locator('td').nth(2).click(),
  inside: (kind) =>
    page
      .locator('tbody tr')
      .filter({ hasText: 'Budget' })
      .locator(kind === 'button' ? 'button' : 'input[aria-label="Rename"]')
      .focus(),
});

defineTypeAhead('Table', () => page, [
  fixture('React', openReact),
  fixture('plain HTML', openPlain),
]);

for (const [rendering, open] of [
  ['React', openReact],
  ['plain HTML', openPlain],
]) {
  describe('Table groups: ' + rendering, () => {
    test('a group header is not a row, so a wrap lands on the first row that matches', async () => {
      await open();
      await typeKeys(page, 'om');
      assert.deepEqual(await selected(), ['Archive']);
      await page.waitForTimeout(800);
      await typeKeys(page, 'r');
      assert.deepEqual(await selected(), ['readme.md']);
      assert.equal(await focused(), 'readme.md');
    });

    test('a row crosses groups', async () => {
      await open();
      await typeKeys(page, 'zeb');
      assert.deepEqual(await selected(), ['Zebra']);
    });
  });
}

describe('Table keys that keep their meaning', () => {
  test('Space with no word toggles the focused row, and Cmd or Ctrl A selects every row', async () => {
    await openReact();
    await page.keyboard.press('Space');
    assert.deepEqual(await selected(), []);
    await page.keyboard.press('Space');
    assert.deepEqual(await selected(), ['Budget']);
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+a' : 'Control+a');
    assert.equal((await selected()).length, ITEMS.length);
  });

  test('a word ended by a pause leaves Space to toggle again', async () => {
    await openReact();
    await typeKeys(page, 'r');
    await page.waitForTimeout(800);
    await page.keyboard.press('Space');
    assert.deepEqual(await selected(), []);
    await page.keyboard.press('Space');
    assert.deepEqual(await selected(), ['readme.md']);
  });
});
