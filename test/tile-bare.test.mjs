import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Icon, Thumb, Tile, TileGrid } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// A bare tile keeps the 16 by 10 box so rows line up, but draws no card: an item that is a container
// with no picture, such as a folder, shows a large glyph on the tile's own fill.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } });
});
after(() => browser?.close());

const folder = (name) =>
  h(Tile, { key: name, bare: true, glyph: h(Icon, { name: 'folder' }), name, meta: '3 items' });
const file = (name) =>
  h(Tile, {
    key: name,
    thumbnail: h(Thumb, { alt: '', size: 'fill', fallback: h(Icon, { name: 'file-text' }) }),
    glyph: h(Icon, { name: 'file-text' }),
    name,
    meta: 'v1',
  });

// Widths at which the columns are exactly the size's minimum: 200px holds a 184px frame.
const GRIDS = [
  { size: 'sm', width: 5 * 140 + 4 * 12 },
  { size: 'md', width: 4 * 200 + 3 * 12 },
  { size: 'lg', width: 3 * 268 + 2 * 12 },
];

const show = async (size, width, scheme = 'light') => {
  const markup = renderToStaticMarkup(
    h(TileGrid, { size, style: { width: width + 'px' } }, [
      folder('Design reviews'),
      file('Brief'),
      folder('Archive'),
    ]),
  );
  await page.setContent(
    withStyles('<html data-scheme="' + scheme + '"><body>' + markup + '</body></html>', css),
  );
};

const measure = () =>
  page.evaluate(() => {
    const doc = globalThis.document;
    const box = (el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    };
    return [...doc.querySelectorAll('.os-tile')].map((tile) => {
      const frame = tile.querySelector('.os-tile-frame');
      const style = globalThis.getComputedStyle(frame);
      return {
        bare: tile.hasAttribute('data-bare'),
        frame: box(frame),
        ground: style.backgroundColor,
        shadow: style.boxShadow,
        glyph: box(frame.querySelector(':scope > svg, .os-thumb .os-icon')),
        name: box(tile.querySelector('.os-tile-name')),
      };
    });
  });

for (const { size, width } of GRIDS) {
  test('a bare tile in a ' + size + ' grid keeps the 16 by 10 box and has no card', async () => {
    await show(size, width);
    const [bare, plain] = await measure();
    assert.equal(bare.bare, true);
    assert.equal(plain.bare, false);
    assert.deepEqual(
      [bare.frame.width, bare.frame.height],
      [plain.frame.width, plain.frame.height],
    );
    assert.equal(
      bare.frame.height,
      Math.round(bare.frame.height),
      'the height is not a whole pixel',
    );
    assert.ok(
      Math.abs(bare.frame.height - bare.frame.width / 1.6) <= 0.5,
      'not 16 by 10 to the pixel',
    );
    assert.equal(bare.ground, 'rgba(0, 0, 0, 0)');
    assert.equal(bare.shadow, 'none');
    assert.notEqual(plain.shadow, 'none');
  });

  test(
    'a bare tile in a ' + size + ' grid draws a glyph 56% of the box height, up to 64px, centred',
    async () => {
      await show(size, width);
      const [bare] = await measure();
      const want = Math.min(bare.frame.height * 0.56, 64);
      assert.ok(
        Math.abs(bare.glyph.width - want) <= 0.5,
        'drew ' + bare.glyph.width + ' want ' + want,
      );
      assert.ok(Math.abs(bare.glyph.height - want) <= 0.5);
      const across = bare.glyph.x + bare.glyph.width / 2 - (bare.frame.x + bare.frame.width / 2);
      const down = bare.glyph.y + bare.glyph.height / 2 - (bare.frame.y + bare.frame.height / 2);
      assert.ok(
        Math.abs(across) <= 0.5 && Math.abs(down) <= 0.5,
        'off centre ' + across + ', ' + down,
      );
    },
  );

  test('in a ' + size + ' grid the names of folder and file tiles sit on one line', async () => {
    await show(size, width);
    const tiles = await measure();
    assert.equal(new Set(tiles.map((tile) => tile.name.y)).size, 1);
  });
}

test('the glyph of a bare tile is capped at 64px and a small grid draws it smaller', async () => {
  const drawn = [];
  for (const { size, width } of GRIDS) {
    await show(size, width);
    drawn.push((await measure())[0].glyph.width);
  }
  assert.deepEqual(
    drawn.map((n) => Math.round(n * 10) / 10),
    [43.4, 64, 64],
  );
});

test('a file tile with no picture draws its Thumb glyph 15.5% of the frame in each grid', async () => {
  const drawn = [];
  for (const { size, width } of GRIDS) {
    await show(size, width);
    drawn.push((await measure())[1].glyph.width);
  }
  assert.deepEqual(
    drawn.map((n) => Math.round(n * 10) / 10),
    [20, 28.5, 39],
  );
});

test('a bare tile fills on hover and press and when selected, as a card tile does', async () => {
  const fills = async (scheme) => {
    await page.mouse.move(1200, 800);
    const markup = renderToStaticMarkup(
      h(TileGrid, { size: 'md', style: { width: '836px' } }, [
        h(Tile, { key: 'a', bare: true, glyph: h(Icon, { name: 'folder' }), name: 'Rest' }),
        h(Tile, {
          key: 'b',
          bare: true,
          glyph: h(Icon, { name: 'folder' }),
          name: 'Chosen',
          selected: true,
        }),
      ]),
    );
    await page.setContent(
      withStyles('<html data-scheme="' + scheme + '"><body>' + markup + '</body></html>', css),
    );
    const ground = (n) =>
      page
        .locator('.os-tile')
        .nth(n)
        .evaluate((el) => globalThis.getComputedStyle(el).backgroundColor);
    const rest = await ground(0);
    await page.locator('.os-tile').nth(0).hover();
    const hover = await ground(0);
    await page.mouse.down();
    const pressed = await ground(0);
    await page.mouse.up();
    return { rest, hover, pressed, selected: await ground(1) };
  };
  for (const scheme of ['light', 'dark']) {
    const got = await fills(scheme);
    assert.equal(got.rest, 'rgba(0, 0, 0, 0)');
    assert.notEqual(got.hover, got.rest, scheme + ' hover');
    assert.notEqual(got.pressed, got.hover, scheme + ' pressed');
    assert.notEqual(got.selected, got.rest, scheme + ' selected');
  }
});
