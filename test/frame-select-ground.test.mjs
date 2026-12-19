import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import process from 'node:process';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// The blank space a selection frame starts from is the surface's ground: the nearest container styled
// to scroll, whether or not its content overflows now, and any wrapper between it and the surface.
// A short list in a tall container takes a frame and a clearing click from the space under it, as a
// long one does. A toolbar beside the surface in that container is not blank space, and a press on
// the ground of two surfaces belongs to neither. Table and TileGrid, from React and from os.js.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { IconButton, Table, TableCell, TableRow, TableSelectAll, TableSelectCell, TableTitle, Tile, TileGrid } from ${JSON.stringify(entry)};
function Files({ names }) {
  const [selected, setSelected] = useState(new Set([names[0]]));
  return h(Table, { 'aria-label': 'Files', selection: { rows: names, selected, onSelectedChange: setSelected, frame: true } },
    h('thead', null, h(TableRow, null,
      h(TableSelectAll, { label: 'Select all files' }),
      h(TableCell, { header: true }, 'Name'),
      h(TableCell, { header: true }, 'Size'),
    )),
    h('tbody', null, names.map((name) =>
      h(TableRow, { key: name, value: name },
        h(TableSelectCell, { label: 'Select ' + name }),
        h(TableCell, null, h(TableTitle, { href: '#open-' + name }, name)),
        h(TableCell, null, 'Some text 12 KB'),
      ),
    )),
  );
}
function Tiles({ names }) {
  const [selected, setSelected] = useState(new Set([names[0]]));
  return h(TileGrid, { 'aria-label': 'Files', selection: { tiles: names, selected, onSelectedChange: setSelected, frame: true } },
    names.map((name) => h(Tile, {
      key: name, value: name, name, meta: 'v1', href: '#open-' + name,
      actions: h(IconButton, { icon: 'dots', size: 'sm', label: 'Actions for ' + name }),
    })),
  );
}
globalThis.mount = (kind, slot, names) => createRoot(slot).render(h(kind === 'Table' ? Files : Tiles, { names }));`;

const plainTable = (names) =>
  '<table class="os-table" aria-label="Files" data-selectable="" data-frame-select="">' +
  '<thead><tr><th scope="col" data-kind="select"><label class="os-checkbox"><span class="os-checkbox-box">' +
  '<input class="os-checkbox-input" type="checkbox" aria-label="Select all files" data-select-all></span></label></th>' +
  '<th scope="col">Name</th><th scope="col">Size</th></tr></thead><tbody>' +
  names
    .map(
      (name, i) =>
        '<tr data-interactive=""' +
        (i === 0 ? ' aria-selected="true" data-selected=""' : '') +
        '><td data-kind="select"><label class="os-checkbox"><span class="os-checkbox-box">' +
        '<input class="os-checkbox-input" type="checkbox" aria-label="Select ' +
        name +
        '" data-select-row' +
        (i === 0 ? ' checked' : '') +
        '></span></label></td><td><span class="os-table-title"><a class="os-table-title-text" href="#open-' +
        name +
        '">' +
        name +
        '</a></span></td><td>Some text 12 KB</td></tr>',
    )
    .join('') +
  '</tbody></table>';

const plainTiles = (names) =>
  '<div class="os-tile-grid" role="grid" aria-multiselectable="true" aria-label="Files" data-selectable="" data-frame-select="">' +
  '<div class="os-tile-row" role="row">' +
  names
    .map(
      (name, i) =>
        '<div class="os-tile" role="gridcell" tabindex="' +
        (i === 0 ? 0 : -1) +
        '" aria-selected="' +
        (i === 0) +
        '"' +
        (i === 0 ? ' data-selected=""' : '') +
        '><div class="os-tile-frame"></div>' +
        '<div class="os-tile-label"><span class="os-tile-text"><span class="os-tile-name">' +
        '<a class="os-tile-name-link" href="#open-' +
        i +
        '">' +
        name +
        '</a></span><span class="os-tile-meta">v1</span></span>' +
        '<span class="os-tile-actions"><button class="os-icon-button" type="button" tabindex="-1" aria-label="Actions for ' +
        name +
        '" data-size="sm"></button></span></div></div>',
    )
    .join('') +
  '</div></div>';

/**
 * Each part: its surface, items and frame, how many items make a short list and a long one, and a
 * drag up from under the short list that ends on the item at upTo, with the items it selects.
 */
const PARTS = {
  Table: {
    surface: 'table',
    item: 'tbody tr',
    name: '.os-table-title-text',
    frame: '.os-table-selection-frame',
    names: (n) => Array.from({ length: n }, (_, i) => 'File ' + String(i + 1).padStart(2, '0')),
    plain: plainTable,
    short: 6,
    long: 40,
    pressUnder: 5,
    upTo: 3,
    framed: ['File 04', 'File 05', 'File 06'],
  },
  TileGrid: {
    surface: '[role="grid"]',
    item: '.os-tile',
    name: '.os-tile-name',
    frame: '.os-tile-selection-frame',
    names: (n) => Array.from({ length: n }, (_, i) => 'tile ' + i),
    plain: plainTiles,
    short: 8,
    long: 48,
    pressUnder: 4,
    upTo: 1,
    framed: ['tile 0', 'tile 1', 'tile 4', 'tile 5'],
  },
};

const HEAD =
  '<style>html, body { margin: 0; height: 100% } body { display: flex; flex-direction: column }' +
  ' #ground { flex: 1; min-height: 0; overflow: auto; padding-bottom: 80px; box-sizing: border-box }' +
  ' #toolbar { height: 40px; padding: 8px } #wrap { padding: 32px } .slot { width: 900px }</style>';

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

/** The page body: #ground holding a slot with inner, or two, behind an optional toolbar, the first optionally in a padded wrapper. */
function layout(inner, { toolbar, wrap, two }) {
  const slot = '<div class="slot">' + inner + '</div>';
  return (
    '<div id="ground">' +
    (toolbar ? '<div id="toolbar"><b>Files</b> <span>Sort by name</span></div>' : '') +
    (wrap ? '<div id="wrap">' + slot + '</div>' : slot) +
    (two ? slot : '') +
    '</div>'
  );
}

/**
 * Opens a page whose window is filled by #ground, a flex: 1; overflow: auto container, holding the
 * part with count items, or two of it, behind an optional toolbar, the first optionally in a padded
 * wrapper.
 */
async function open(rendering, kind, { count, toolbar = false, wrap = false, two = false }) {
  const part = PARTS[kind];
  const names = part.names(count);
  const body = layout(rendering === 'React' ? '' : part.plain(names), { toolbar, wrap, two });
  await page.goto('about:blank');
  await page.setContent(withStyles(`<html><head>${HEAD}</head><body>${body}</body></html>`, css));
  if (rendering === 'React') {
    await page.addScriptTag({ content: script });
    await page.evaluate(
      ([k, n]) => {
        for (const slot of globalThis.document.querySelectorAll('.slot'))
          globalThis.mount(k, slot, n);
      },
      [kind, names],
    );
  } else await page.addScriptTag({ content: behaviour });
  await page.locator(part.surface).first().waitFor();
  return handle(part, names);
}

/** Reads and points at the open part's surfaces. */
function handle(part, names) {
  const count = names.length;
  return {
    part,
    names,
    /** The names selected in each surface, in order. */
    selected: () =>
      page.$$eval(
        part.surface,
        (surfaces, [item, name]) =>
          surfaces.map((s) =>
            [...s.querySelectorAll(item)].flatMap((el) =>
              el.getAttribute('aria-selected') === 'true'
                ? [el.querySelector(name).textContent]
                : [],
            ),
          ),
        [part.item, part.name],
      ),
    frames: () => page.locator(part.frame).count(),
    middle: async (i, nth = 0) => {
      const box = await page.locator(part.surface).nth(nth).locator(part.item).nth(i).boundingBox();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    },
    /** A point dy under a surface, the last by default, at the x of the item at pressUnder or the last. */
    under: async (dy, nth = -1) => {
      const surface = page.locator(part.surface).nth(nth);
      const box = await surface.boundingBox();
      const item = await surface
        .locator(part.item)
        .nth(Math.min(part.pressUnder, count - 1))
        .boundingBox();
      return { x: item.x + item.width / 2, y: box.y + box.height + dy };
    },
  };
}

/** The id of the element at a point, or its tag, to check a press lands where a case means it to. */
const hitAt = (point) =>
  page.evaluate(({ x, y }) => {
    const el = globalThis.document.elementFromPoint(x, y);
    return el.id || el.className || el.tagName;
  }, point);

async function drag(from, to, { release = true, keys = [] } = {}) {
  for (const key of keys) await page.keyboard.down(key);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 4 });
  if (release) await page.mouse.up();
  for (const key of keys) await page.keyboard.up(key);
}

async function click(at, keys = []) {
  for (const key of keys) await page.keyboard.down(key);
  await page.mouse.click(at.x, at.y);
  for (const key of keys) await page.keyboard.up(key);
}

const MOD = process.platform === 'darwin' ? 'Meta' : 'Control';

for (const kind of Object.keys(PARTS))
  for (const rendering of ['React', 'plain HTML'])
    describe(`${kind}, ${rendering}`, () => {
      test('a. under a short list that does not overflow its container, a drag up draws a frame', async () => {
        const t = await open(rendering, kind, { count: PARTS[kind].short });
        assert.equal(
          await page.locator('#ground').evaluate((el) => el.scrollHeight > el.clientHeight),
          false,
        );
        const from = await t.under(40);
        assert.equal(await hitAt(from), 'ground');
        await drag(from, await t.middle(t.part.upTo), { release: false });
        assert.equal(await t.frames(), 1);
        assert.deepEqual(await t.selected(), [t.part.framed]);
        await page.mouse.up();
        assert.equal(await t.frames(), 0);
        assert.deepEqual(await t.selected(), [t.part.framed]);
      });

      test('b. a click there clears the selection, and with Cmd or Ctrl or with Shift leaves it', async () => {
        const t = await open(rendering, kind, { count: PARTS[kind].short });
        const at = await t.under(40);
        await click(at, [MOD]);
        assert.deepEqual(await t.selected(), [[t.names[0]]]);
        await click(at, ['Shift']);
        assert.deepEqual(await t.selected(), [[t.names[0]]]);
        await click(at);
        assert.deepEqual(await t.selected(), [[]]);
      });

      test('c. a press on the padding of a wrapper between the container and the part draws a frame', async () => {
        const t = await open(rendering, kind, { count: PARTS[kind].short, wrap: true });
        const from = await t.under(16);
        assert.equal(await hitAt(from), 'wrap');
        await drag(from, await t.middle(t.part.upTo));
        assert.deepEqual(await t.selected(), [t.part.framed]);
      });

      test('d. a press on a toolbar in the same container draws no frame and clears nothing', async () => {
        const t = await open(rendering, kind, { count: PARTS[kind].short, toolbar: true });
        for (const part of ['#toolbar', '#toolbar span']) {
          const box = await page.locator(part).boundingBox();
          const from = { x: box.x + box.width - 4, y: box.y + box.height / 2 };
          await drag(from, await t.middle(t.part.pressUnder), { release: false });
          assert.equal(await t.frames(), 0, part);
          await page.mouse.up();
          await click(from);
          assert.deepEqual(await t.selected(), [[t.names[0]]], part);
        }
      });

      test('e. in a long list the blank space still frames and scrolls at the edge, and the scrollbar starts nothing', async () => {
        const t = await open(rendering, kind, { count: PARTS[kind].long });
        const ground = page.locator('#ground');
        const box = await ground.boundingBox();
        const width = await ground.evaluate((el) => el.clientWidth);
        await page.mouse.move(box.x + width + 4, box.y + 40);
        await page.mouse.down();
        await page.mouse.move(box.x + width + 4, box.y + 200, { steps: 4 });
        assert.equal(await t.frames(), 0);
        await page.mouse.up();
        assert.deepEqual(await t.selected(), [[t.names[0]]]);

        await ground.evaluate((el) => el.scrollTo(0, el.scrollHeight));
        const scrollTop = () => ground.evaluate((el) => el.scrollTop);
        const bottom = await scrollTop();
        const from = await t.under(20);
        assert.equal(await hitAt(from), 'ground');
        const lowest = await page.$$eval(
          t.part.item,
          (items, [name, x]) =>
            items
              .filter((el) => {
                const box = el.getBoundingClientRect();
                return box.left <= x && x <= box.right;
              })
              .at(-1)
              .querySelector(name).textContent,
          [t.part.name, from.x],
        );
        await drag(from, { x: from.x, y: box.y + 10 }, { release: false });
        assert.equal(await t.frames(), 1);
        await page.waitForTimeout(500);
        assert.ok((await scrollTop()) < bottom - 100, 'scrolled to ' + (await scrollTop()));
        await page.mouse.up();
        const [rows] = await t.selected();
        assert.ok(rows.includes(lowest) && rows.length >= 6, rows.join());
      });

      test('f. while a frame from blank space is live, no text selects', async () => {
        const t = await open(rendering, kind, { count: PARTS[kind].short, wrap: true });
        for (const dy of [16, 80]) {
          await drag(await t.under(dy), await t.middle(0), { release: false });
          const text = await page.evaluate(() => globalThis.getSelection().toString());
          await page.mouse.up();
          assert.equal(text, '', 'from ' + dy + 'px under');
        }
      });

      test("g. a press on the container of two parts changes neither; on a wrapper of one it is that one's", async () => {
        const t = await open(rendering, kind, { count: 3, two: true, wrap: true });
        const first = [t.names[0]];
        const blank = await t.under(40);
        assert.equal(await hitAt(blank), 'ground');
        await click(blank);
        assert.deepEqual(await t.selected(), [first, first]);
        await drag(blank, await t.middle(1, 1), { release: false });
        assert.equal(await t.frames(), 0);
        await page.mouse.up();
        assert.deepEqual(await t.selected(), [first, first]);

        const padding = await t.under(16, 0);
        assert.equal(await hitAt(padding), 'wrap');
        await click(padding);
        assert.deepEqual(await t.selected(), [[], first]);
      });
    });
