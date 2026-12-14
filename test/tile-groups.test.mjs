import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// A browse screen groups its tiles under headers, and the groups are one selection: TileGroups holds
// it, and each TileGrid inside is a grid of its own group. The tiles of every group are one tab stop.
// The arrows cross from one grid into the next as if the groups were one grid: Down from a group's
// last row goes to the nearest column of the next group's first row, Up mirrors it, and Left and
// Right step on in reading order. Ranges, select all and the ends span every group.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const TODAY = Array.from({ length: 6 }, (_, i) => 'tile ' + i);
const EARLIER = Array.from({ length: 5 }, (_, i) => 'tile ' + (i + 6));
const NAMES = [...TODAY, ...EARLIER];
const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Tile, TileGrid, TileGroups } from ${JSON.stringify(entry)};
const GROUPS = ${JSON.stringify([
  ['Today', TODAY],
  ['Earlier', EARLIER],
])};
function Files() {
  const [selected, setSelected] = useState(new Set());
  return h('div', null,
    h('button', { id: 'before' }, 'Before'),
    h(TileGroups, { selection: { tiles: ${JSON.stringify(NAMES)}, selected, onSelectedChange: setSelected } },
      GROUPS.flatMap(([group, names]) => [
        h('h2', { key: group + ' head', id: group }, group),
        h(TileGrid, { key: group, 'aria-labelledby': group },
          names.map((name) => h(Tile, { key: name, value: name, name, meta: 'v1' }))),
      ]),
    ),
    h('button', { id: 'after' }, 'After'),
  );
}
createRoot(document.getElementById('root')).render(h(Files));`;

const cells = (names) =>
  names
    .map(
      (
        name,
      ) => `<div class="os-tile" role="gridcell" tabindex="${name === 'tile 0' ? 0 : -1}" aria-selected="false">
<div class="os-tile-frame"></div>
<div class="os-tile-label"><span class="os-tile-text"><span class="os-tile-name">${name}</span><span class="os-tile-meta">v1</span></span></div></div>`,
    )
    .join('\n');
const grid = (group, names) => `<h2 id="${group}">${group}</h2>
<div class="os-tile-grid" role="grid" aria-multiselectable="true" aria-labelledby="${group}" data-selectable="">
<div class="os-tile-row" role="row">
${cells(names)}
</div>
</div>`;

/** The same groups written as plain HTML. */
const PLAIN = `<button id="before">Before</button>
<div class="os-tile-groups" data-selectable="">
${grid('Today', TODAY)}
${grid('Earlier', EARLIER)}
</div>
<button id="after">After</button>`;

let browser;
let page;
let script;
let behaviour;
before(async () => {
  script = await bundle(SOURCE);
  behaviour = await readFile(join(import.meta.dirname, '../dist/os.js'), 'utf8');
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } });
});
after(() => browser?.close());

// 900px holds four 200px columns. Today holds tiles 0 to 3, then 4 and 5. Earlier holds tiles 6 to
// 9, then 10.
const SIZE = '<style>#root, #plain { width: 900px }</style>';

const tile = (name) => page.getByRole('gridcell', { name: new RegExp('^' + name + ' ') });
const selected = () =>
  page.$$eval('[role="gridcell"][aria-selected="true"]', (tiles) =>
    tiles.map((el) => el.querySelector('.os-tile-name').textContent),
  );
const focused = () =>
  page.evaluate(() => {
    const el = globalThis.document.activeElement;
    return el?.getAttribute('role') === 'gridcell'
      ? el.querySelector('.os-tile-name').textContent
      : el?.id || el?.tagName;
  });

for (const rendering of ['React', 'plain HTML']) {
  describe(rendering, () => {
    beforeEach(async () => {
      const body =
        rendering === 'React' ? '<div id="root"></div>' : `<div id="plain">${PLAIN}</div>`;
      await page.setContent(
        withStyles(`<html><head>${SIZE}</head><body>${body}</body></html>`, css),
      );
      await page.addScriptTag({ content: rendering === 'React' ? script : behaviour });
      await page.getByRole('grid').first().waitFor();
    });

    test('each group is a multi-select grid named by its header', async () => {
      assert.equal(await page.getByRole('grid').count(), 2);
      const today = page.getByRole('grid', { name: 'Today' });
      assert.equal(await today.getAttribute('aria-multiselectable'), 'true');
      assert.equal(await today.getByRole('gridcell').count(), 6);
      assert.equal(
        await page.getByRole('grid', { name: 'Earlier' }).getByRole('gridcell').count(),
        5,
      );
    });

    test('the tiles of every group are one tab stop', async () => {
      await page.locator('#before').focus();
      await page.keyboard.press('Tab');
      assert.equal(await focused(), 'tile 0');
      await page.keyboard.press('Tab');
      assert.equal(await focused(), 'after');
    });

    test('Down from the last row goes to the nearest column of the next group, and Up comes back', async () => {
      await tile('tile 5').click();
      await page.keyboard.press('ArrowDown');
      assert.equal(await focused(), 'tile 7');
      assert.deepEqual(await selected(), ['tile 7']);
      await page.keyboard.press('ArrowUp');
      assert.equal(await focused(), 'tile 5');
      await tile('tile 3').click();
      await page.keyboard.press('ArrowDown');
      assert.equal(await focused(), 'tile 5', 'the short row takes the nearest column');
      await tile('tile 8').click();
      await page.keyboard.press('ArrowUp');
      assert.equal(await focused(), 'tile 5', 'up into a short row takes the nearest column');
      await page.keyboard.press('ArrowUp');
      assert.equal(await focused(), 'tile 1');
      await tile('tile 6').click();
      await page.keyboard.press('ArrowUp');
      assert.equal(await focused(), 'tile 4');
    });

    test('Left and Right step across the groups in reading order', async () => {
      await tile('tile 5').click();
      await page.keyboard.press('ArrowRight');
      assert.equal(await focused(), 'tile 6');
      await page.keyboard.press('ArrowLeft');
      assert.equal(await focused(), 'tile 5');
    });

    test('a range, select all and the ends span every group', async () => {
      await tile('tile 4').click();
      await tile('tile 7').click({ modifiers: ['Shift'] });
      assert.deepEqual(await selected(), ['tile 4', 'tile 5', 'tile 6', 'tile 7']);
      await page.keyboard.press('Shift+ArrowDown');
      assert.deepEqual(await selected(), [
        'tile 4',
        'tile 5',
        'tile 6',
        'tile 7',
        'tile 8',
        'tile 9',
        'tile 10',
      ]);
      await page.keyboard.press('ControlOrMeta+a');
      assert.deepEqual(await selected(), NAMES);
      await page.keyboard.press('Home');
      assert.equal(await focused(), 'tile 0');
      await page.keyboard.press('End');
      assert.equal(await focused(), 'tile 10');
    });
  });
}
