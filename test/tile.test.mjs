import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tile, TileGrid } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// A grid of tiles fits as many 200px columns as its own width holds (160px when compact), 12px
// apart. A tile frames its thumbnail, names it on one line over a muted meta line, and fills on
// hover and when selected.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const tiles = (n) =>
  Array.from({ length: n }, (_, i) =>
    h(Tile, {
      key: i,
      'data-case': 'tile-' + i,
      selected: i === 1,
      thumbnail: h('div', null, 'Preview'),
      name:
        i === 2 ? 'A very long artifact name that cannot fit on one line of a tile' : 'Report ' + i,
      meta: 'v3 · 2h ago',
    }),
  );
const markup = renderToStaticMarkup(
  h(
    'body',
    null,
    h('div', { id: 'wide' }, h(TileGrid, { 'data-case': 'wide' }, tiles(6))),
    h('div', { id: 'narrow' }, h(TileGrid, { 'data-case': 'narrow' }, tiles(3))),
    h(
      'div',
      { id: 'compact' },
      h(TileGrid, { 'data-case': 'compact', density: 'compact' }, tiles(6)),
    ),
  ),
);
const sizes = '<style>#wide, #compact { width: 900px } #narrow { width: 400px }</style>';

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({
    reducedMotion: 'reduce',
    viewport: { width: 1280, height: 2000 },
  });
  await page.setContent(
    withStyles(`<html data-scheme="light"><head>${sizes}</head>${markup}</html>`, css),
  );
});
after(() => browser?.close());

/** The colour a token resolves to in this page, read from a probe that paints it. */
const token = (name, property = 'backgroundColor') =>
  page.evaluate(
    ([name, property]) => {
      const probe = globalThis.document.createElement('div');
      const css = property === 'boxShadow' ? 'box-shadow' : 'background-color';
      probe.style.setProperty(css, `var(${name})`);
      globalThis.document.body.append(probe);
      const value = globalThis.getComputedStyle(probe)[property];
      probe.remove();
      return value;
    },
    [name, property],
  );

const columns = (grid) =>
  page.locator(`[data-case="${grid}"]`).evaluate((el) => {
    const tops = [...el.children].map((c) => Math.round(c.getBoundingClientRect().top));
    return tops.filter((t) => t === tops[0]).length;
  });

test('the grid fits as many 200px columns as its width holds, 12px apart, and never fewer than two', async () => {
  assert.equal(await columns('wide'), 4, '900px holds four 200px columns and three 12px gaps');
  assert.equal(
    await columns('narrow'),
    2,
    '400px holds two narrower columns, as Files does on a phone',
  );
});

test('a compact grid fits 160px columns', async () => {
  assert.equal(await columns('compact'), 5, '900px holds five 160px columns and four 12px gaps');
});

test('the thumbnail sits in a 16 by 10 frame with the framed shadow', async () => {
  const frame = await page
    .locator('[data-case="wide"] [data-case="tile-0"]')
    .getByText('Preview')
    .evaluate((el) => {
      const box = el.parentElement.getBoundingClientRect();
      return {
        ratio: box.width / box.height,
        shadow: globalThis.getComputedStyle(el.parentElement).boxShadow,
      };
    });
  assert.ok(Math.abs(frame.ratio - 1.6) < 0.02, 'ratio ' + frame.ratio);
  assert.equal(frame.shadow, await token('--os-shadow-framed', 'boxShadow'));
});

test('a long name stays on one line, cut short, over the meta line', async () => {
  const tile = page.locator('[data-case="wide"] [data-case="tile-2"]');
  const read = await tile.evaluate((el) => {
    const find = (text) => [...el.querySelectorAll('*')].find((c) => c.textContent === text);
    const name = find('A very long artifact name that cannot fit on one line of a tile');
    const meta = find('v3 · 2h ago');
    const style = globalThis.getComputedStyle(name);
    return {
      lines: Math.round(name.getBoundingClientRect().height / parseFloat(style.lineHeight)),
      cut: name.scrollWidth > name.clientWidth,
      below: meta.getBoundingClientRect().top >= name.getBoundingClientRect().bottom,
      nameColour: style.color,
      metaColour: globalThis.getComputedStyle(meta).color,
    };
  });
  assert.equal(read.lines, 1);
  assert.ok(read.cut, 'the name is not cut');
  assert.ok(read.below, 'the meta line is not under the name');
  assert.notEqual(read.metaColour, read.nameColour);
});

const fill = (n) =>
  page
    .locator(`[data-case="wide"] [data-case="tile-${n}"]`)
    .evaluate((el) => globalThis.getComputedStyle(el).backgroundColor);

test('a selected tile takes the selected fill and a rest tile none', async () => {
  await page.mouse.move(0, 0);
  assert.equal(await fill(1), await token('--os-selected'));
  assert.equal(await fill(0), 'rgba(0, 0, 0, 0)');
});

test('a hovered tile takes the hover fill, a selected one the selected hover fill', async () => {
  await page.locator('[data-case="wide"] [data-case="tile-0"]').hover();
  assert.equal(await fill(0), await token('--os-hover'));
  await page.locator('[data-case="wide"] [data-case="tile-1"]').hover();
  assert.equal(await fill(1), await token('--os-selected-hover'));
});
