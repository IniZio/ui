import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tile, TileGrid } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// A grid's size picks the column minimum and its density scales it, so a file browser keeps a
// person's S, M or L and still fits more tiles beside an open preview pane: compact is 0.8 of
// the size in use.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const CASES = [
  { size: undefined, density: 'default', min: 200 },
  { size: undefined, density: 'compact', min: 160 },
  { size: 'sm', density: 'default', min: 140 },
  { size: 'md', density: 'default', min: 200 },
  { size: 'lg', density: 'default', min: 268 },
  { size: 'sm', density: 'compact', min: 112 },
  { size: 'md', density: 'compact', min: 160 },
  { size: 'lg', density: 'compact', min: 214.4 },
];
const label = ({ size = 'none', density }) => size + '-' + density;
const markup = renderToStaticMarkup(
  h(
    'body',
    null,
    CASES.map((c) =>
      h(
        TileGrid,
        { key: label(c), 'data-case': label(c), size: c.size, density: c.density },
        h('span', {
          'data-probe': '',
          style: { position: 'absolute', width: 'var(--os-tile-min)' },
        }),
        h(Tile, { name: 'Item' }),
      ),
    ),
  ),
);

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.setContent(withStyles(`<html data-scheme="light">${markup}</html>`, css));
});
after(() => browser?.close());

test('size picks the column minimum and compact density is 0.8 of it', async () => {
  const read = await page.evaluate(() =>
    Object.fromEntries(
      [...globalThis.document.querySelectorAll('[data-case]')].map((grid) => [
        grid.dataset.case,
        grid.querySelector('[data-probe]').getBoundingClientRect().width,
      ]),
    ),
  );
  const tenth = (px) => Math.round(px * 10) / 10;
  assert.deepEqual(
    Object.fromEntries(CASES.map((c) => [label(c), tenth(read[label(c)])])),
    Object.fromEntries(CASES.map((c) => [label(c), c.min])),
  );
});
