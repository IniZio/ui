import AxeBuilder from '@axe-core/playwright';
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// A tile in a grid with selection keeps its actions button for the pointer, as a file browser's
// tile does, but the button is not a tab stop: the tiles are one stop, and the menu opens from the
// focused tile on Shift+F10 or the ContextMenu key, or on a right-click, when the product puts the
// tile in a ContextMenu. The grid is a grid of cells, so a button inside a tile is allowed there.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ContextMenu, IconButton, MenuItem, Tile, TileGrid } from ${JSON.stringify(entry)};
const NAMES = ['Brief', 'Wireframes', 'Retro'];
window.pressed = [];
function Files() {
  const [selected, setSelected] = useState(new Set());
  return h('main', null,
    h('h1', null, 'Files'),
    h(TileGrid, { 'aria-label': 'Files', selection: { tiles: NAMES, selected, onSelectedChange: setSelected } },
      NAMES.map((name) => h(ContextMenu, {
        key: name,
        target: h(Tile, { value: name, name, meta: 'v1',
          actions: h(IconButton, { icon: 'dots', size: 'sm', label: 'Actions for ' + name,
            onClick: () => window.pressed.push(name) }) }),
      }, h(MenuItem, null, 'Rename ' + name), h(MenuItem, null, 'Delete ' + name)))),
    h('button', { id: 'after' }, 'After'),
  );
}
createRoot(document.getElementById('root')).render(h(Files));`;

let browser;
let context;
let page;
let script;
before(async () => {
  script = await bundle(SOURCE);
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
beforeEach(async () => {
  await context?.close();
  context = await browser.newContext({
    reducedMotion: 'reduce',
    viewport: { width: 1024, height: 768 },
  });
  page = await context.newPage();
  await page.setContent(
    withStyles(
      '<html lang="en"><head><title>Files</title></head><body><div id="root"></div></body></html>',
      css,
    ),
  );
  await page.addScriptTag({ content: script });
  await page.getByRole('grid').waitFor();
});
after(() => browser?.close());

const tile = (name) => page.getByRole('gridcell', { name: new RegExp('^' + name + ' ') });
const focusedName = () =>
  page.evaluate(
    () => globalThis.document.activeElement?.querySelector('.os-tile-name')?.textContent,
  );

test('axe finds no control nested in a tile and no stray child in the grid', async () => {
  const { violations } = await new AxeBuilder({ page }).include('[role="grid"]').analyze();
  assert.deepEqual(
    violations.map((v) => v.id),
    [],
  );
});

test('the actions button is not a tab stop, and a click still reaches it without selecting', async () => {
  await tile('Brief').focus();
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => globalThis.document.activeElement?.id), 'after');
  assert.equal(
    await page.getByRole('button', { name: 'Actions for Wireframes' }).getAttribute('tabindex'),
    '-1',
  );
  await page.getByRole('button', { name: 'Actions for Wireframes' }).click();
  assert.deepEqual(await page.evaluate(() => globalThis.pressed), ['Wireframes']);
  assert.equal(await tile('Wireframes').getAttribute('aria-selected'), 'false');
});

for (const key of ['Shift+F10', 'ContextMenu']) {
  test(`${key} on the focused tile opens its menu, and Escape gives focus back to the tile`, async () => {
    await tile('Brief').click();
    await page.keyboard.press('ArrowRight');
    assert.equal(await focusedName(), 'Wireframes');
    await page.keyboard.press(key);
    await page.getByRole('menu').waitFor();
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction(
      () => globalThis.document.activeElement?.textContent === 'Rename Wireframes',
    );
    await page.keyboard.press('Escape');
    await page.getByRole('menu').waitFor({ state: 'hidden' });
    await page.waitForFunction(
      () => globalThis.document.activeElement?.getAttribute('role') === 'gridcell',
    );
    assert.equal(await focusedName(), 'Wireframes');
  });
}

test('a right-click on a tile opens its menu', async () => {
  await tile('Retro').click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Rename Retro' }).waitFor();
});
