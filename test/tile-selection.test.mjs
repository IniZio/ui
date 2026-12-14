import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, beforeEach, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { withStyles } from './support/styled-html.mjs';

// A tile grid given a selection keeps the selected tiles in the product's state, as a table does:
// a click picks one tile, Cmd or Ctrl adds or drops one, Shift picks a range. The tiles are one tab
// stop. Left and Right step in reading order, Up and Down move a row in the columns the grid shows
// now, Home and End go to the ends, and the selection follows. Shift extends it, Cmd or Ctrl moves
// focus alone, Space toggles, Cmd or Ctrl A selects every tile, Escape clears, and Enter or a double
// click opens the tile. Plain HTML gets the same from os.js.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const NAMES = Array.from({ length: 10 }, (_, i) => 'tile ' + i);
const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Tile, TileGrid, IconButton } from ${JSON.stringify(entry)};
const NAMES = ${JSON.stringify(NAMES)};
function Files() {
  const start = document.getElementById('root').dataset.initial;
  const [selected, setSelected] = useState(new Set(start ? start.split(',') : []));
  const [opened, setOpened] = useState('');
  return h('div', null,
    h('button', { id: 'before' }, 'Before'),
    h(TileGrid, { 'aria-label': 'Files', selection: {
      tiles: NAMES, selected, onSelectedChange: setSelected, onActivate: setOpened,
    } }, NAMES.map((name) =>
      h(Tile, { key: name, value: name, name, meta: 'v1',
        actions: name === 'tile 2' ? h(IconButton, { icon: 'dots', size: 'sm', label: 'Actions for ' + name }) : undefined }),
    )),
    h('output', { id: 'opened' }, opened),
    h('button', { id: 'after' }, 'After'),
  );
}
createRoot(document.getElementById('root')).render(h(Files));`;

const bundle = async () => {
  const virtual = '\0tile-selection-entry';
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'tile-selection-entry',
        resolveId: (source) => (source.endsWith('tile-selection-entry') ? virtual : null),
        load: (source) => (source === virtual ? SOURCE : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'tile-selection-entry', formats: ['iife'], name: 'Tiles', fileName: 'tiles' },
    },
  });
  return [out].flat()[0].output[0].code;
};

/** The same grid written as plain HTML, the third tile selected. */
const PLAIN = `<button id="before">Before</button>
<div class="os-tile-grid" role="grid" aria-multiselectable="true" aria-label="Files" data-selectable="">
<div class="os-tile-row" role="row">
${NAMES.map(
  (
    name,
    i,
  ) => `<div class="os-tile" role="gridcell" tabindex="${i === 2 ? 0 : -1}" aria-selected="${i === 2}"${i === 2 ? ' data-selected=""' : ''}>
<div class="os-tile-frame"></div>
<div class="os-tile-label"><span class="os-tile-text"><span class="os-tile-name">${name}</span><span class="os-tile-meta">v1</span></span></div></div>`,
).join('\n')}
</div>
</div>
<output id="opened"></output>
<button id="after">After</button>`;

let browser;
let page;
let script;
let behaviour;
before(async () => {
  script = await bundle();
  behaviour = await readFile(join(import.meta.dirname, '../dist/os.js'), 'utf8');
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } });
});
after(() => browser?.close());

// 900px holds four 200px columns: tiles 0 to 3, 4 to 7, then 8 and 9.
const SIZE = '<style>#root, #plain { width: 900px }</style>';

async function open(initial = '') {
  await page.setContent(
    withStyles(
      `<html><head>${SIZE}</head><body><div id="root" data-initial="${initial}"></div></body></html>`,
      css,
    ),
  );
  await page.addScriptTag({ content: script });
  await page.getByRole('grid').waitFor();
}

async function openPlain() {
  await page.setContent(
    withStyles(`<html><head>${SIZE}</head><body><div id="plain">${PLAIN}</div></body></html>`, css),
  );
  await page.addScriptTag({ content: behaviour });
  await page.evaluate(() =>
    globalThis.document.addEventListener('os-activate', (event) => {
      globalThis.document.getElementById('opened').textContent =
        event.target.querySelector('.os-tile-name').textContent;
    }),
  );
}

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
      : el?.getAttribute('aria-label') || el?.id || el?.tagName;
  });
const opened = () => page.locator('#opened').textContent();

describe('React', () => {
  beforeEach(() => open());

  test('the grid is a multi-select grid and each tile a cell that shows its selection', async () => {
    await open('tile 1');
    assert.equal(await page.getByRole('grid').getAttribute('aria-multiselectable'), 'true');
    assert.equal(await page.getByRole('gridcell').count(), 10);
    assert.deepEqual(await selected(), ['tile 1']);
    assert.equal(await tile('tile 1').getAttribute('data-selected'), '');
    assert.equal(await tile('tile 0').getAttribute('data-selected'), null);
  });

  test('a click selects one tile, Cmd or Ctrl adds or drops one, Shift selects a range', async () => {
    await tile('tile 1').click();
    assert.deepEqual(await selected(), ['tile 1']);
    assert.equal(await focused(), 'tile 1');
    await tile('tile 3').click({ modifiers: ['ControlOrMeta'] });
    assert.deepEqual(await selected(), ['tile 1', 'tile 3']);
    await tile('tile 1').click({ modifiers: ['ControlOrMeta'] });
    assert.deepEqual(await selected(), ['tile 3']);
    await tile('tile 3').click();
    await tile('tile 6').click({ modifiers: ['Shift'] });
    assert.deepEqual(await selected(), ['tile 3', 'tile 4', 'tile 5', 'tile 6']);
  });

  test('Shift click on a grid given a selection starts the range from the selected tile', async () => {
    await open('tile 3');
    await tile('tile 6').click({ modifiers: ['Shift'] });
    assert.deepEqual(await selected(), ['tile 3', 'tile 4', 'tile 5', 'tile 6']);
  });

  test('with several tiles selected up front, Shift click starts from the first in grid order', async () => {
    await open('tile 6,tile 3');
    await tile('tile 1').click({ modifiers: ['Shift'] });
    assert.deepEqual(await selected(), ['tile 1', 'tile 2', 'tile 3']);
  });

  test('Shift with an arrow on a grid given a selection extends from the selected tile', async () => {
    await open('tile 3');
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    assert.equal(await focused(), 'tile 3');
    await page.keyboard.press('Shift+ArrowRight');
    assert.deepEqual(await selected(), ['tile 3', 'tile 4']);
  });

  test('the tiles are one tab stop, on the selected tile', async () => {
    await open('tile 5');
    const stops = [];
    await page.locator('#before').focus();
    for (let i = 0; i < 3; i += 1) {
      await page.keyboard.press('Tab');
      stops.push(await focused());
    }
    assert.deepEqual(
      stops,
      ['tile 5', 'after', 'BODY'],
      'a tile button is not a stop: its menu opens from the tile',
    );
  });

  test('Left and Right step in reading order and stop at the ends, Home and End go to the ends', async () => {
    await tile('tile 0').click();
    await page.keyboard.press('ArrowLeft');
    assert.equal(await focused(), 'tile 0');
    await page.keyboard.press('ArrowRight');
    assert.equal(await focused(), 'tile 1');
    assert.deepEqual(await selected(), ['tile 1']);
    await page.keyboard.press('End');
    assert.equal(await focused(), 'tile 9');
    await page.keyboard.press('ArrowRight');
    assert.equal(await focused(), 'tile 9');
    await page.keyboard.press('Home');
    assert.equal(await focused(), 'tile 0');
    assert.deepEqual(await selected(), ['tile 0']);
  });

  test('Up and Down move one row in the columns shown, to the nearest tile on a short row', async () => {
    await tile('tile 2').click();
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(), 'tile 6');
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(), 'tile 9', 'the last row holds tiles 8 and 9 only');
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(), 'tile 9');
    await page.keyboard.press('ArrowUp');
    assert.equal(await focused(), 'tile 5');
    assert.deepEqual(await selected(), ['tile 5']);
  });

  test('the rows follow the width: a narrower grid moves Down by its own column count', async () => {
    await page.addStyleTag({ content: '#root { width: 400px }' });
    await tile('tile 0').click();
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(), 'tile 2');
  });

  test('Shift with an arrow extends the selection from the anchor', async () => {
    await tile('tile 1').click();
    await page.keyboard.press('Shift+ArrowRight');
    await page.keyboard.press('Shift+ArrowDown');
    assert.equal(await focused(), 'tile 6');
    assert.deepEqual(await selected(), [
      'tile 1',
      'tile 2',
      'tile 3',
      'tile 4',
      'tile 5',
      'tile 6',
    ]);
    await page.keyboard.press('Shift+ArrowUp');
    assert.deepEqual(await selected(), ['tile 1', 'tile 2']);
  });

  test('Cmd or Ctrl with an arrow moves focus alone, and Space toggles the focused tile', async () => {
    await tile('tile 0').click();
    await page.keyboard.press('ControlOrMeta+ArrowRight');
    await page.keyboard.press('ControlOrMeta+ArrowDown');
    assert.equal(await focused(), 'tile 5');
    assert.deepEqual(await selected(), ['tile 0']);
    await page.keyboard.press('Space');
    assert.deepEqual(await selected(), ['tile 0', 'tile 5']);
    await page.keyboard.press('Space');
    assert.deepEqual(await selected(), ['tile 0']);
  });

  test('Cmd or Ctrl A selects every tile and Escape clears them', async () => {
    await tile('tile 4').click();
    await page.keyboard.press('ControlOrMeta+a');
    assert.deepEqual(await selected(), NAMES);
    await page.keyboard.press('Escape');
    assert.deepEqual(await selected(), []);
    assert.equal(await focused(), 'tile 4', 'focus stays on the tile');
  });

  test('Enter and a double click open the tile', async () => {
    await tile('tile 3').click();
    await page.keyboard.press('Enter');
    assert.equal(await opened(), 'tile 3');
    await tile('tile 7').dblclick();
    assert.equal(await opened(), 'tile 7');
  });

  test('a button in a tile keeps the selection and its own keys', async () => {
    await tile('tile 0').click();
    await page.getByRole('button', { name: 'Actions for tile 2' }).click();
    assert.deepEqual(await selected(), ['tile 0']);
    await page.getByRole('button', { name: 'Actions for tile 2' }).focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await focused(), 'Actions for tile 2');
    assert.deepEqual(await selected(), ['tile 0']);
  });
});

describe('plain HTML', () => {
  beforeEach(() => openPlain());

  test('a click selects one tile, Cmd or Ctrl adds one, Shift selects a range, and the tab stop follows', async () => {
    await tile('tile 1').click();
    assert.deepEqual(await selected(), ['tile 1']);
    await tile('tile 3').click({ modifiers: ['ControlOrMeta'] });
    assert.deepEqual(await selected(), ['tile 1', 'tile 3']);
    await tile('tile 5').click({ modifiers: ['Shift'] });
    assert.deepEqual(await selected(), ['tile 3', 'tile 4', 'tile 5']);
    assert.deepEqual(
      await page.$$eval('[role="gridcell"][tabindex="0"]', (t) =>
        t.map((el) => el.textContent.trim()),
      ),
      ['tile 5v1'],
    );
  });

  test('Shift click and Shift with an arrow start from the tile the markup selected', async () => {
    await tile('tile 5').click({ modifiers: ['Shift'] });
    assert.deepEqual(await selected(), ['tile 2', 'tile 3', 'tile 4', 'tile 5']);
    await openPlain();
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+ArrowRight');
    assert.deepEqual(await selected(), ['tile 2', 'tile 3']);
  });

  test('the tiles are one tab stop, on the selected tile', async () => {
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    assert.equal(await focused(), 'tile 2');
    await page.keyboard.press('Tab');
    assert.equal(await focused(), 'after');
  });

  test('the arrows, Home and End move in the rows shown, and Shift extends', async () => {
    await tile('tile 2').click();
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(), 'tile 6');
    await page.keyboard.press('ArrowDown');
    assert.equal(await focused(), 'tile 9');
    await page.keyboard.press('ArrowLeft');
    assert.deepEqual(await selected(), ['tile 8']);
    await page.keyboard.press('Home');
    await page.keyboard.press('Shift+ArrowRight');
    assert.deepEqual(await selected(), ['tile 0', 'tile 1']);
    await page.keyboard.press('End');
    assert.equal(await focused(), 'tile 9');
  });

  test('Cmd or Ctrl moves focus alone, Space toggles, Cmd or Ctrl A selects all, Escape clears', async () => {
    await tile('tile 0').click();
    await page.keyboard.press('ControlOrMeta+ArrowRight');
    assert.deepEqual(await selected(), ['tile 0']);
    await page.keyboard.press('Space');
    assert.deepEqual(await selected(), ['tile 0', 'tile 1']);
    await page.keyboard.press('ControlOrMeta+a');
    assert.deepEqual(await selected(), NAMES);
    await page.keyboard.press('Escape');
    assert.deepEqual(await selected(), []);
  });

  test('Enter and a double click send os-activate from the tile', async () => {
    await tile('tile 3').click();
    await page.keyboard.press('Enter');
    assert.equal(await opened(), 'tile 3');
    await tile('tile 7').dblclick();
    assert.equal(await opened(), 'tile 7');
  });
});
