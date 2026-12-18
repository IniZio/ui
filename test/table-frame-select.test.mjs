import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import process from 'node:process';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// A Table whose selection has frame: dragging the mouse from blank space or a row draws a frame that
// selects every row whose height it spans, live, with Shift adding and Cmd or Ctrl toggling against
// the selection held at the press. Plain HTML marked data-frame-select does the same from os.js.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const NAMES = Array.from({ length: 20 }, (_, i) => 'File ' + String(i + 1).padStart(2, '0'));

const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Table, TableCell, TableRow, TableSelectAll, TableSelectCell, TableTitle } from ${JSON.stringify(entry)};
const NAMES = ${JSON.stringify(NAMES)};
let changes = 0;
function Files() {
  const [selected, setSelected] = useState(new Set(['File 01']));
  const onSelectedChange = (next) => {
    changes += 1;
    globalThis.document.getElementById('changes').textContent = String(changes);
    setSelected(next);
  };
  return h('div', { id: 'area' },
    h(Table, { 'aria-label': 'Files', selection: { rows: NAMES, selected, onSelectedChange, frame: true } },
      h('thead', null, h(TableRow, null,
        h(TableSelectAll, { label: 'Select all files' }),
        h(TableCell, { header: true }, 'Name'),
        h(TableCell, { header: true }, 'Size'),
        h(TableCell, { header: true, kind: 'actions' }, 'Actions'),
      )),
      h('tbody', null, NAMES.map((name) =>
        h(TableRow, { key: name, value: name },
          h(TableSelectCell, { label: 'Select ' + name }),
          h(TableCell, null, h(TableTitle, { href: '#open-' + name.slice(5) }, name)),
          h(TableCell, null, 'Some text 12 KB'),
          h(TableCell, { kind: 'actions' }, h('button', { type: 'button' }, 'More')),
        ),
      )),
    ),
  );
}
createRoot(globalThis.document.getElementById('root')).render(h(Files));`;

const check = (name, on) =>
  '<td data-kind="select"><label class="os-checkbox"><span class="os-checkbox-box">' +
  '<input class="os-checkbox-input" type="checkbox" aria-label="Select ' +
  name +
  '" data-select-row' +
  (on ? ' checked' : '') +
  '></span></label></td>';

const PLAIN =
  '<div id="area"><table class="os-table" aria-label="Files" data-selectable="" data-frame-select="">' +
  '<thead><tr><th scope="col" data-kind="select"><label class="os-checkbox"><span class="os-checkbox-box">' +
  '<input class="os-checkbox-input" type="checkbox" aria-label="Select all files" data-select-all></span></label></th>' +
  '<th scope="col">Name</th><th scope="col">Size</th><th scope="col" data-kind="actions">Actions</th></tr></thead><tbody>' +
  NAMES.map(
    (name, i) =>
      '<tr data-interactive=""' +
      (i === 0 ? ' aria-selected="true" data-selected=""' : '') +
      '>' +
      check(name, i === 0) +
      '<td><span class="os-table-title"><a class="os-table-title-text" href="#open-' +
      name.slice(5) +
      '">' +
      name +
      '</a></span></td>' +
      '<td>Some text 12 KB</td><td data-kind="actions"><button type="button">More</button></td></tr>',
  ).join('') +
  '</tbody></table></div>';

const HEAD =
  '<style>body { margin: 0 } #area { width: 720px; height: 320px; overflow: auto; padding-bottom: 80px; box-sizing: border-box }</style>';

let browser;
let page;
let script;
let behaviour;
before(async () => {
  script = await bundle(SOURCE);
  behaviour = await readFile(join(import.meta.dirname, '../dist/os.js'), 'utf8');
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1000, height: 700 } });
});
after(() => browser?.close());

async function openReact() {
  await page.goto('about:blank');
  await page.setContent(
    withStyles(
      `<html><head>${HEAD}</head><body><div id="root"></div><output id="changes">0</output></body></html>`,
      css,
    ),
  );
  await page.addScriptTag({ content: script });
  await page.getByRole('table').waitFor();
}

async function openPlain() {
  await page.goto('about:blank');
  await page.setContent(
    withStyles(
      `<html><head>${HEAD}</head><body>${PLAIN}<output id="changes">0</output></body></html>`,
      css,
    ),
  );
  await page.addScriptTag({ content: behaviour });
}

const row = (name) => page.locator('tbody tr').filter({ hasText: name });
const selected = () =>
  page.$$eval('tbody tr[aria-selected="true"]', (rows) =>
    rows.map((tr) => tr.querySelector('.os-table-title-text').textContent),
  );
const frames = () => page.locator('.os-table-selection-frame').count();
const hash = () => page.evaluate(() => globalThis.location.hash);

/** A point in a row's size column, which holds plain text, dx from its start. */
async function at(name, dx = 8, dy = 0) {
  const box = await row(name).locator('td').nth(2).boundingBox();
  return { x: box.x + dx, y: box.y + box.height / 2 + dy };
}

async function drag(from, to, { release = true, keys = [] } = {}) {
  for (const key of keys) await page.keyboard.down(key);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 4 });
  if (release) await page.mouse.up();
  for (const key of keys) await page.keyboard.up(key);
}

const MOD = process.platform === 'darwin' ? 'Meta' : 'Control';

for (const [rendering, open] of [
  ['React', openReact],
  ['plain HTML', openPlain],
]) {
  describe(rendering, () => {
    test('1. a frame starts on a row or on blank space, never on a link, button, checkbox cell or scrollbar', async () => {
      await open();
      await drag(await at('File 03'), await at('File 04'));
      assert.deepEqual(await selected(), ['File 03', 'File 04']);

      for (const part of [
        row('File 06').getByRole('link'),
        row('File 06').getByRole('button'),
        row('File 06').locator('td[data-kind="select"]'),
      ]) {
        const box = await part.boundingBox();
        await page.mouse.move(box.x + box.width - 2, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width - 2, box.y + box.height / 2 + 40, { steps: 4 });
        assert.equal(await frames(), 0);
        await page.mouse.up();
        assert.deepEqual(await selected(), ['File 03', 'File 04']);
      }

      const area = await page.locator('#area').boundingBox();
      const width = await page.locator('#area').evaluate((el) => el.clientWidth);
      await page.mouse.move(area.x + width + 4, area.y + 40);
      await page.mouse.down();
      await page.mouse.move(area.x + width + 4, area.y + 120, { steps: 4 });
      assert.equal(await frames(), 0);
      await page.mouse.up();

      await page.locator('#area').evaluate((el) => el.scrollTo(0, el.scrollHeight));
      const blank = { x: area.x + 300, y: area.y + area.height - 20 };
      await drag(blank, { x: blank.x, y: blank.y - 100 });
      assert.deepEqual(await selected(), ['File 19', 'File 20']);
    });

    test('2. a plain drag from a selected row draws no frame; with Shift it does', async () => {
      await open();
      await drag(await at('File 01'), await at('File 03'), { release: false });
      assert.equal(await frames(), 0);
      await page.mouse.up();
      assert.deepEqual(await selected(), ['File 01']);
      await drag(await at('File 01'), await at('File 03'), { keys: ['Shift'] });
      assert.deepEqual(await selected(), ['File 01', 'File 02', 'File 03']);
    });

    test('3. under 4px nothing is drawn and the press is a click; at 4px the frame shows', async () => {
      await open();
      const from = await at('File 04');
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(from.x + 3, from.y + 3);
      assert.equal(await frames(), 0);
      assert.deepEqual(await selected(), ['File 01']);
      await page.mouse.up();
      assert.deepEqual(await selected(), rendering === 'React' ? ['File 04'] : ['File 01']);
      const next = await at('File 06');
      await page.mouse.move(next.x, next.y);
      await page.mouse.down();
      await page.mouse.move(next.x + 4, next.y);
      assert.equal(await frames(), 1);
      await page.mouse.up();
    });

    test('4. while live, every row the frame spans shows selected, however narrow the frame', async () => {
      await open();
      const from = await at('File 02');
      const to = await at('File 05', 12);
      await drag(from, to, { release: false });
      assert.deepEqual(await selected(), ['File 02', 'File 03', 'File 04', 'File 05']);
      const back = await at('File 03', 12);
      await page.mouse.move(back.x, back.y, { steps: 2 });
      assert.deepEqual(await selected(), ['File 02', 'File 03']);
      await page.mouse.up();
    });

    test('5. Shift adds to the selection held at the press, Cmd or Ctrl toggles against it, over Shift too', async () => {
      await open();
      await drag(await at('File 04'), await at('File 05'), { keys: ['Shift'] });
      assert.deepEqual(await selected(), ['File 01', 'File 04', 'File 05']);
      await drag(await at('File 03'), await at('File 05'), { keys: [MOD] });
      assert.deepEqual(await selected(), ['File 01', 'File 03']);
      await drag(await at('File 01'), await at('File 02'), { keys: [MOD, 'Shift'] });
      assert.deepEqual(await selected(), ['File 02', 'File 03']);
    });

    test('6. the selection changes as the frame moves, and the click after the release is swallowed', async () => {
      await open();
      await page.evaluate(() => {
        globalThis.clicks = 0;
        globalThis.document.addEventListener('click', () => (globalThis.clicks += 1));
      });
      await drag(await at('File 02'), await at('File 04'), { release: false });
      const during = Number(await page.locator('#changes').textContent());
      if (rendering === 'React') assert.ok(during >= 1);
      await page.mouse.up();
      assert.deepEqual(await selected(), ['File 02', 'File 03', 'File 04']);
      assert.equal(await page.evaluate(() => globalThis.clicks), 0);
      assert.equal(await hash(), '');
      await page.mouse.click((await at('File 07')).x, (await at('File 07')).y);
      assert.equal(await page.evaluate(() => globalThis.clicks), 1);
    });

    test('7. Escape, a window blur or a pointercancel puts back the selection held at the press', async () => {
      await open();
      await drag(await at('File 03'), await at('File 06'), { release: false });
      await page.keyboard.press('ArrowDown');
      assert.deepEqual(await selected(), ['File 03', 'File 04', 'File 05', 'File 06']);
      await page.keyboard.press('Escape');
      assert.equal(await frames(), 0);
      assert.deepEqual(await selected(), ['File 01']);
      await page.mouse.up();
      assert.deepEqual(await selected(), ['File 01']);

      const from = await at('File 05');
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(from.x + 1, from.y + 1);
      await page.keyboard.press('Escape');
      await page.mouse.up();
      assert.deepEqual(await selected(), ['File 01']);

      for (const event of ['blur', 'pointercancel']) {
        await drag(await at('File 03'), await at('File 06'), { release: false });
        await page.evaluate((type) => {
          const e =
            type === 'blur'
              ? new globalThis.Event('blur')
              : new globalThis.PointerEvent('pointercancel', { pointerId: 1 });
          globalThis.dispatchEvent(e);
        }, event);
        assert.equal(await frames(), 0, event);
        assert.deepEqual(await selected(), ['File 01'], event);
        await page.mouse.up();
      }
    });

    test('8. at the bottom edge the scroll area scrolls and the frame grows from where it started', async () => {
      await open();
      const area = await page.locator('#area').boundingBox();
      const from = await at('File 02');
      await drag(from, { x: from.x, y: area.y + area.height - 10 }, { release: false });
      const scrollTop = () => page.locator('#area').evaluate((el) => el.scrollTop);
      await page.waitForTimeout(500);
      const scrolled = await scrollTop();
      assert.ok(scrolled > 120 && scrolled < 600, 'scrolled ' + scrolled);
      const rows = await selected();
      assert.equal(rows[0], 'File 02');
      assert.ok(rows.length > 8, rows.join());
      await page.mouse.move(from.x, area.y + area.height + 60);
      const before = await scrollTop();
      await page.waitForTimeout(150);
      assert.ok((await scrollTop()) > before || before > 300);
      await page.mouse.up();

      await open();
      const edge = { x: from.x, y: area.y + area.height - 12 };
      await page.mouse.move(edge.x, edge.y);
      await page.mouse.down();
      await page.mouse.move(edge.x + 10, edge.y - 6, { steps: 3 });
      await page.waitForTimeout(250);
      assert.equal(await scrollTop(), 0);
      await page.mouse.move(edge.x + 10, edge.y - 100, { steps: 3 });
      await page.mouse.move(edge.x + 10, edge.y, { steps: 3 });
      await page.waitForTimeout(250);
      assert.ok((await scrollTop()) > 0);
      await page.mouse.up();
    });

    test('9. a click on blank space clears the selection, and with Shift leaves it', async () => {
      await open();
      await page.locator('#area').evaluate((el) => el.scrollTo(0, el.scrollHeight));
      const area = await page.locator('#area').boundingBox();
      await page.keyboard.down('Shift');
      await page.mouse.click(area.x + 300, area.y + area.height - 20);
      await page.keyboard.up('Shift');
      assert.deepEqual(await selected(), ['File 01']);
      await page.mouse.click(area.x + 300, area.y + area.height - 20);
      assert.deepEqual(await selected(), []);
    });

    test('10. while live no text selects, the cursor is the arrow, and a link does not underline', async () => {
      await open();
      const link = row('File 05').getByRole('link');
      const box = await link.boundingBox();
      await drag(
        await at('File 02'),
        { x: box.x + 4, y: box.y + box.height / 2 },
        { release: false },
      );
      const read = await page.evaluate(() => {
        const table = globalThis.document.querySelector('table');
        const a = globalThis.document.querySelectorAll('tbody a')[4];
        const cell = globalThis.document.querySelectorAll('tbody tr')[3].children[2];
        return {
          userSelect: globalThis.getComputedStyle(table).userSelect,
          cursor: globalThis.getComputedStyle(cell).cursor,
          underline: globalThis.getComputedStyle(a).textDecorationLine,
          text: globalThis.getSelection().toString(),
        };
      });
      await page.mouse.up();
      assert.deepEqual(read, {
        userSelect: 'none',
        cursor: 'default',
        underline: 'none',
        text: '',
      });
      assert.equal(await hash(), '');
    });

    test('11. the frame is one hidden box on the content, in the accent, and Highlight in forced colours', async () => {
      await open();
      const from = await at('File 02', 40);
      const to = await at('File 04', 140);
      await drag(from, to, { release: false });
      const read = await page.evaluate(() => {
        const all = globalThis.document.querySelectorAll('.os-table-selection-frame');
        const frame = all[0];
        const style = globalThis.getComputedStyle(frame);
        const probe = (value) => {
          const i = globalThis.document.createElement('i');
          i.style.color = value;
          globalThis.document.body.append(i);
          const colour = globalThis.getComputedStyle(i).color;
          i.remove();
          return colour;
        };
        const box = frame.getBoundingClientRect();
        return {
          count: all.length,
          inTable: frame.parentElement.matches('table'),
          hidden: frame.getAttribute('aria-hidden'),
          position: style.position,
          events: style.pointerEvents,
          radius: style.borderTopLeftRadius,
          fill: style.backgroundColor === probe('var(--os-halo)'),
          ring: style.boxShadow.includes(probe('var(--os-focus)')),
          box: [box.left, box.top, box.width, box.height].map(Math.round),
        };
      });
      assert.deepEqual(read, {
        count: 1,
        inTable: true,
        hidden: 'true',
        position: 'absolute',
        events: 'none',
        radius: '2px',
        fill: true,
        ring: true,
        box: [from.x, from.y, to.x - from.x, to.y - from.y].map(Math.round),
      });
      await page.emulateMedia({ forcedColors: 'active' });
      const forced = await page.locator('.os-table-selection-frame').evaluate((el) => {
        const style = globalThis.getComputedStyle(el);
        return [style.borderTopStyle, style.borderTopWidth, style.backgroundColor];
      });
      await page.emulateMedia({ forcedColors: 'none' });
      await page.mouse.up();
      assert.deepEqual(forced.slice(0, 2), ['solid', '1px']);
      assert.match(forced[2], /^rgba\(.*, 0\)$/);
    });
  });
}

describe('React focus', () => {
  const stop = () =>
    page.evaluate(
      () =>
        globalThis.document.querySelector('tbody tr[tabindex="0"] .os-table-title-text')
          ?.textContent,
    );
  const focused = () =>
    page.evaluate(
      () => globalThis.document.activeElement.querySelector?.('.os-table-title-text')?.textContent,
    );

  test('12. the focus stop holds during a frame, then goes to the row under the pointer', async () => {
    await openReact();
    assert.equal(await stop(), 'File 01');
    await drag(await at('File 03'), await at('File 06'), { release: false });
    assert.equal(await stop(), 'File 01');
    await page.mouse.up();
    assert.equal(await stop(), 'File 06');
    assert.equal(await focused(), 'File 06');
  });

  test('12. when the row under the pointer ends up unselected, the stop is the last selected row', async () => {
    await openReact();
    await drag(await at('File 03'), await at('File 05'), { keys: ['Shift'] });
    await drag(await at('File 06'), await at('File 05'), { keys: [MOD] });
    assert.deepEqual(await selected(), ['File 01', 'File 03', 'File 04', 'File 06']);
    assert.equal(await stop(), 'File 06');
    await drag(await at('File 02'), await at('File 03'), { keys: [MOD] });
    assert.deepEqual(await selected(), ['File 01', 'File 02', 'File 04', 'File 06']);
    assert.equal(await stop(), 'File 06');
  });

  test('a touch or pen press draws no frame', async () => {
    await openReact();
    const from = await at('File 03');
    const to = await at('File 06');
    for (const pointerType of ['touch', 'pen']) {
      await page.evaluate(
        ([a, b, type]) => {
          const cell = globalThis.document.elementFromPoint(a.x, a.y);
          const init = { bubbles: true, pointerId: 7, pointerType: type, button: 0, buttons: 1 };
          cell.dispatchEvent(
            new globalThis.PointerEvent('pointerdown', { ...init, clientX: a.x, clientY: a.y }),
          );
          globalThis.dispatchEvent(
            new globalThis.PointerEvent('pointermove', { ...init, clientX: b.x, clientY: b.y }),
          );
          globalThis.dispatchEvent(
            new globalThis.PointerEvent('pointerup', { ...init, clientX: b.x, clientY: b.y }),
          );
        },
        [from, to, pointerType],
      );
      assert.equal(await frames(), 0);
      assert.deepEqual(await selected(), ['File 01']);
    }
  });
});
