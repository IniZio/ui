import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import process from 'node:process';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// A TileGrid whose selection has frame: a mouse drag draws a frame that selects every tile whose box
// it touches, in both directions, with Shift adding and Cmd or Ctrl toggling against the selection
// held at the press. Plain HTML marked data-frame-select does the same from os.js.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const NAMES = Array.from({ length: 12 }, (_, i) => 'tile ' + i);

const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { IconButton, Tile, TileGrid } from ${JSON.stringify(entry)};
const NAMES = ${JSON.stringify(NAMES)};
function Files() {
  const [selected, setSelected] = useState(new Set(['tile 11']));
  return h(TileGrid, { 'aria-label': 'Files', selection: {
    tiles: NAMES, selected, onSelectedChange: setSelected, frame: true,
  } }, NAMES.map((name) =>
    h(Tile, {
      key: name,
      value: name,
      name,
      meta: 'v1',
      href: '#open-' + name.slice(5),
      actions: h(IconButton, { icon: 'dots', size: 'sm', label: 'Actions for ' + name }),
    }),
  ));
}
createRoot(globalThis.document.getElementById('root')).render(h(Files));`;

const cellOf = (name, i) =>
  '<div class="os-tile" role="gridcell" tabindex="' +
  (i === 11 ? 0 : -1) +
  '" aria-selected="' +
  (i === 11) +
  '"' +
  (i === 11 ? ' data-selected=""' : '') +
  '><div class="os-tile-frame"></div>' +
  '<div class="os-tile-label"><span class="os-tile-text"><span class="os-tile-name">' +
  '<a class="os-tile-name-link" href="#open-' +
  i +
  '">' +
  name +
  '</a></span><span class="os-tile-meta">v1</span></span>' +
  '<span class="os-tile-actions"><button class="os-icon-button" type="button" tabindex="-1" aria-label="Actions for ' +
  name +
  '" data-size="sm"></button></span></div></div>';

const PLAIN =
  '<div class="os-tile-grid" role="grid" aria-multiselectable="true" aria-label="Files" data-selectable="" data-frame-select="">' +
  '<div class="os-tile-row" role="row">' +
  NAMES.map(cellOf).join('') +
  '</div></div>';

const HEAD = '<style>body { margin: 0; padding: 24px } #root, #plain { width: 900px }</style>';

let browser;
let page;
let script;
let behaviour;
before(async () => {
  script = await bundle(SOURCE);
  behaviour = await readFile(join(import.meta.dirname, '../dist/os.js'), 'utf8');
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1000, height: 900 } });
});
after(() => browser?.close());

async function openReact() {
  await page.goto('about:blank');
  await page.setContent(
    withStyles(`<html><head>${HEAD}</head><body><div id="root"></div></body></html>`, css),
  );
  await page.addScriptTag({ content: script });
  await page.getByRole('grid').waitFor();
}

async function openPlain() {
  await page.goto('about:blank');
  await page.setContent(
    withStyles(`<html><head>${HEAD}</head><body><div id="plain">${PLAIN}</div></body></html>`, css),
  );
  await page.addScriptTag({ content: behaviour });
}

const tile = (i) => page.locator('.os-tile').nth(i);
const selected = () =>
  page.$$eval('[role="gridcell"][aria-selected="true"]', (tiles) =>
    tiles.map((el) => el.querySelector('.os-tile-name').textContent),
  );
const frames = () => page.locator('.os-tile-selection-frame').count();

/** The middle of a tile's thumbnail frame. */
async function middle(i) {
  const box = await tile(i).locator('.os-tile-frame').boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

async function drag(from, to, keys = []) {
  for (const key of keys) await page.keyboard.down(key);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 4 });
  await page.mouse.up();
  for (const key of keys) await page.keyboard.up(key);
}

const MOD = process.platform === 'darwin' ? 'Meta' : 'Control';

for (const [rendering, open] of [
  ['React', openReact],
  ['plain HTML', openPlain],
]) {
  describe(rendering, () => {
    test('the grid lays four tiles a row, as the cases below assume', async () => {
      await open();
      const tops = await page.$$eval('.os-tile', (tiles) =>
        tiles.map((el) => Math.round(el.getBoundingClientRect().top)),
      );
      assert.equal(new Set(tops.slice(0, 4)).size, 1);
      assert.notEqual(tops[4], tops[3]);
    });

    test('a frame selects every tile whose box it touches, and no tile beside it', async () => {
      await open();
      await drag(await middle(0), await middle(5));
      assert.deepEqual(await selected(), ['tile 0', 'tile 1', 'tile 4', 'tile 5']);
      await drag(await middle(10), await middle(6));
      assert.deepEqual(await selected(), ['tile 6', 'tile 10']);
    });

    test('a frame in the gap between two columns selects neither', async () => {
      await open();
      const a = await tile(1).boundingBox();
      const b = await tile(2).boundingBox();
      const x = (a.x + a.width + b.x) / 2;
      await drag({ x: x - 2, y: a.y + 10 }, { x: x + 2, y: a.y + 60 });
      assert.deepEqual(await selected(), []);
    });

    test('Shift adds to the selection held at the press, and Cmd or Ctrl toggles against it', async () => {
      await open();
      await drag(await middle(0), await middle(1), ['Shift']);
      assert.deepEqual(await selected(), ['tile 0', 'tile 1', 'tile 11']);
      await drag(await middle(1), await middle(6), [MOD]);
      assert.deepEqual(await selected(), ['tile 0', 'tile 2', 'tile 5', 'tile 6', 'tile 11']);
      await drag(await middle(11), await middle(10), [MOD, 'Shift']);
      assert.deepEqual(await selected(), ['tile 0', 'tile 2', 'tile 5', 'tile 6', 'tile 10']);
    });

    test('the actions and the name link start no frame', async () => {
      await open();
      for (const part of [tile(2).getByRole('button'), tile(2).getByRole('link')]) {
        const box = await part.boundingBox();
        await page.mouse.move(box.x + 4, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.move(box.x + 4, box.y + 200, { steps: 4 });
        assert.equal(await frames(), 0);
        await page.mouse.up();
      }
      assert.deepEqual(await selected(), ['tile 11']);
    });

    test('after the release the tile under the pointer is the focus stop', async () => {
      await open();
      await drag(await middle(4), await middle(9));
      const stop = await page.$eval('.os-tile[tabindex="0"] .os-tile-name', (el) => el.textContent);
      assert.equal(stop, 'tile 9');
      const frame = await page.evaluate(
        () => globalThis.document.activeElement.querySelector('.os-tile-name')?.textContent,
      );
      assert.equal(frame, 'tile 9');
    });
  });
}
