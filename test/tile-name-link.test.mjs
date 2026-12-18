import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { build } from 'vite';
import { Icon, IconButton, Tile, TileGrid } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// A Tile with an href shows its name as a link that keeps the name's look and place and takes the
// whole name line as its hit area. In a grid with selection a press on the link follows it and leaves
// the selection alone, a press anywhere else on the tile selects, and Enter or a double click on the
// tile still opens it. With no href the tile is what it was. Plain HTML gets the same from os.js.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const LONG = 'Quarterly ledger reconciliation across every region and settlement window.pdf';
const NAMES = Array.from({ length: 6 }, (_, i) => 'tile ' + i);

const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { IconButton, Tile, TileGrid } from ${JSON.stringify(entry)};
const NAMES = ${JSON.stringify(NAMES)};
function Files() {
  const [selected, setSelected] = useState(new Set(['tile 2']));
  const [opened, setOpened] = useState('');
  const [menu, setMenu] = useState('');
  return h('div', null,
    h('button', { id: 'before' }, 'Before'),
    h(TileGrid, { 'aria-label': 'Files', selection: {
      tiles: NAMES, selected, onSelectedChange: setSelected, onActivate: setOpened,
    } }, NAMES.map((name, i) =>
      h(Tile, {
        key: name,
        value: name,
        name,
        meta: 'v1',
        href: i === 5 ? undefined : '#open-' + i,
        actions: h(IconButton, { icon: 'dots', size: 'sm', label: 'Actions for ' + name, onClick: () => setMenu(name) }),
      }),
    )),
    h('output', { id: 'opened' }, opened),
    h('output', { id: 'menu' }, menu),
  );
}
createRoot(globalThis.document.getElementById('root')).render(h(Files));`;

const bundle = async () => {
  const virtual = '\0tile-name-link-entry';
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'tile-name-link-entry',
        resolveId: (source) => (source.endsWith('tile-name-link-entry') ? virtual : null),
        load: (source) => (source === virtual ? SOURCE : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'tile-name-link-entry', formats: ['iife'], name: 'Tiles', fileName: 'tiles' },
    },
  });
  return [out].flat()[0].output[0].code;
};

const cellOf = (name, i) => {
  const selectedAttr = i === 2 ? ' data-selected=""' : '';
  const label =
    i === 5 ? name : '<a class="os-tile-name-link" href="#open-' + i + '">' + name + '</a>';
  return (
    '<div class="os-tile" role="gridcell" tabindex="' +
    (i === 2 ? 0 : -1) +
    '" aria-selected="' +
    (i === 2) +
    '"' +
    selectedAttr +
    '>' +
    '<div class="os-tile-frame"></div>' +
    '<div class="os-tile-label"><span class="os-tile-text"><span class="os-tile-name">' +
    label +
    '</span>' +
    '<span class="os-tile-meta">v1</span></span></div></div>'
  );
};

/** The same grid as plain HTML, the third tile selected. */
const PLAIN =
  '<button id="before">Before</button>' +
  '<div class="os-tile-grid" role="grid" aria-multiselectable="true" aria-label="Files" data-selectable="">' +
  '<div class="os-tile-row" role="row">' +
  NAMES.map(cellOf).join('') +
  '</div></div>' +
  '<output id="opened"></output>';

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

const SIZE = '<style>#root, #plain { width: 900px }</style>';

async function openReact(on = page, size = SIZE) {
  await on.goto('about:blank');
  await on.setContent(
    withStyles(`<html><head>${size}</head><body><div id="root"></div></body></html>`, css),
  );
  await on.addScriptTag({ content: script });
  await on.getByRole('grid').waitFor();
}

async function openPlain() {
  await page.goto('about:blank');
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
const frame = (name) => tile(name).locator('.os-tile-frame');
const selected = () =>
  page.$$eval('[role="gridcell"][aria-selected="true"]', (tiles) =>
    tiles.map((el) => el.querySelector('.os-tile-name').textContent),
  );
const hash = () => page.evaluate(() => globalThis.location.hash);
const opened = () => page.locator('#opened').textContent();

for (const [rendering, open] of [
  ['React', openReact],
  ['plain HTML', openPlain],
]) {
  describe(rendering, () => {
    test('a press on the name follows the link and leaves the selection alone', async () => {
      await open();
      await tile('tile 0').getByRole('link').click();
      assert.equal(await hash(), '#open-0');
      assert.deepEqual(await selected(), ['tile 2']);
      await tile('tile 4')
        .getByRole('link')
        .click({ modifiers: ['ControlOrMeta'] });
      assert.deepEqual(await selected(), ['tile 2']);
      await tile('tile 1')
        .getByRole('link')
        .click({ modifiers: ['Shift'] });
      assert.deepEqual(await selected(), ['tile 2']);
    });

    test('a press anywhere else on the tile selects it and follows nothing', async () => {
      await open();
      await frame('tile 3').click();
      assert.deepEqual(await selected(), ['tile 3']);
      await tile('tile 1').locator('.os-tile-meta').click();
      assert.deepEqual(await selected(), ['tile 1']);
      assert.equal(await hash(), '');
    });

    test('Enter and a double click on the tile still open it', async () => {
      await open();
      await frame('tile 3').click();
      await page.keyboard.press('Enter');
      assert.equal(await opened(), 'tile 3');
      await frame('tile 0').dblclick();
      assert.equal(await opened(), 'tile 0');
      assert.equal(await hash(), '');
    });

    test('a tile with no href has no link and selects from its name', async () => {
      await open();
      assert.equal(await tile('tile 5').getByRole('link').count(), 0);
      await tile('tile 5').locator('.os-tile-name').click();
      assert.deepEqual(await selected(), ['tile 5']);
    });
  });
}

describe('React keyboard', () => {
  test('the name links stay in the tab order, in the order of the page, as a table title link does', async () => {
    await openReact();
    await page.locator('#before').focus();
    const focused = () =>
      page.evaluate(() => {
        const el = globalThis.document.activeElement;
        return el?.getAttribute('role') === 'gridcell'
          ? 'cell ' + el.querySelector('.os-tile-name').textContent
          : 'link ' + el?.textContent;
      });
    const order = [];
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      order.push(await focused());
    }
    assert.deepEqual(order, ['link tile 0', 'link tile 1', 'cell tile 2', 'link tile 2']);
  });
});

const row = (props, extra = {}) =>
  h(Tile, {
    thumbnail: h(Icon, { name: 'file-text' }),
    name: LONG,
    meta: 'v3 · 2h ago',
    ...extra,
    ...props,
  });

async function geometry(width, scheme, grid) {
  await page.setViewportSize({ width, height: 900 });
  const markup = renderToStaticMarkup(
    h('div', { style: { width: Math.min(width, 900) + 'px' } }, grid),
  );
  await page.setContent(
    withStyles(`<html data-scheme="${scheme}"><body style="margin:0">${markup}</body></html>`, css),
  );
}

const measure = () =>
  page.$$eval('.os-tile-grid', (grids) =>
    grids.map((grid) =>
      [...grid.querySelectorAll('.os-tile')].map((el) => {
        const box = el.getBoundingClientRect();
        const rel = (target) => {
          const r = target.getBoundingClientRect();
          return [r.left - box.left, r.top - box.top, r.width, r.height].map(
            (n) => Math.round(n * 100) / 100,
          );
        };
        return {
          tile: [box.width, box.height],
          name: rel(el.querySelector('.os-tile-name')),
          meta: rel(el.querySelector('.os-tile-meta')),
          actions: el.querySelector('.os-tile-actions')
            ? rel(el.querySelector('.os-tile-actions'))
            : null,
        };
      }),
    ),
  );

describe('layout', () => {
  const pair = (props) => [row({ 'data-case': 'plain', ...props }), row({ href: '/f', ...props })];
  const grids = (density, size) => [
    h(
      TileGrid,
      { density, size, 'aria-label': 'Plain' },
      ...pair({}).slice(0, 1),
      ...pair({ name: 'Short' }).slice(0, 1),
    ),
    h(
      TileGrid,
      { density, size, 'aria-label': 'Linked' },
      ...pair({}).slice(1),
      ...pair({ name: 'Short' }).slice(1),
    ),
    h(
      TileGrid,
      { density, size, 'aria-label': 'Plain with glyph' },
      row(
        {},
        {
          glyph: h(Icon, { name: 'file-text' }),
          actions: h(IconButton, { icon: 'dots', size: 'sm', label: 'Actions' }),
        },
      ),
    ),
    h(
      TileGrid,
      { density, size, 'aria-label': 'Linked with glyph' },
      row(
        { href: '/f' },
        {
          glyph: h(Icon, { name: 'file-text' }),
          actions: h(IconButton, { icon: 'dots', size: 'sm', label: 'Actions' }),
        },
      ),
    ),
  ];

  for (const width of [1280, 390])
    for (const scheme of ['light', 'dark'])
      for (const density of ['default', 'compact'])
        for (const size of ['sm', undefined, 'lg'])
          test(`an href moves nothing: ${width}px, ${scheme}, ${density}, ${size ?? 'md'}`, async () => {
            await geometry(width, scheme, h('div', null, ...grids(density, size)));
            const [plain, linked, plainGlyph, linkedGlyph] = await measure();
            assert.deepEqual(linked, plain);
            assert.deepEqual(linkedGlyph, plainGlyph);
          });

  test('the link is the name line: as wide and tall as the name, in its colour, cut short', async () => {
    await geometry(1280, 'light', h('div', null, ...grids('default', undefined)));
    const read = await page.evaluate(() => {
      const link = globalThis.document.querySelector('a.os-tile-name-link');
      const name = link.parentElement;
      const plain = globalThis.document.querySelector('[aria-label="Plain"] .os-tile-name');
      const l = link.getBoundingClientRect();
      const n = name.getBoundingClientRect();
      const style = globalThis.getComputedStyle(link);
      return {
        left: l.left - n.left,
        width: l.width - n.width,
        height: l.height,
        line: parseFloat(globalThis.getComputedStyle(name).lineHeight),
        color: style.color === globalThis.getComputedStyle(plain).color,
        weight: style.fontWeight === globalThis.getComputedStyle(plain).fontWeight,
        decoration: style.textDecorationLine,
        ellipsis: style.textOverflow,
        cut: link.scrollWidth > link.clientWidth,
      };
    });
    assert.deepEqual(read, {
      left: 0,
      width: 0,
      height: 20,
      line: 20,
      color: true,
      weight: true,
      decoration: 'none',
      ellipsis: 'ellipsis',
      cut: true,
    });
  });

  test('the link underlines on hover, also past the end of a short name, and rings on keyboard focus', async () => {
    await geometry(1280, 'light', h('div', null, ...grids('default', undefined)));
    const link = page.locator('[aria-label="Linked"] a.os-tile-name-link').nth(1);
    const decoration = () =>
      link.evaluate((el) => globalThis.getComputedStyle(el).textDecorationLine);
    await page.mouse.move(0, 0);
    assert.equal(await decoration(), 'none');
    const box = await link.boundingBox();
    await page.mouse.move(box.x + box.width - 4, box.y + box.height / 2);
    assert.equal(await decoration(), 'underline');
    await page.mouse.move(0, 0);
    await page.keyboard.press('Tab');
    const ring = await page.evaluate(() => {
      const el = globalThis.document.activeElement;
      const probe = globalThis.document.createElement('i');
      probe.style.color = 'var(--os-focus)';
      globalThis.document.body.append(probe);
      const focus = globalThis.getComputedStyle(probe).color;
      probe.remove();
      const style = globalThis.getComputedStyle(el);
      return {
        on: el.matches('a.os-tile-name-link'),
        style: style.outlineStyle,
        width: style.outlineWidth,
        colour: style.outlineColor === focus,
      };
    });
    assert.deepEqual(ring, { on: true, style: 'solid', width: '2px', colour: true });
  });
});

describe('press area on a touch screen', () => {
  let phone;
  before(async () => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      reducedMotion: 'reduce',
    });
    phone = await context.newPage();
  });
  const openPhone = () => openReact(phone, '<style>#root { width: 390px }</style>');
  const tapMiddle = async (locator) => {
    await locator.scrollIntoViewIfNeeded();
    const box = await locator.boundingBox();
    await phone.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  };
  const phoneHash = () => phone.evaluate(() => globalThis.location.hash);
  const phoneSelected = () =>
    phone.$$eval('[role="gridcell"][aria-selected="true"]', (tiles) =>
      tiles.map((el) => el.querySelector('.os-tile-name').textContent),
    );
  const phoneTile = (name) => phone.getByRole('gridcell', { name: new RegExp('^' + name + ' ') });

  test('a tap on the meta line follows the link and leaves the selection alone', async () => {
    await openPhone();
    assert.equal(
      await phone.evaluate(() => globalThis.matchMedia('(pointer: coarse)').matches),
      true,
    );
    await tapMiddle(phoneTile('tile 1').locator('.os-tile-meta'));
    assert.equal(await phoneHash(), '#open-1');
    assert.deepEqual(await phoneSelected(), ['tile 2']);
  });

  test('a tap on the frame selects the tile and follows nothing', async () => {
    await openPhone();
    await tapMiddle(phoneTile('tile 3').locator('.os-tile-frame'));
    assert.deepEqual(await phoneSelected(), ['tile 3']);
    assert.equal(await phoneHash(), '');
  });

  test('a tap on the actions button opens the actions and not the link', async () => {
    await openPhone();
    await tapMiddle(phoneTile('tile 1').getByRole('button', { name: 'Actions for tile 1' }));
    assert.equal(await phone.locator('#menu').textContent(), 'tile 1');
    assert.equal(await phoneHash(), '');
    assert.deepEqual(await phoneSelected(), ['tile 2']);
  });

  test('the middle of the meta line is the link, and the middle of the frame is not', async () => {
    await openPhone();
    const tile = phoneTile('tile 1');
    await tile.scrollIntoViewIfNeeded();
    const hit = (part) =>
      tile.locator(part).evaluate((el) => {
        const box = el.getBoundingClientRect();
        const at = globalThis.document.elementFromPoint(
          box.left + box.width / 2,
          box.top + box.height / 2,
        );
        return at?.className;
      });
    assert.equal(await hit('.os-tile-meta'), 'os-tile-name-link');
    assert.notEqual(await hit('.os-tile-frame'), 'os-tile-name-link');
  });
});

describe('press area with a fine pointer', () => {
  test('a click on the meta line selects the tile, follows nothing, and the meta is under the pointer', async () => {
    await openReact();
    const meta = tile('tile 1').locator('.os-tile-meta');
    const under = await meta.evaluate((el) => {
      const box = el.getBoundingClientRect();
      return globalThis.document.elementFromPoint(box.left + 4, box.top + box.height / 2)
        ?.className;
    });
    assert.equal(under, 'os-tile-meta');
    await meta.click();
    assert.deepEqual(await selected(), ['tile 1']);
    assert.equal(await hash(), '');
  });
});
