import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { RECORD, centre, drag, holdHover, over, recorded } from './support/row-drag.mjs';
import { withStyles } from './support/styled-html.mjs';

// A Table whose selection has drag and drop: a press and move on a selected row, or on the title or lead of
// an unselected one, drags the selection, and a row takes a drop. The tests press with the real mouse and
// read back what the page's own handlers were given. Plain HTML marked data-row-drag and data-row-drop
// does the same from os.js, through three events.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const NAMES = ['Folder A', 'Folder B', 'File 1', 'File 2', 'File 3'];

const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Icon, Table, TableCell, TableRow, TableSelectAll, TableSelectCell, TableTitle } from ${JSON.stringify(entry)};
const NAMES = ${JSON.stringify(NAMES)};
const config = globalThis.config;
const drag = {
  data(values) {
    globalThis.rec.data.push([...values]);
    if (config.refuse) return null;
    return { 'text/plain': [...values].join(','), 'application/x-files': JSON.stringify([...values]) };
  },
  effect: config.effect,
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
  const selection = { rows: NAMES, selected, onSelectedChange, frame: true };
  if (!config.off) Object.assign(selection, { drag, drop });
  return h('div', { id: 'area' },
    h(Table, { 'aria-label': 'Files', phone: config.phone, selection },
      h('thead', null, h(TableRow, null,
        h(TableSelectAll, { label: 'Select all files' }),
        h(TableCell, { header: true }, 'Name'),
        h(TableCell, { header: true }, 'Size'),
        h(TableCell, { header: true }, 'Details'),
        h(TableCell, { header: true, kind: 'actions' }, 'Actions'),
      )),
      h('tbody', null, NAMES.map((name) =>
        h(TableRow, { key: name, value: name },
          h(TableSelectCell, { label: 'Select ' + name }),
          config.lead ? h(TableCell, { part: 'lead' }, h(Icon, { name: 'file-text' })) : null,
          h(TableCell, { part: 'title' }, h(TableTitle, config.link ? { href: '#opened' } : null, name)),
          h(TableCell, { part: 'meta' }, 'Some text 12 KB'),
          h(TableCell, null, h('a', { href: '#details' }, 'Details')),
          h(TableCell, { kind: 'actions' }, h('button', { type: 'button' }, 'More')),
        ),
      )),
    ),
  );
}
createRoot(globalThis.document.getElementById('root')).render(h(Files));`;

const HEAD =
  '<style>body { margin: 0 } #area { width: 720px; height: 400px; overflow: auto; padding-bottom: 80px; box-sizing: border-box }</style>';
const check = (name, on) =>
  '<td data-kind="select"><label class="os-checkbox"><span class="os-checkbox-box">' +
  '<input class="os-checkbox-input" type="checkbox" aria-label="Select ' +
  name +
  '" data-select-row' +
  (on ? ' checked' : '') +
  '></span></label></td>';
const plain = (selected) =>
  '<div id="area"><table class="os-table" aria-label="Files" data-selectable="" data-frame-select="" data-row-drag="" data-row-drop="">' +
  '<thead><tr><th scope="col" data-kind="select"></th><th scope="col">Name</th><th scope="col">Size</th></tr></thead><tbody>' +
  NAMES.map(
    (name) =>
      '<tr data-interactive="" data-value="' +
      name +
      '"' +
      (selected.includes(name) ? ' aria-selected="true" data-selected=""' : '') +
      '>' +
      check(name, selected.includes(name)) +
      '<td><span class="os-table-title"><span class="os-table-title-text">' +
      name +
      '</span></span></td><td>Some text 12 KB</td></tr>',
  ).join('') +
  '</tbody></table></div>';

let browser;
let script;
let behaviour;
before(async () => {
  script = await bundle(SOURCE);
  behaviour = await readFile(join(import.meta.dirname, '../dist/os.js'), 'utf8');
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

/** A fresh page with the table in React, or the plain markup, and the config its handlers read. */
async function openReact(config = {}, { width = 1000, touch = false } = {}) {
  const context = await browser.newContext({
    viewport: { width, height: 700 },
    hasTouch: touch,
    isMobile: touch,
  });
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
  await page.getByRole('table').waitFor();
  return page;
}

const row = (page, name) => page.locator('tbody tr').filter({ hasText: name });
const title = (page, name) => row(page, name).locator('.os-table-title-text');
const size = (page, name) => row(page, name).locator('td').nth(2);
const lead = (page, name) => row(page, name).locator('td[data-part="lead"]');
const meta = (page, name) => row(page, name).locator('td[data-part="meta"]');
const attr = (page, name, key) => row(page, name).getAttribute(key);
const marked = (page, key) =>
  page.$$eval(`tbody tr[${key}]`, (rows) =>
    rows.map((tr) => tr.querySelector('.os-table-title-text').textContent),
  );

describe('React Table with drag and drop', () => {
  let page;
  after(() => page?.context().close());

  test('(a) a press and move on a selected row drags the whole selection', async () => {
    page = await openReact({ selected: ['File 1', 'File 2'] });
    await drag(page, await centre(size(page, 'File 1')), await centre(title(page, 'Folder A')));
    assert.equal(await page.locator('.os-table-selection-frame').count(), 0, 'a frame was drawn');
    await page.mouse.up();
    const got = await recorded(page);
    assert.deepEqual(got.data, [['File 1', 'File 2']]);
    assert.equal(got.starts.length, 1);
    assert.equal(got.starts[0].effectAllowed, 'move');
    assert.deepEqual(got.starts[0].types.sort(), ['application/x-files', 'text/plain']);
    assert.deepEqual(got.drops, [
      { value: 'Folder A', files: '["File 1","File 2"]', text: 'File 1,File 2' },
    ]);
    assert.deepEqual(got.changes, [], 'the selection changed');
    await page.context().close();

    page = await openReact({ selected: ['File 1'], effect: 'copy' });
    await drag(page, await centre(size(page, 'File 1')), await centre(title(page, 'Folder A')), {
      release: true,
    });
    assert.equal((await recorded(page)).starts[0].effectAllowed, 'copy');
  });

  test('(b) a press and move on the title of an unselected row selects it alone and drags it', async () => {
    page = await openReact({ selected: ['File 1', 'File 2'] });
    await drag(page, await centre(title(page, 'File 3')), await centre(title(page, 'Folder A')), {
      release: true,
    });
    const got = await recorded(page);
    assert.deepEqual(got.data, [['File 3']]);
    assert.deepEqual(got.changes, [['File 3']]);
    assert.deepEqual(got.drops, [{ value: 'Folder A', files: '["File 3"]', text: 'File 3' }]);
    assert.equal(await page.locator('.os-table-selection-frame').count(), 0);
  });

  test('(b) a press and move on the lead picture of an unselected row selects it alone and drags it', async () => {
    page = await openReact({ selected: ['File 1', 'File 2'], lead: true });
    await drag(page, await centre(lead(page, 'File 3')), await centre(title(page, 'Folder A')), {
      release: true,
    });
    const got = await recorded(page);
    assert.deepEqual(got.data, [['File 3']]);
    assert.deepEqual(got.changes, [['File 3']]);
    assert.deepEqual(got.images, [{ text: 'File 3', connected: false }]);
    assert.deepEqual(got.drops, [{ value: 'Folder A', files: '["File 3"]', text: 'File 3' }]);
    assert.equal(await page.locator('.os-table-selection-frame').count(), 0);
    await page.context().close();

    page = await openReact({ selected: ['File 1'], lead: true });
    await drag(page, await centre(meta(page, 'File 2')), await centre(meta(page, 'File 3')));
    assert.equal(
      await page.locator('.os-table-selection-frame').count(),
      1,
      'another cell drew no frame',
    );
    await page.mouse.up();
    assert.deepEqual((await recorded(page)).starts, []);
  });

  test('a click on the lead picture of an unselected row selects it, and starts and opens nothing', async () => {
    page = await openReact({ selected: ['File 1'], lead: true, link: true });
    await lead(page, 'File 3').click();
    const got = await recorded(page);
    assert.deepEqual(got.changes, [['File 3']]);
    assert.deepEqual(got.starts, []);
    assert.equal(await attr(page, 'File 3', 'draggable'), null);
    assert.equal(await page.evaluate(() => globalThis.location.hash), '');
  });

  test('a dragged title link shows no underline', async () => {
    page = await openReact({ selected: [], link: true });
    await drag(page, await centre(title(page, 'File 3')), await centre(title(page, 'Folder A')));
    assert.deepEqual(await marked(page, 'data-dragging'), ['File 3']);
    await holdHover(title(page, 'File 3'));
    assert.equal(
      await title(page, 'File 3').evaluate(
        (one) => globalThis.getComputedStyle(one).textDecorationLine,
      ),
      'none',
    );
    await page.mouse.up();
  });

  test('(c) a press and move elsewhere on an unselected row, or on blank space, draws the frame', async () => {
    page = await openReact({ selected: ['File 1'] });
    const from = await centre(size(page, 'File 2'));
    await drag(page, from, await centre(size(page, 'File 3')));
    assert.equal(await page.locator('.os-table-selection-frame').count(), 1);
    assert.deepEqual((await recorded(page)).starts, []);
    await page.mouse.up();
    assert.deepEqual(await marked(page, 'aria-selected="true"'), ['File 2', 'File 3']);
    const box = await page.locator('table').boundingBox();
    await drag(
      page,
      { x: box.x + 400, y: box.y + box.height + 40 },
      await centre(size(page, 'File 3')),
    );
    assert.equal(
      await page.locator('.os-table-selection-frame').count(),
      1,
      'blank space drew no frame',
    );
    await page.mouse.up();
    assert.equal((await recorded(page)).starts.length, 0);
    await page.context().close();

    page = await openReact({ selected: ['File 1'], off: true });
    await drag(page, await centre(title(page, 'File 3')), await centre(title(page, 'File 2')));
    assert.equal(
      await page.locator('.os-table-selection-frame').count(),
      1,
      'without drag a title draws a frame',
    );
    assert.equal(await attr(page, 'File 3', 'draggable'), null);
  });

  test('(d) data returning null cancels the drag and leaves the selection', async () => {
    page = await openReact({ selected: ['File 1'], refuse: true });
    await drag(page, await centre(title(page, 'File 3')), await centre(title(page, 'File 2')), {
      release: true,
    });
    const got = await recorded(page);
    assert.deepEqual(got.data, [['File 3']]);
    assert.equal(got.starts[0].prevented, true, 'dragstart was not cancelled');
    assert.deepEqual(got.changes, []);
    assert.deepEqual(await marked(page, 'aria-selected="true"'), ['File 1']);
    assert.deepEqual(await marked(page, 'data-dragging'), []);
    assert.deepEqual(got.drops, []);
  });

  test('(e) the dragged rows carry data-dragging and the drag image is one chip', async () => {
    page = await openReact({ selected: ['File 1', 'File 2'] });
    await drag(page, await centre(size(page, 'File 1')), await centre(title(page, 'Folder A')));
    assert.deepEqual(await marked(page, 'data-dragging'), ['File 1', 'File 2']);
    const opacity = await row(page, 'File 1').evaluate(
      (tr) => globalThis.getComputedStyle(tr).opacity,
    );
    assert.equal(opacity, '0.5');
    assert.equal(
      await row(page, 'File 3').evaluate((tr) => globalThis.getComputedStyle(tr).opacity),
      '1',
    );
    await page.mouse.up();
    await page.waitForFunction(() => globalThis.rec.ends === 1);
    assert.deepEqual(await marked(page, 'data-dragging'), []);
    const got = await recorded(page);
    assert.deepEqual(got.images, [{ text: '2 items', connected: false }]);
    await page.context().close();

    page = await openReact({ selected: [] });
    await drag(page, await centre(title(page, 'File 3')), await centre(title(page, 'Folder A')), {
      release: true,
    });
    assert.deepEqual((await recorded(page)).images, [{ text: 'File 3', connected: false }]);
  });

  test('(f) a row that accepts is marked while the drag is over it, and takes the drop', async () => {
    page = await openReact({ selected: ['Folder B', 'File 1'] });
    await drag(page, await centre(size(page, 'File 1')), await centre(title(page, 'Folder A')));
    await over(page, await centre(title(page, 'Folder A')));
    assert.deepEqual(await marked(page, 'data-drop-target'), ['Folder A']);
    const ring = await row(page, 'Folder A').evaluate(
      (tr) => globalThis.getComputedStyle(tr).outlineStyle,
    );
    assert.equal(ring, 'solid');
    let got = await recorded(page);
    assert.deepEqual(got.overs.at(-1), { over: 'Folder A', effect: 'move', prevented: true });

    await over(page, await centre(title(page, 'File 3')));
    assert.deepEqual(await marked(page, 'data-drop-target'), [], 'the mark stayed after leaving');
    got = await recorded(page);
    assert.equal(got.overs.at(-1).over, 'File 3');
    assert.equal(got.overs.at(-1).prevented, false);

    await over(page, await centre(title(page, 'Folder A')));
    await page.mouse.move(900, 650, { steps: 4 });
    await page.waitForFunction(() => !globalThis.document.querySelector('[data-drop-target]'));
    await over(page, await centre(title(page, 'Folder B')));
    assert.deepEqual(await marked(page, 'data-drop-target'), [], 'a dragged row took the mark');
    got = await recorded(page);
    assert.equal(got.overs.at(-1).prevented, false);
    assert.equal(got.accepts.includes('Folder B'), false, 'a dragged row was asked');

    await over(page, await centre(title(page, 'Folder A')));
    await page.mouse.up();
    got = await recorded(page);
    assert.deepEqual(got.drops, [
      { value: 'Folder A', files: '["Folder B","File 1"]', text: 'Folder B,File 1' },
    ]);
    assert.deepEqual(await marked(page, 'data-drop-target'), []);
    assert.equal(got.ends, 1);
  });

  test('a dragover the rows refuse is left to the page, which may take it', async () => {
    page = await openReact({ selected: ['File 1'] });
    await page.evaluate(() =>
      globalThis.document.getElementById('area').addEventListener('dragover', (event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
      }),
    );
    await drag(page, await centre(size(page, 'File 1')), await centre(title(page, 'File 3')));
    await over(page, await centre(title(page, 'File 3')));
    const got = await recorded(page);
    assert.deepEqual(got.overs.at(-1), { over: 'File 3', effect: 'move', prevented: true });
    assert.deepEqual(await marked(page, 'data-drop-target'), []);
    await page.mouse.up();
  });

  test('a title that is a link drags its row and does not open', async () => {
    page = await openReact({ selected: [], link: true });
    await drag(page, await centre(title(page, 'File 3')), await centre(title(page, 'Folder A')), {
      release: true,
    });
    const got = await recorded(page);
    assert.deepEqual(got.data, [['File 3']]);
    assert.deepEqual(got.changes, [['File 3']]);
    assert.deepEqual(got.images, [{ text: 'File 3', connected: false }]);
    assert.equal(got.drops.length, 1);
    assert.equal(got.drops[0].value, 'Folder A');
    assert.equal(got.drops[0].files, '["File 3"]');
    assert.equal(await page.evaluate(() => globalThis.location.hash), '');
    await page.context().close();

    page = await openReact({ selected: [], link: true });
    await title(page, 'File 3').click();
    assert.equal(await page.evaluate(() => globalThis.location.hash), '#opened');
    assert.deepEqual((await recorded(page)).starts, []);
  });

  test('(g) a coarse pointer and the phone list arm no drag, and the keyboard still selects', async () => {
    page = await openReact({ selected: ['File 1'] });
    await page.mouse.move(...Object.values(await centre(size(page, 'File 1'))));
    await page.mouse.down();
    assert.equal(await attr(page, 'File 1', 'draggable'), 'true', 'a fine pointer arms no drag');
    await page.mouse.up();
    assert.equal(await attr(page, 'File 1', 'draggable'), null, 'the press left the row draggable');
    await row(page, 'File 1').focus();
    await page.keyboard.press('ArrowDown');
    assert.deepEqual(await marked(page, 'aria-selected="true"'), ['File 2']);
    await page.context().close();

    page = await openReact({ selected: ['File 1'] }, { touch: true });
    assert.equal(
      await page.evaluate(() => globalThis.matchMedia('(pointer: coarse)').matches),
      true,
    );
    await page.mouse.move(...Object.values(await centre(size(page, 'File 1'))));
    await page.mouse.down();
    assert.equal(await attr(page, 'File 1', 'draggable'), null, 'a coarse pointer armed a drag');
    await page.mouse.up();
    await page.context().close();

    page = await openReact({ selected: ['File 1'], phone: 'list' }, { width: 390 });
    await page.mouse.move(...Object.values(await centre(title(page, 'File 1'))));
    await page.mouse.down();
    assert.equal(await attr(page, 'File 1', 'draggable'), null, 'the phone list armed a drag');
    await page.mouse.up();
  });

  test('(h) a control in a row never starts a drag', async () => {
    for (const [what, find] of [
      ['the select cell', (p) => row(p, 'File 1').locator('td[data-kind="select"] input')],
      ['a link in another cell', (p) => row(p, 'File 1').locator('a')],
      ['the row menu', (p) => row(p, 'File 1').locator('td[data-kind="actions"] button')],
    ]) {
      page = await openReact({ selected: ['File 1'] });
      const from = await centre(find(page));
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      assert.equal(await attr(page, 'File 1', 'draggable'), null, `${what} armed a drag`);
      await page.mouse.move(from.x + 40, from.y + 80, { steps: 4 });
      await page.mouse.up();
      assert.deepEqual((await recorded(page)).data, [], `${what} started a drag`);
      await page.context().close();
    }
  });
});

describe('plain HTML table with drag and drop', () => {
  test('os.js drags an unselected row from its lead picture', async () => {
    const context = await browser.newContext({ viewport: { width: 1000, height: 700 } });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const markup = plain([]).replaceAll(
      '</label></td><td>',
      '</label></td><td data-part="lead"><span class="os-status">x</span></td><td>',
    );
    await page.setContent(
      withStyles(`<html><head>${HEAD}</head><body>${markup}</body></html>`, css),
    );
    await page.addScriptTag({ content: RECORD });
    await page.addScriptTag({ content: behaviour });
    await page.evaluate(() =>
      globalThis.document.querySelector('table').addEventListener('os-drag-data', (event) => {
        globalThis.rec.data.push([...event.detail.values]);
        event.detail.data['text/plain'] = [...event.detail.values].join(',');
      }),
    );
    await drag(page, await centre(lead(page, 'File 3')), await centre(title(page, 'Folder A')));
    assert.equal(await page.locator('.os-table-selection-frame').count(), 0, 'a frame was drawn');
    assert.deepEqual(await marked(page, 'data-dragging'), ['File 3']);
    await page.mouse.up();
    const got = await recorded(page);
    assert.deepEqual(got.data, [['File 3']]);
    assert.deepEqual(got.images, [{ text: 'File 3', connected: false }]);
    assert.deepEqual(await marked(page, 'aria-selected="true"'), ['File 3']);
    await context.close();
  });

  test('(i) os.js drags the selection and a row takes the drop, through three events', async () => {
    const context = await browser.newContext({ viewport: { width: 1000, height: 700 } });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    await page.setContent(
      withStyles(`<html><head>${HEAD}</head><body>${plain(['File 1'])}</body></html>`, css),
    );
    await page.addScriptTag({ content: RECORD });
    await page.addScriptTag({ content: behaviour });
    await page.evaluate(() => {
      const table = globalThis.document.querySelector('table');
      table.addEventListener('os-drag-data', (event) => {
        globalThis.rec.data.push([...event.detail.values]);
        event.detail.data['application/x-files'] = JSON.stringify([...event.detail.values]);
      });
      table.addEventListener('os-drop-accepts', (event) => {
        if (event.detail.value.startsWith('Folder')) event.preventDefault();
      });
      table.addEventListener('os-drop', (event) =>
        globalThis.rec.drops.push({
          value: event.detail.value,
          files: event.detail.data.getData('application/x-files'),
        }),
      );
    });
    await drag(page, await centre(size(page, 'File 1')), await centre(title(page, 'Folder A')));
    await over(page, await centre(title(page, 'Folder A')));
    assert.deepEqual(await marked(page, 'data-dragging'), ['File 1']);
    assert.deepEqual(await marked(page, 'data-drop-target'), ['Folder A']);
    assert.equal(await page.locator('.os-table-selection-frame').count(), 0);
    await page.mouse.up();
    let got = await recorded(page);
    assert.deepEqual(got.data, [['File 1']]);
    assert.deepEqual(got.drops, [{ value: 'Folder A', files: '["File 1"]' }]);
    assert.deepEqual(await marked(page, 'data-dragging'), []);

    await drag(page, await centre(title(page, 'File 3')), await centre(title(page, 'Folder B')), {
      release: true,
    });
    got = await recorded(page);
    assert.deepEqual(got.data.at(-1), ['File 3']);
    assert.deepEqual(await marked(page, 'aria-selected="true"'), ['File 3']);
    assert.deepEqual(got.drops.at(-1), { value: 'Folder B', files: '["File 3"]' });
    await context.close();
  });
});
