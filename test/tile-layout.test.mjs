import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Icon, IconButton, Tile, TileGrid } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// A tile lines up on its thumbnail: a placeholder glyph sits in the middle of the frame, the name
// starts at the frame's edge, and the kind glyph and the menu button sit on the name's line. An item
// with no picture keeps the frame, with its glyph in the middle, so the grid keeps its rhythm. The
// selected tile is the soft fill alone, and the frame's corner runs concentric with the tile's.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const actions = (label) => h(IconButton, { icon: 'dots', size: 'sm', label });
const markup = renderToStaticMarkup(
  h(
    'body',
    null,
    h(
      'div',
      { style: { width: '900px' } },
      h(
        TileGrid,
        null,
        h(Tile, {
          'data-case': 'rest',
          thumbnail: h(Icon, { name: 'file-text' }),
          name: 'Rest',
          meta: 'v3 · 2h ago',
        }),
        h(Tile, {
          'data-case': 'selected',
          selected: true,
          thumbnail: h(Icon, { name: 'file-text' }),
          name: 'Selected',
          meta: 'v7',
        }),
        h(Tile, {
          'data-case': 'glyph',
          thumbnail: h(Icon, { name: 'file-text' }),
          glyph: h(Icon, { name: 'code' }),
          name: 'With a glyph and a menu',
          meta: 'v12 · 3 days ago',
          actions: actions('Actions for the glyph tile'),
        }),
        h(Tile, {
          'data-case': 'folder',
          glyph: h(Icon, { name: 'folder' }),
          name: 'Design reviews',
          meta: '14 items',
          actions: actions('Actions for Design reviews'),
        }),
      ),
    ),
  ),
);

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } });
  await page.setContent(
    withStyles(`<!doctype html><html data-scheme="light">${markup}</html>`, css),
  );
  await page.mouse.move(0, 0);
});
after(() => browser?.close());

/** Boxes of one tile's parts: the tile, its frame, the svg in the frame, the name's text line, the glyph by the name and the menu button. */
const parts = (name) =>
  page.locator(`[data-case="${name}"]`).evaluate((tile) => {
    const box = (el) => {
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return {
        x: b.x,
        y: b.y,
        w: b.width,
        h: b.height,
        cx: b.x + b.width / 2,
        cy: b.y + b.height / 2,
      };
    };
    const line = (el) => {
      const range = globalThis.document.createRange();
      range.selectNodeContents(el);
      return box(range);
    };
    const nameEl = [...tile.querySelectorAll('span')].find(
      (el) =>
        el.childNodes.length === 1 &&
        el.firstChild.nodeType === 3 &&
        el === tile.querySelector('[class*="name"]'),
    );
    const frame = tile.querySelector('[class*="frame"]');
    const label = frame?.nextElementSibling ?? tile.firstElementChild;
    const style = globalThis.getComputedStyle(tile);
    return {
      tile: box(tile),
      frame: box(frame),
      frameGlyph: box(frame?.querySelector('svg')),
      name: line(nameEl),
      glyph: box(label.querySelector('[class*="glyph"] svg')),
      button: box(tile.querySelector('button')),
      shadow: style.boxShadow,
      radius: parseFloat(style.borderTopLeftRadius),
      padding: parseFloat(style.paddingLeft),
      frameRadius: frame
        ? parseFloat(globalThis.getComputedStyle(frame).borderTopLeftRadius)
        : null,
    };
  });

const near = (a, b, what) => assert.ok(Math.abs(a - b) <= 0.5, `${what}: ${a} vs ${b}`);

test('a placeholder glyph sits in the middle of the frame at 32px', async () => {
  const p = await parts('rest');
  near(p.frameGlyph.cx, p.frame.cx, 'glyph centre x');
  near(p.frameGlyph.cy, p.frame.cy, 'glyph centre y');
  near(p.frameGlyph.w, 32, 'glyph size');
});

test('the name starts at the edge of the frame', async () => {
  const p = await parts('rest');
  near(p.name.x, p.frame.x, 'name x');
});

test('with a glyph, the glyph starts at the edge of the frame', async () => {
  const p = await parts('glyph');
  near(p.glyph.x, p.frame.x, 'glyph x');
});

test('the kind glyph and the menu button sit on the name line', async () => {
  const p = await parts('glyph');
  near(p.glyph.cy, p.name.cy, 'glyph centre');
  near(p.button.cy, p.name.cy, 'button centre');
  const folder = await parts('folder');
  near(folder.button.cy, folder.name.cy, 'folder button centre');
});

test('an item with no picture keeps the frame, its glyph in the middle at 32px', async () => {
  const [rest, folder] = [await parts('rest'), await parts('folder')];
  assert.ok(folder.frame, 'the folder tile has no frame');
  near(folder.frame.h, rest.frame.h, 'frame height');
  near(folder.tile.h, rest.tile.h, 'tile height');
  near(folder.frameGlyph.cx, folder.frame.cx, 'glyph centre x');
  near(folder.frameGlyph.cy, folder.frame.cy, 'glyph centre y');
  near(folder.frameGlyph.w, 32, 'glyph size');
  assert.equal(folder.glyph, null, 'the glyph shows by the name as well as in the frame');
  near(folder.name.x, folder.frame.x, 'name x');
});

test('a selected tile is the soft fill alone, with no ring', async () => {
  assert.equal((await parts('selected')).shadow, 'none');
});

test("the frame's corner runs concentric with the tile's", async () => {
  const p = await parts('rest');
  assert.equal(p.frameRadius + p.padding, p.radius);
});

// A phone shows two tiles a row, as Finder and Files do, not one near-empty frame per row. The grid
// holds its minimum tile width on a wide container and gives way to two columns on a narrow one.

const many = (label, density) =>
  h(
    TileGrid,
    { 'data-case': label, density },
    ...Array.from({ length: 6 }, (_, i) =>
      h(Tile, { key: i, thumbnail: h(Icon, { name: 'file-text' }), name: `Item ${i}`, meta: 'v1' }),
    ),
  );
const gridMarkup = renderToStaticMarkup(
  h(
    'body',
    { style: { margin: 0 } },
    h(
      'div',
      { 'data-case': 'wide', style: { width: '900px' } },
      many('wide-default'),
      many('wide-compact', 'compact'),
    ),
    h(
      'div',
      { 'data-case': 'phone', style: { padding: '0 16px' } },
      many('phone-default'),
      many('phone-compact', 'compact'),
    ),
  ),
);

/** Columns and tile widths of one grid at a viewport width. */
const columns = async (viewport, grid) => {
  const context = await browser.newContext({ viewport: { width: viewport, height: 900 } });
  try {
    const p = await context.newPage();
    await p.setContent(
      withStyles(`<!doctype html><html data-scheme="light">${gridMarkup}</html>`, css),
    );
    return await p.locator(`[data-case="${grid}"]`).evaluate((el) => ({
      columns: globalThis.getComputedStyle(el).gridTemplateColumns.split(' ').length,
      tile: el.firstElementChild.getBoundingClientRect().width,
    }));
  } finally {
    await context.close();
  }
};

test('a 390px phone shows two tiles a row, however dense', async () => {
  const [def, compact] = [await columns(390, 'phone-default'), await columns(390, 'phone-compact')];
  assert.equal(def.columns, 2, 'default columns at 390');
  assert.ok(
    compact.columns >= 2 && compact.columns <= 3,
    `compact columns at 390: ${compact.columns}`,
  );
  assert.ok(def.tile < 200, `default tile at 390 is ${def.tile}px wide`);
});

test('a wide grid keeps its minimum tile width', async () => {
  const [def, compact] = [await columns(1280, 'wide-default'), await columns(1280, 'wide-compact')];
  assert.equal(def.columns, 4, 'default columns at 1280');
  assert.equal(compact.columns, 5, 'compact columns at 1280');
});
