import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { bundle } from './support/react-page.mjs';
import { RECORD, centre, drag, holdHover, over, recorded } from './support/row-drag.mjs';
import { withStyles } from './support/styled-html.mjs';

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const NAMES = ['Folder A', 'Folder B', 'File 1', 'File 2', 'File 3'];

const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Icon, Tile, TileGrid } from ${JSON.stringify(entry)};
const NAMES = ${JSON.stringify(NAMES)};
const config = globalThis.config;
const drag = {
  data(values) {
    globalThis.rec.data.push([...values]);
    return { 'text/plain': [...values].join(','), 'application/x-files': JSON.stringify([...values]) };
  },
  onEnd() { globalThis.rec.ends += 1; },
};
const drop = {
  accepts(value, types) {
    globalThis.rec.accepts.push(value);
    return value.startsWith('Folder') && types.includes('application/x-files');
  },
  onDrop(value, data) {
    globalThis.rec.drops.push({ value, files: data.getData('application/x-files'), text: data.getData('text/plain') });
  },
};
function Files() {
  const [selected, setSelected] = useState(new Set(config.selected));
  const onSelectedChange = (next) => {
    globalThis.rec.changes.push([...next]);
    setSelected(next);
  };
  return h('div', { id: 'area' },
    h(TileGrid, { 'aria-label': 'Files', selection: { tiles: NAMES, selected, onSelectedChange, frame: true, drag, drop, onActivate(value) { globalThis.rec.opened = value; } } },
      NAMES.map((name) =>
        h(Tile, { key: name, value: name, bare: name.startsWith('Folder'), glyph: h(Icon, { name: name.startsWith('Folder') ? 'folder' : 'file-text' }), name, meta: 'v1', href: config.link ? '#opened' : undefined }),
      ),
    ),
  );
}
createRoot(globalThis.document.getElementById('root')).render(h(Files));`;

const HEAD =
  '<style>body { margin: 0 } #area { width: 720px; height: 500px; overflow: auto; box-sizing: border-box }</style>';

let browser;
let script;
let behaviour;
before(async () => {
  script = await bundle(SOURCE);
  behaviour = await readFile(join(import.meta.dirname, '../dist/os.js'), 'utf8');
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

async function open(config = {}) {
  const context = await browser.newContext({ viewport: { width: 1000, height: 700 } });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  await page.setContent(
    withStyles(`<html><head>${HEAD}</head><body><div id="root"></div></body></html>`, css),
  );
  await page.addScriptTag({ content: RECORD });
  await page.addScriptTag({
    content: `globalThis.config = ${JSON.stringify({ selected: [], ...config })}`,
  });
  await page.addScriptTag({ content: script });
  await page.getByRole('grid').waitFor();
  return page;
}

const tile = (page, name) => page.locator('[role="gridcell"]').filter({ hasText: name });
const nameOf = (page, name) => tile(page, name).locator('.os-tile-name');
const picture = (page, name) => tile(page, name).locator('.os-tile-frame');
const metaOf = (page, name) => tile(page, name).locator('.os-tile-meta');
const marked = (page, key) =>
  page.$$eval(`[role="gridcell"][${key}]`, (tiles) =>
    tiles.map((one) => one.querySelector('.os-tile-name').textContent),
  );

describe('React TileGrid with drag and drop', () => {
  let page;
  after(() => page?.context().close());

  test('(a) a press and move on a selected tile drags the whole selection', async () => {
    page = await open({ selected: ['File 1', 'File 2'] });
    await drag(
      page,
      await centre(picture(page, 'File 1')),
      await centre(picture(page, 'Folder A')),
    );
    assert.equal(await page.locator('.os-tile-selection-frame').count(), 0, 'a frame was drawn');
    await page.mouse.up();
    const got = await recorded(page);
    assert.deepEqual(got.data, [['File 1', 'File 2']]);
    assert.equal(got.starts[0].effectAllowed, 'move');
    assert.deepEqual(got.starts[0].types.sort(), ['application/x-files', 'text/plain']);
    assert.deepEqual(got.drops, [
      { value: 'Folder A', files: '["File 1","File 2"]', text: 'File 1,File 2' },
    ]);
    assert.deepEqual(got.changes, []);
  });

  test('(b) a press and move on the name of an unselected tile selects it alone and drags it', async () => {
    page = await open({ selected: ['File 1', 'File 2'] });
    await drag(
      page,
      await centre(nameOf(page, 'File 3')),
      await centre(picture(page, 'Folder A')),
      {
        release: true,
      },
    );
    const got = await recorded(page);
    assert.deepEqual(got.data, [['File 3']]);
    assert.deepEqual(got.changes, [['File 3']]);
    assert.deepEqual(got.drops, [{ value: 'Folder A', files: '["File 3"]', text: 'File 3' }]);
    assert.equal(await page.locator('.os-tile-selection-frame').count(), 0);
  });

  test('(b) a press and move on the picture of an unselected tile selects it alone and drags it', async () => {
    page = await open({ selected: ['File 1', 'File 2'] });
    await drag(
      page,
      await centre(picture(page, 'File 3')),
      await centre(picture(page, 'Folder A')),
      {
        release: true,
      },
    );
    const got = await recorded(page);
    assert.deepEqual(got.data, [['File 3']]);
    assert.deepEqual(got.changes, [['File 3']]);
    assert.deepEqual(got.images, [{ text: 'File 3', connected: false }]);
    assert.deepEqual(got.drops, [{ value: 'Folder A', files: '["File 3"]', text: 'File 3' }]);
    assert.equal(await page.locator('.os-tile-selection-frame').count(), 0);
  });

  test('a click on the picture of an unselected tile selects it, and starts and opens nothing', async () => {
    page = await open({ selected: ['File 1'] });
    await picture(page, 'File 3').click();
    const got = await recorded(page);
    assert.deepEqual(got.changes, [['File 3']]);
    assert.deepEqual(got.starts, []);
    assert.equal(got.opened, undefined);
    assert.equal(await tile(page, 'File 3').getAttribute('draggable'), null);
  });

  test('a dragged name link shows no underline', async () => {
    page = await open({ selected: [], link: true });
    const link = tile(page, 'File 3').locator('a');
    await drag(page, await centre(link), await centre(picture(page, 'Folder A')));
    assert.deepEqual(await marked(page, 'data-dragging'), ['File 3']);
    await holdHover(link);
    assert.equal(
      await link.evaluate((one) => globalThis.getComputedStyle(one).textDecorationLine),
      'none',
    );
    await page.mouse.up();
  });

  test('(c) a press and move elsewhere on an unselected tile, or on blank space, draws the frame', async () => {
    page = await open({ selected: ['File 1'] });
    await drag(page, await centre(metaOf(page, 'File 2')), await centre(picture(page, 'File 3')));
    assert.equal(await page.locator('.os-tile-selection-frame').count(), 1);
    assert.deepEqual((await recorded(page)).starts, []);
    await page.mouse.up();
    assert.deepEqual(await marked(page, 'data-selected'), ['File 2', 'File 3']);
    const last = await tile(page, 'File 3').boundingBox();
    const blank = { x: last.x + last.width + 40, y: last.y + 20 };
    await drag(page, blank, await centre(picture(page, 'File 1')));
    assert.equal(
      await page.locator('.os-tile-selection-frame').count(),
      1,
      'blank space drew no frame',
    );
    await page.mouse.up();
    assert.deepEqual((await recorded(page)).starts, []);
  });

  test('(e) the dragged tiles carry data-dragging and the drag image is one chip', async () => {
    page = await open({ selected: ['File 1', 'File 2'] });
    await drag(
      page,
      await centre(picture(page, 'File 1')),
      await centre(picture(page, 'Folder A')),
    );
    assert.deepEqual(await marked(page, 'data-dragging'), ['File 1', 'File 2']);
    assert.equal(
      await tile(page, 'File 1').evaluate((one) => globalThis.getComputedStyle(one).opacity),
      '0.5',
    );
    assert.equal(
      await tile(page, 'File 3').evaluate((one) => globalThis.getComputedStyle(one).opacity),
      '1',
    );
    await page.mouse.up();
    await page.waitForFunction(() => globalThis.rec.ends === 1);
    assert.deepEqual(await marked(page, 'data-dragging'), []);
    assert.deepEqual((await recorded(page)).images, [{ text: '2 items', connected: false }]);
    await page.context().close();

    page = await open({ selected: [] });
    await drag(
      page,
      await centre(nameOf(page, 'File 3')),
      await centre(picture(page, 'Folder A')),
      {
        release: true,
      },
    );
    assert.deepEqual((await recorded(page)).images, [{ text: 'File 3', connected: false }]);
  });

  test('(f) a tile that accepts is marked while the drag is over it, and takes the drop', async () => {
    page = await open({ selected: ['Folder B', 'File 1'] });
    await drag(
      page,
      await centre(picture(page, 'File 1')),
      await centre(picture(page, 'Folder A')),
    );
    await over(page, await centre(picture(page, 'Folder A')));
    assert.deepEqual(await marked(page, 'data-drop-target'), ['Folder A']);
    assert.equal(
      await tile(page, 'Folder A').evaluate((one) => globalThis.getComputedStyle(one).outlineStyle),
      'solid',
    );
    let got = await recorded(page);
    assert.deepEqual(got.overs.at(-1), { over: 'Folder A', effect: 'move', prevented: true });

    await over(page, await centre(picture(page, 'File 3')));
    assert.deepEqual(await marked(page, 'data-drop-target'), []);
    got = await recorded(page);
    assert.equal(got.overs.at(-1).over, 'File 3');
    assert.equal(got.overs.at(-1).prevented, false);

    await over(page, await centre(picture(page, 'Folder A')));
    await page.mouse.move(900, 650, { steps: 4 });
    await page.waitForFunction(() => !globalThis.document.querySelector('[data-drop-target]'));
    await over(page, await centre(picture(page, 'Folder B')));
    assert.deepEqual(await marked(page, 'data-drop-target'), [], 'a dragged tile took the mark');
    assert.equal((await recorded(page)).accepts.includes('Folder B'), false);

    await over(page, await centre(picture(page, 'Folder A')));
    await page.mouse.up();
    got = await recorded(page);
    assert.deepEqual(got.drops, [
      { value: 'Folder A', files: '["Folder B","File 1"]', text: 'Folder B,File 1' },
    ]);
    assert.deepEqual(await marked(page, 'data-drop-target'), []);
    assert.equal(got.ends, 1);
  });
});

describe('plain HTML tile grid with drag and drop', () => {
  test('os.js drags an unselected tile from its picture, and draws the frame from its meta line', async () => {
    const context = await browser.newContext({ viewport: { width: 1000, height: 700 } });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const tiles = NAMES.map(
      (name, i) =>
        `<div class="os-tile" role="gridcell" tabindex="${i ? -1 : 0}" data-value="${name}"><div class="os-tile-frame">${name[0]}</div><div class="os-tile-label"><span class="os-tile-text"><span class="os-tile-name">${name}</span><span class="os-tile-meta">v1</span></span></div></div>`,
    ).join('');
    await page.setContent(
      withStyles(
        `<html><head>${HEAD}</head><body><div id="area"><div class="os-tile-grid" role="grid" data-selectable="" data-frame-select="" data-row-drag=""><div role="row" class="os-tile-row">${tiles}</div></div></div></body></html>`,
        css,
      ),
    );
    await page.addScriptTag({ content: RECORD });
    await page.addScriptTag({ content: behaviour });
    await page.evaluate(() =>
      globalThis.document
        .querySelector('.os-tile-grid')
        .addEventListener('os-drag-data', (event) => {
          globalThis.rec.data.push([...event.detail.values]);
          event.detail.data['text/plain'] = [...event.detail.values].join(',');
        }),
    );
    await drag(
      page,
      await centre(picture(page, 'File 3')),
      await centre(picture(page, 'Folder A')),
    );
    assert.equal(await page.locator('.os-tile-selection-frame').count(), 0, 'a frame was drawn');
    assert.deepEqual(await marked(page, 'data-dragging'), ['File 3']);
    await page.mouse.up();
    let got = await recorded(page);
    assert.deepEqual(got.data, [['File 3']]);
    assert.deepEqual(got.images, [{ text: 'File 3', connected: false }]);
    assert.deepEqual(await marked(page, 'data-selected'), ['File 3']);

    await drag(page, await centre(metaOf(page, 'File 2')), await centre(picture(page, 'File 3')));
    assert.equal(
      await page.locator('.os-tile-selection-frame').count(),
      1,
      'the meta line drew no frame',
    );
    await page.mouse.up();
    got = await recorded(page);
    assert.equal(got.starts.length, 1);
    assert.deepEqual(await marked(page, 'data-selected'), ['File 2', 'File 3']);

    await picture(page, 'Folder B').click();
    assert.deepEqual(await marked(page, 'data-selected'), ['Folder B']);
    assert.equal((await recorded(page)).starts.length, 1, 'a click started a drag');
    await context.close();
  });

  test('(i) os.js drags the selection and a tile takes the drop, through three events', async () => {
    const context = await browser.newContext({ viewport: { width: 1000, height: 700 } });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const tiles = NAMES.map(
      (name, i) =>
        `<div class="os-tile" role="gridcell" tabindex="${i ? -1 : 0}" data-value="${name}"${i === 2 ? ' data-selected="" aria-selected="true"' : ''}><div class="os-tile-frame">${name[0]}</div><div class="os-tile-label"><span class="os-tile-text"><span class="os-tile-name">${name}</span></span></div></div>`,
    ).join('');
    await page.setContent(
      withStyles(
        `<html><head>${HEAD}</head><body><div id="area"><div class="os-tile-grid" role="grid" data-selectable="" data-frame-select="" data-row-drag="" data-row-drop=""><div role="row" class="os-tile-row">${tiles}</div></div></div></body></html>`,
        css,
      ),
    );
    await page.addScriptTag({ content: RECORD });
    await page.addScriptTag({ content: behaviour });
    await page.evaluate(() => {
      const grid = globalThis.document.querySelector('.os-tile-grid');
      grid.addEventListener('os-drag-data', (event) => {
        globalThis.rec.data.push([...event.detail.values]);
        event.detail.data['application/x-files'] = JSON.stringify([...event.detail.values]);
      });
      grid.addEventListener('os-drop-accepts', (event) => {
        if (event.detail.value.startsWith('Folder')) event.preventDefault();
      });
      grid.addEventListener('os-drop', (event) =>
        globalThis.rec.drops.push({
          value: event.detail.value,
          files: event.detail.data.getData('application/x-files'),
        }),
      );
    });
    await drag(
      page,
      await centre(picture(page, 'File 1')),
      await centre(picture(page, 'Folder A')),
    );
    await over(page, await centre(picture(page, 'Folder A')));
    assert.deepEqual(await marked(page, 'data-dragging'), ['File 1']);
    assert.deepEqual(await marked(page, 'data-drop-target'), ['Folder A']);
    await page.mouse.up();
    let got = await recorded(page);
    assert.deepEqual(got.data, [['File 1']]);
    assert.deepEqual(got.drops, [{ value: 'Folder A', files: '["File 1"]' }]);

    await drag(
      page,
      await centre(nameOf(page, 'File 3')),
      await centre(picture(page, 'Folder B')),
      {
        release: true,
      },
    );
    got = await recorded(page);
    assert.deepEqual(got.data.at(-1), ['File 3']);
    assert.deepEqual(await marked(page, 'data-selected'), ['File 3']);
    assert.deepEqual(got.drops.at(-1), { value: 'Folder B', files: '["File 3"]' });
    await context.close();
  });
});
