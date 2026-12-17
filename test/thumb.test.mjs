import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Icon, Table, TableCell, TableRow, Thumb, ThumbMosaic, Tile, TileGrid } from '@iniz/ui';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// A Thumb is a small picture of a page: micro at the start of a row, fill in a tile. It shows its
// fallback in the same box when it has no picture or the picture fails. ThumbMosaic is a folder tile's
// 2 by 2 of pictures.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const PIC =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="80"><rect width="40" height="80" fill="#888"/></svg>',
  );

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
});
after(() => browser?.close());

const show = async (body, { scheme = 'light', host = '' } = {}) => {
  const markup = renderToStaticMarkup(body);
  await page.setContent(
    withStyles(
      '<html data-scheme="' +
        scheme +
        '"><body><div id="host" style="' +
        host +
        '">' +
        markup +
        '</div></body></html>',
      css,
    ),
  );
};
const rect = (selector) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height, right: r.right, bottom: r.bottom };
    });

test('micro is 24 by 16 in a 36px row and 21 by 14 in a 28px row', async () => {
  for (const [row, width, height] of [
    [36, 24, 16],
    [28, 21, 14],
  ]) {
    await show(h(Thumb, { src: PIC, alt: '', size: 'micro' }), {
      host: '--os-h-row:' + row + 'px',
    });
    const box = await rect('.os-thumb');
    assert.deepEqual([box.width, box.height], [width, height], 'row ' + row);
  }
});

test('the picture covers from its top, loads lazily and the box has a 2px radius', async () => {
  await show(h(Thumb, { src: PIC, alt: 'Brief', size: 'micro' }));
  const style = await page.locator('.os-thumb img').evaluate((img) => {
    const root = globalThis.getComputedStyle(img.parentElement);
    const own = globalThis.getComputedStyle(img);
    return {
      fit: own.objectFit,
      position: own.objectPosition,
      loading: img.loading,
      decoding: img.decoding,
      alt: img.alt,
      radius: root.borderTopLeftRadius,
    };
  });
  assert.deepEqual(style, {
    fit: 'cover',
    position: '50% 0%',
    loading: 'lazy',
    decoding: 'async',
    alt: 'Brief',
    radius: '2px',
  });
});

test('fill takes its container width at 16 by 10', async () => {
  await show(h(Thumb, { src: PIC, alt: '', size: 'fill' }), { host: 'width:320px' });
  const box = await rect('.os-thumb');
  assert.deepEqual([box.width, box.height], [320, 200]);
});

test('with no src the fallback shows in the same box and no image loads', async () => {
  await show(h(Thumb, { alt: '', size: 'micro', fallback: h('b', { id: 'fb' }, 'x') }));
  assert.equal(await page.locator('.os-thumb img').count(), 0);
  const box = await rect('.os-thumb');
  const fb = await rect('#fb');
  assert.deepEqual([box.width, box.height], [24, 16]);
  assert.ok(Math.abs(fb.x + fb.width / 2 - (box.x + box.width / 2)) <= 0.5, 'centred across');
  assert.ok(Math.abs(fb.y + fb.height / 2 - (box.y + box.height / 2)) <= 0.5, 'centred down');
});

test('a picture that fails to load gives way to the fallback in the same box', async () => {
  const code = await bundle(
    "import { createElement as h } from 'react';" +
      "import { createRoot } from 'react-dom/client';" +
      'import { Thumb } from ' +
      JSON.stringify(entry) +
      ';' +
      "createRoot(globalThis.document.getElementById('root')).render(" +
      "h(Thumb, { src: 'data:image/png;base64,AAAA', alt: '', size: 'micro', fallback: h('b', { id: 'fb' }, 'x') }));",
  );
  await page.setContent(withStyles('<html><body><div id="root"></div></body></html>', css));
  await page.addScriptTag({ content: code });
  await page.locator('#fb').waitFor();
  assert.equal(await page.locator('.os-thumb img').count(), 0);
  assert.equal((await rect('.os-thumb')).width, 24);
});

test('in the dark scheme a picture is dimmed by a scrim, in light it is not', async () => {
  const dim = async (scheme) => {
    await show(h(Thumb, { src: PIC, alt: '', size: 'fill' }), { scheme, host: 'width:200px' });
    return page
      .locator('.os-thumb')
      .evaluate((el) => globalThis.getComputedStyle(el, '::after').backgroundColor);
  };
  assert.match(await dim('light'), /^rgba\(0, 0, 0, 0\)$|^transparent$/);
  const dark = await dim('dark');
  assert.doesNotMatch(dark, /^rgba\(0, 0, 0, 0\)$|^transparent$/);
});

const cells = async (props) => {
  await show(h(ThumbMosaic, props), { host: 'width:320px' });
  return page.locator('.os-thumb-mosaic').evaluate((el) => {
    const own = el.getBoundingClientRect();
    return {
      box: [own.width, own.height],
      ground: globalThis.getComputedStyle(el).backgroundColor,
      cells: [...el.querySelectorAll('img')].map((img) => {
        const r = img.getBoundingClientRect();
        return [r.x - own.x, r.y - own.y, r.width, r.height].map((n) => Math.round(n * 10) / 10);
      }),
    };
  });
};
const item = (n) => Array.from({ length: n }, (_, i) => ({ src: PIC, alt: 'Page ' + (i + 1) }));

test('a mosaic of four is a 2 by 2 with 1px gaps at 16 by 10', async () => {
  const m = await cells({ items: item(5) });
  assert.deepEqual(m.box, [320, 200]);
  assert.deepEqual(m.cells, [
    [0, 0, 159.5, 99.5],
    [160.5, 0, 159.5, 99.5],
    [0, 100.5, 159.5, 99.5],
    [160.5, 100.5, 159.5, 99.5],
  ]);
});

test('two pictures are halves side by side, one fills it, three leave the fourth cell empty', async () => {
  assert.deepEqual((await cells({ items: item(2) })).cells, [
    [0, 0, 159.5, 200],
    [160.5, 0, 159.5, 200],
  ]);
  assert.deepEqual((await cells({ items: item(1) })).cells, [[0, 0, 320, 200]]);
  const three = await cells({ items: item(3) });
  assert.equal(three.cells.length, 3);
  assert.deepEqual(three.cells[2], [0, 100.5, 159.5, 99.5]);
  assert.notEqual(three.ground, 'rgba(0, 0, 0, 0)');
});

test('a table thumb column holds a micro Thumb without clipping at both row heights', async () => {
  for (const row of [36, 28]) {
    await show(
      h(
        Table,
        { 'aria-label': 'Files', style: { '--os-h-row': row + 'px' } },
        h(
          'tbody',
          null,
          h(
            TableRow,
            null,
            h(TableCell, { kind: 'thumb' }, h(Thumb, { src: PIC, alt: '', size: 'micro' })),
            h(TableCell, null, 'Brief'),
          ),
        ),
      ),
    );
    const td = await page.locator('td[data-kind="thumb"]').evaluate((el) => {
      const r = el.getBoundingClientRect();
      const t = el.querySelector('.os-thumb').getBoundingClientRect();
      const pad = globalThis.getComputedStyle(el);
      return {
        left: t.left - r.left,
        right: r.right - t.right,
        top: t.top - r.top,
        bottom: r.bottom - t.bottom,
        paddingLeft: parseFloat(pad.paddingLeft),
        width: r.width,
        thumb: t.width,
      };
    });
    assert.ok(td.right >= 0, 'row ' + row + ' clipped at the end');
    assert.equal(td.left, td.paddingLeft, 'row ' + row + ' starts at the cell padding');
    assert.ok(Math.abs(td.top - td.bottom) <= 0.5, 'row ' + row + ' centred');
    assert.ok(
      td.width <= td.thumb + td.paddingLeft + 8,
      'row ' + row + ' column is just wide enough',
    );
  }
});

test('a tile shows a fill Thumb and a mosaic edge to edge inside its frame, with no second ring', async () => {
  await show(
    h(
      TileGrid,
      { size: 'md', style: { width: '400px' } },
      h(Tile, { name: 'A', thumbnail: h(Thumb, { src: PIC, alt: '', size: 'fill' }) }),
      h(Tile, { name: 'B', thumbnail: h(ThumbMosaic, { items: item(4) }) }),
    ),
  );
  const out = await page.locator('.os-tile-frame').evaluateAll((frames) =>
    frames.map((frame) => {
      const f = frame.getBoundingClientRect();
      const inner = frame.firstElementChild;
      const r = inner.getBoundingClientRect();
      return {
        same: [r.x - f.x, r.y - f.y, f.right - r.right, f.bottom - r.bottom],
        ring: globalThis.getComputedStyle(inner, '::after').boxShadow,
        radius: globalThis.getComputedStyle(frame).borderTopLeftRadius,
        clipped: globalThis.getComputedStyle(frame).overflow,
      };
    }),
  );
  for (const frame of out) {
    assert.deepEqual(frame.same, [0, 0, 0, 0]);
    assert.equal(frame.ring, 'none');
    assert.equal(frame.radius, '4px');
    assert.equal(frame.clipped, 'hidden');
  }
});

const columns = async (props) => {
  await show(
    h(
      TileGrid,
      { ...props, style: { width: '1000px' } },
      ...Array.from({ length: 12 }, (_, i) => h(Tile, { key: i, name: 'T' + i })),
    ),
  );
  return page
    .locator('.os-tile-grid')
    .evaluate((el) => globalThis.getComputedStyle(el).gridTemplateColumns.split(' ').length);
};

test('grid size sets the column minimum to 140, 200 and 268px, and compact scales it', async () => {
  assert.equal(await columns({ size: 'sm' }), 6);
  assert.equal(await columns({ size: 'md' }), 4);
  assert.equal(await columns({ size: 'lg' }), 3);
  assert.equal(await columns({}), 4);
  assert.equal(await columns({ density: 'compact' }), 5);
});

const glyphOf = (selector) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => el.getBoundingClientRect().width);

test('the fallback glyph of a fill Thumb is 15.5% of its width, from 20px to 40px, and micro stays 12px', async () => {
  const mark = h(Icon, { name: 'file-text' });
  for (const [width, glyph] of [
    [100, 20],
    [120, 20],
    [200, 31],
    [320, 40],
    [600, 40],
  ]) {
    await show(h(Thumb, { alt: '', size: 'fill', fallback: mark }), {
      host: 'width:' + width + 'px',
    });
    const drawn = await glyphOf('.os-thumb .os-icon');
    assert.ok(Math.abs(drawn - glyph) <= 0.1, 'width ' + width + ' drew ' + drawn);
  }
  await show(h(Thumb, { alt: '', size: 'micro', fallback: mark }));
  assert.equal(await glyphOf('.os-thumb .os-icon'), 12);
});

test('a fill Thumb in a medium tile draws its fallback glyph at 28 to 32px', async () => {
  await show(
    h(
      TileGrid,
      { size: 'md', style: { width: '836px' } },
      h(Tile, {
        name: 'A',
        thumbnail: h(Thumb, { alt: '', size: 'fill', fallback: h(Icon, { name: 'file-text' }) }),
      }),
    ),
  );
  const frame = await rect('.os-tile-frame');
  assert.equal(frame.width, 184, 'a medium column is 200px less the tile padding');
  const drawn = await glyphOf('.os-thumb .os-icon');
  assert.ok(drawn >= 28 && drawn <= 32, 'drew ' + drawn);
});
