import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Icon, Thumb, Tile, TileGrid } from '@iniz/ui';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// fit="contain" shows the whole picture, centred and never larger than its own size, for an image
// file. The default, cover, fills the box from the top, as before.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const solid = (width, height) =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      width +
      '" height="' +
      height +
      '"><rect width="' +
      width +
      '" height="' +
      height +
      '" fill="#ff0000"/></svg>',
  );
const SMALL = solid(32, 32);
const WIDE = solid(400, 100);

let browser;
let page;
let pixels;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  pixels = await browser.newPage();
});
after(() => browser?.close());

const load = async (html) => {
  await page.setContent(
    withStyles('<html data-scheme="light"><body>' + html + '</body></html>', css),
  );
  await page.waitForFunction(() =>
    [...globalThis.document.images].every((img) => img.complete && img.naturalWidth > 0),
  );
};
const show = (body, host = 'width:200px') =>
  load('<div id="host" style="' + host + '">' + renderToStaticMarkup(body) + '</div>');

const rect = (selector) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    });
const style = (selector, pseudo) =>
  page
    .locator(selector)
    .first()
    .evaluate((el, p) => {
      const own = globalThis.getComputedStyle(el, p);
      return {
        fit: own.objectFit,
        position: own.objectPosition,
        ground: own.backgroundColor,
        ring: own.boxShadow,
      };
    }, pseudo);

// The colour of the page at each point, read from a screenshot drawn onto a canvas.
const colours = async (points) => {
  const shot = (await page.screenshot()).toString('base64');
  return pixels.evaluate(
    async ({ shot, points }) => {
      const image = new globalThis.Image();
      image.src = 'data:image/png;base64,' + shot;
      await image.decode();
      const canvas = globalThis.document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0);
      return points.map(([x, y]) => [
        ...context.getImageData(Math.round(x), Math.round(y), 1, 1).data,
      ]);
    },
    { shot, points },
  );
};
const isRed = ([r, g, b]) => r > 200 && g < 60 && b < 60;
const centre = (box) => [box.x + box.width / 2, box.y + box.height / 2];

const thumb = (props) => h(Thumb, { alt: '', size: 'fill', ...props });

test('fit unset or cover covers the box, and renders no data-fit', async () => {
  for (const fit of [undefined, 'cover']) {
    await show(thumb({ src: WIDE, fit }));
    const img = await style('.os-thumb img');
    assert.equal(img.fit, 'cover', 'fit ' + fit);
    assert.equal(img.position, '50% 0%', 'fit ' + fit);
    assert.deepEqual(await rect('.os-thumb img'), await rect('.os-thumb'));
    assert.equal(
      await page.locator('.os-thumb').evaluate((el) => el.hasAttribute('data-fit')),
      false,
      'fit ' + fit,
    );
  }
});

test('contain draws the whole of a wide picture inside the box, nothing cropped', async () => {
  await show(thumb({ src: WIDE, fit: 'contain' }));
  const img = await style('.os-thumb img');
  assert.equal(img.fit, 'scale-down');
  assert.equal(img.position, '50% 50%');
  const box = await rect('.os-thumb');
  assert.deepEqual([box.width, box.height], [200, 125]);
  assert.deepEqual(await rect('.os-thumb img'), box);
  // 400 by 100 scales down to 200 by 50 and sits centred: 37.5px of well above and below.
  const [mid, left, right, above, below] = await colours([
    centre(box),
    [box.x + 4, box.y + 62],
    [box.x + 195, box.y + 62],
    [box.x + 100, box.y + 30],
    [box.x + 100, box.y + 95],
  ]);
  assert.ok(isRed(mid) && isRed(left) && isRed(right), 'the picture spans the whole width');
  assert.ok(!isRed(above) && !isRed(below), 'the rest of the box is the well');
});

test('contain draws a 32 by 32 picture at 32 by 32 CSS px, centred', async () => {
  await show(thumb({ src: SMALL, fit: 'contain' }));
  const box = await rect('.os-thumb');
  const [cx, cy] = centre(box);
  const inside = await colours([
    [cx, cy],
    [cx - 15, cy],
    [cx + 15, cy],
    [cx, cy - 15],
    [cx, cy + 15],
  ]);
  assert.ok(inside.every(isRed), 'red at the centre and 15px out');
  const outside = await colours([
    [cx - 20, cy],
    [cx + 20, cy],
    [cx, cy - 20],
    [cx, cy + 20],
  ]);
  assert.ok(!outside.some(isRed), 'no red 20px out');
  await show(thumb({ src: SMALL }));
  const [cover] = await colours([[box.x + 4, box.y + 4]]);
  assert.ok(isRed(cover), 'cover blows the same picture up to the whole box');
});

test('contain keeps the well and the ring, and the fallback is unchanged', async () => {
  await show(thumb({ src: SMALL }));
  const base = [await style('.os-thumb'), await style('.os-thumb', '::after')];
  await show(thumb({ src: SMALL, fit: 'contain' }));
  const contain = [await style('.os-thumb'), await style('.os-thumb', '::after')];
  assert.deepEqual(contain, base);
  assert.notEqual(contain[0].ground, 'rgba(0, 0, 0, 0)');
  assert.notEqual(contain[1].ring, 'none');
  const box = await rect('.os-thumb');
  const [corner] = await colours([[box.x + 6, box.y + 6]]);
  assert.ok(!isRed(corner), 'the well shows round a small picture');

  const mark = h('b', { id: 'fb' }, 'x');
  await show(thumb({ fit: 'contain', fallback: mark }));
  assert.equal(await page.locator('.os-thumb img').count(), 0);
  const fb = await rect('#fb');
  const own = await rect('.os-thumb');
  assert.deepEqual([own.width, own.height], [200, 125]);
  assert.ok(Math.abs(fb.x + fb.width / 2 - (own.x + own.width / 2)) <= 0.5, 'centred across');
  assert.ok(Math.abs(fb.y + fb.height / 2 - (own.y + own.height / 2)) <= 0.5, 'centred down');
});

test('a contain picture that fails to load gives way to the fallback', async () => {
  const code = await bundle(
    "import { createElement as h } from 'react';" +
      "import { createRoot } from 'react-dom/client';" +
      'import { Thumb } from ' +
      JSON.stringify(entry) +
      ';' +
      "createRoot(globalThis.document.getElementById('root')).render(" +
      "h(Thumb, { src: 'data:image/png;base64,AAAA', alt: '', size: 'fill', fit: 'contain', fallback: h('b', { id: 'fb' }, 'x') }));",
  );
  await page.setContent(
    withStyles('<html><body><div id="root" style="width:200px"></div></body></html>', css),
  );
  await page.addScriptTag({ content: code });
  await page.locator('#fb').waitFor();
  assert.equal(await page.locator('.os-thumb img').count(), 0);
  assert.equal((await rect('.os-thumb')).width, 200);
});

test('in a tile frame a contain Thumb fills the frame and shows the whole picture', async () => {
  await show(
    h(
      TileGrid,
      { size: 'md', style: { width: '836px' } },
      h(Tile, {
        name: 'Logo',
        thumbnail: thumb({ src: WIDE, fit: 'contain', fallback: h(Icon, { name: 'file-text' }) }),
      }),
    ),
    'width:900px',
  );
  const frame = await rect('.os-tile-frame');
  assert.deepEqual(await rect('.os-thumb'), frame);
  assert.deepEqual(await rect('.os-thumb img'), frame);
  assert.equal((await style('.os-thumb img')).fit, 'scale-down');
  // 400 by 100 scales to the frame's width, 184 by 46, centred.
  const [mid, left, above] = await colours([
    centre(frame),
    [frame.x + 6, frame.y + frame.height / 2],
    [frame.x + frame.width / 2, frame.y + 12],
  ]);
  assert.ok(isRed(mid) && isRed(left), 'the picture spans the frame');
  assert.ok(!isRed(above), 'the frame above it is the well');
});

test('plain HTML: data-fit="contain" on the root behaves the same', async () => {
  await load(
    '<div style="width:200px"><span class="os-thumb" data-size="fill" data-fit="contain">' +
      '<img class="os-thumb-image" src="' +
      SMALL +
      '" alt=""></span></div>',
  );
  assert.equal((await style('.os-thumb img')).fit, 'scale-down');
  const box = await rect('.os-thumb');
  assert.deepEqual(await rect('.os-thumb img'), box);
  const [cx, cy] = centre(box);
  const [mid, edge] = await colours([
    [cx, cy],
    [cx + 20, cy],
  ]);
  assert.ok(isRed(mid) && !isRed(edge), 'drawn at its own size, centred');
});
