import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tile, TileGrid } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
});
after(() => browser?.close());

// Five 200px columns and four 12px gaps fit from 1048px, so each width below shares 5 columns.
for (const width of [1052, 1053, 1055]) {
  test(
    'five columns in a ' + width + 'px grid have whole-pixel frames and labels on one line',
    async () => {
      const markup = renderToStaticMarkup(
        h(
          TileGrid,
          { style: { width: width + 'px' } },
          ...Array.from({ length: 5 }, (_, i) =>
            h(Tile, { key: i, name: 'Tile ' + i, meta: 'v1' }),
          ),
        ),
      );
      await page.setContent(withStyles('<html><body>' + markup + '</body></html>', css));
      const tiles = await page.locator('.os-tile').evaluateAll((els) =>
        els.map((el) => ({
          height: el.querySelector('.os-tile-frame').getBoundingClientRect().height,
          label: el.querySelector('.os-tile-name').getBoundingClientRect().top,
        })),
      );
      assert.equal(tiles.length, 5);
      assert.deepEqual(
        tiles.map((t) => Number.isInteger(t.height)),
        [true, true, true, true, true],
        'frame heights ' + tiles.map((t) => t.height),
      );
      assert.equal(
        new Set(tiles.map((t) => t.label)).size,
        1,
        'label tops ' + tiles.map((t) => t.label),
      );
    },
  );
}
