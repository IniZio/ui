import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';
import { defineTypeAhead, ITEMS, typeKeys } from './support/type-ahead-cases.mjs';

// Typing a name on a focused tile of a TileGrid with selection jumps to the next tile whose name starts
// with it. The cases are the contract in support/type-ahead-cases.mjs, run on a TileGroups in React and
// in plain HTML marked data-selectable; the rest are the tiles' own: it crosses from one grid into the next.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const GROUPS = [
  ['Reports', ITEMS.slice(0, 4)],
  ['Rest', ITEMS.slice(4)],
];

const SOURCE = `import { createElement as h, Fragment, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { GroupHeader, IconButton, Tile, TileGrid, TileGroups } from ${JSON.stringify(entry)};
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
    h(TileGroups, { selection: { tiles: NAMES, selected, onSelectedChange } },
      GROUPS.map(([group, names], i) => h(Fragment, { key: group },
        h(GroupHeader, { name: group, count: names.length, expanded: true, controls: 'grid-' + i }),
        h(TileGrid, { id: 'grid-' + i, 'aria-label': group }, names.map((name) => h(Tile, {
          key: name,
          value: name,
          name: name === 'Archive' ? h('em', null, 'Ω Archive') : name === 'Roadmap' ? '  Roadmap' : name,
          textValue: name === 'Archive' ? 'omega' : undefined,
          meta: 'v1',
          onKeyDown: (event) => { if (event.key === 'k') event.preventDefault(); },
          actions: h(Fragment, null,
            h(IconButton, { icon: 'dots', size: 'sm', label: 'Actions for ' + name }),
            name === 'Budget' ? h('input', { 'aria-label': 'Rename' }) : null),
        }))),
      )),
    ),
  );
}
createRoot(globalThis.document.getElementById('root')).render(h(Files));`;

const tileOf = (name, i) =>
  '<div class="os-tile" role="gridcell" tabindex="' +
  (i === 0 ? 0 : -1) +
  '" aria-selected="' +
  (i === 0) +
  '"' +
  (name === 'Archive' ? ' data-text-value="omega"' : '') +
  (i === 0 ? ' data-selected=""' : '') +
  '><div class="os-tile-frame"></div><div class="os-tile-label"><span class="os-tile-text"><span class="os-tile-name">' +
  (name === 'Archive' ? '<em>Ω Archive</em>' : name === 'Roadmap' ? '  Roadmap' : name) +
  '</span><span class="os-tile-meta">v1</span></span><span class="os-tile-actions">' +
  '<button class="os-icon-button" type="button" tabindex="-1" aria-label="Actions for ' +
  name +
  '" data-size="sm"></button>' +
  (name === 'Budget' ? '<input aria-label="Rename">' : '') +
  '</span></div></div>';

let at = 0;
const PLAIN =
  '<div id="area"><div class="os-tile-groups" data-selectable="">' +
  GROUPS.map(
    ([group, names]) =>
      '<h3>' +
      group +
      '</h3><div role="grid" aria-multiselectable="true" aria-label="' +
      group +
      '" class="os-tile-grid" data-selectable=""><div role="row" class="os-tile-row">' +
      names.map((name) => tileOf(name, at++)).join('') +
      '</div></div>',
  ).join('') +
  '</div></div>';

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
  await page.getByRole('grid').first().waitFor();
  await page.locator('.os-tile[tabindex="0"]').focus();
}

async function openPlain() {
  await show(PLAIN);
  await page.addScriptTag({ content: behaviour });
  await page.evaluate(() => {
    globalThis.document.querySelector('.os-tile-groups').addEventListener('keydown', (event) => {
      if (event.key === 'k') event.preventDefault();
    });
  });
  await page.locator('.os-tile[tabindex="0"]').focus();
}

const name = (tile) => tile.querySelector('.os-tile-name').textContent.trim().replace(/^Ω /, '');
const selected = () =>
  page.$$eval(
    '[role="gridcell"][aria-selected="true"]',
    (tiles, source) => {
      const read = new Function('tile', 'return (' + source + ')(tile)');
      return tiles.map(read);
    },
    name.toString(),
  );
const focused = () =>
  page.evaluate((source) => {
    const read = new Function('tile', 'return (' + source + ')(tile)');
    const tile = globalThis.document.activeElement.closest('.os-tile');
    return tile ? read(tile) : undefined;
  }, name.toString());
const picks = () => page.evaluate(() => globalThis.picks);

const fixture = (rendering, open) => ({
  rendering,
  open,
  selected,
  focused,
  picks: rendering === 'React' ? picks : async () => undefined,
  press: (title) =>
    page.locator('.os-tile').filter({ hasText: title }).locator('.os-tile-frame').click(),
  inside: (kind) =>
    page
      .locator('.os-tile')
      .filter({ hasText: 'Budget' })
      .locator(kind === 'button' ? 'button' : 'input[aria-label="Rename"]')
      .focus(),
});

defineTypeAhead('Tile', () => page, [
  fixture('React', openReact),
  fixture('plain HTML', openPlain),
]);

for (const [rendering, open] of [
  ['React', openReact],
  ['plain HTML', openPlain],
]) {
  describe('Tile groups: ' + rendering, () => {
    test('a group header is not a tile, and a word crosses from one grid into the next', async () => {
      await open();
      await typeKeys(page, 'zeb');
      assert.deepEqual(await selected(), ['Zebra']);
      await page.waitForTimeout(800);
      await typeKeys(page, 'b');
      assert.deepEqual(await selected(), ['Budget']);
      assert.equal(await focused(), 'Budget');
    });

    test('the tile is the tab stop afterwards', async () => {
      await open();
      await typeKeys(page, 'zeb');
      assert.equal(await page.locator('.os-tile[tabindex="0"]').count(), 1);
      assert.equal(await page.evaluate(() => globalThis.document.activeElement.tabIndex), 0);
    });
  });
}

describe('Tile keys that keep their meaning', () => {
  test('Space with no word toggles the focused tile, and Escape clears the selection', async () => {
    await openReact();
    await page.keyboard.press('Space');
    assert.deepEqual(await selected(), []);
    await page.keyboard.press('Space');
    assert.deepEqual(await selected(), ['Budget']);
    await page.keyboard.press('Escape');
    assert.deepEqual(await selected(), []);
  });
});
