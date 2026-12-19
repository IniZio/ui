import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { launch, open } from './support/styled-page.mjs';
import { bundle } from './support/react-page.mjs';

// SelectionBar has two forms. The row takes the filter row's place. The bar takes the page header's
// place: the box of `<TopBar variant="pane" edge="always">`, so swapping one for the other moves
// nothing below it and nothing sideways. These tests swap them over the same list, in React and in
// plain HTML, on a desktop and on a phone, and read what the person would see move.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const fixture = await readFile(
  join(import.meta.dirname, '../src/components/SelectionBar/SelectionBar.html'),
  'utf8',
);
const osJs = await readFile(join(import.meta.dirname, '../dist/os.js'), 'utf8');

const ROWS = 6;
const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Icon, IconButton, SelectionBar, TopBar } from ${JSON.stringify(entry)};
const toggle = h(IconButton, { icon: 'panel-left', label: 'Toggle sidebar' });
const actions = [
  ['Copy links', 'link', 'quiet'],
  ['Download', 'download', 'quiet'],
  ['Move to Trash', 'trash', 'danger'],
].map(([text, icon, variant]) =>
  h(Button, { key: text, variant, size: 'sm', collapse: true }, h(Icon, { name: icon }), text),
);
const rows = Array.from({ length: ${ROWS} }, (_, n) =>
  h('li', { key: n, style: { height: 40, margin: 0, padding: 0, listStyle: 'none' } }, 'Row ' + n),
);
function Demo() {
  const [mode, setMode] = useState('topbar');
  globalThis.setMode = setMode;
  return h('div', { id: 'pane' },
    mode === 'topbar'
      ? h(TopBar, { variant: 'pane', edge: 'always', start: toggle })
      : h(SelectionBar, { variant: 'bar', count: 3, onClear() {}, start: toggle }, actions),
    h('ul', { id: 'list', style: { margin: 0, padding: 0 } }, rows),
  );
}
createRoot(globalThis.document.getElementById('root')).render(h(Demo));`;

const TOGGLE = `<button class="os-icon-button" type="button" aria-label="Toggle sidebar" data-size="md"><svg class="os-icon" aria-hidden="true" data-glyph="panel-left"><use href="/dist/icons.svg#panel-left"></use></svg></button>`;
// The pane header as TopBar.html draws it.
const PLAIN_TOPBAR = `<header class="os-top-bar" data-variant="pane" data-edge="always"><div class="os-top-bar-inner"><div class="os-top-bar-start">${TOGGLE}</div></div></header>`;
// The bar as SelectionBar.html draws it, the specimen with data-variant="bar".
const PLAIN_BAR = fixture.split('\n').find((line) => line.includes('data-variant="bar"'));
const PLAIN_ROWS = Array.from(
  { length: ROWS },
  (_, n) => `<li style="height:40px;margin:0;padding:0;list-style:none">Row ${n}</li>`,
).join('');

const VIEWPORTS = [
  { name: 'desktop 1280', width: 1280, touch: false },
  { name: 'phone 390', width: 390, touch: true },
];

let browser;
let reactCode;
before(async () => {
  browser = await launch();
  reactCode = await bundle(SOURCE);
});
after(() => browser?.close());

const BODY_RESET = '<style>body{margin:0}</style>';

async function mount(kind, { width, touch }) {
  if (kind === 'react') {
    const page = await open(browser, BODY_RESET + '<div id="root"></div>', {
      width,
      touch,
      reducedMotion: 'reduce',
    });
    await page.addScriptTag({ content: reactCode });
    return { page, show: (mode) => page.evaluate((m) => globalThis.setMode(m), mode) };
  }
  const page = await open(
    browser,
    `${BODY_RESET}<div id="pane">${PLAIN_TOPBAR}<ul id="list" style="margin:0;padding:0">${PLAIN_ROWS}</ul></div>`,
    { width, touch, reducedMotion: 'reduce' },
  );
  await page.addScriptTag({ content: osJs });
  const show = (mode) =>
    page.evaluate(
      ([m, html]) => {
        const pane = globalThis.document.getElementById('pane');
        const header = pane.firstElementChild;
        header.outerHTML = html;
        return m;
      },
      [mode, mode === 'bar' ? PLAIN_BAR : PLAIN_TOPBAR],
    );
  return { page, show };
}

const settle = (page) =>
  page.evaluate(
    () =>
      new Promise((done) =>
        globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(() => done())),
      ),
  );

/** What the header, its toggle, the first row and the bottom pixel row of the header look like now. */
async function look(page, width) {
  await settle(page);
  const found = await page.evaluate(() => {
    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { top: r.top, height: r.height, left: r.left, right: r.right };
    };
    const header = globalThis.document.getElementById('pane').firstElementChild;
    return {
      header: box(header),
      toggle: box(header.querySelector('button[aria-label="Toggle sidebar"]')),
      row: box(globalThis.document.querySelector('#list > li')),
    };
  });
  const bottom = found.header.top + found.header.height;
  const strip = async (y) =>
    PNG.sync.read(await page.screenshot({ clip: { x: 0, y, width, height: 1 } })).data;
  return { ...found, hairline: await strip(bottom - 1), paper: await strip(bottom - 6) };
}

for (const kind of ['react', 'html']) {
  for (const viewport of VIEWPORTS) {
    describe(`${kind} at ${viewport.name}: the bar takes the pane header's place`, () => {
      let topbar;
      let bar;
      let page;
      before(async () => {
        const mounted = await mount(kind, viewport);
        page = mounted.page;
        topbar = await look(page, viewport.width);
        await mounted.show('bar');
        bar = await look(page, viewport.width);
      });
      after(() => page?.context().close());

      test('(a) its box is the pane TopBar box: top, height, left, right', () => {
        assert.deepEqual(bar.header, topbar.header);
      });

      test('(b) the first row has the same top before and after', () => {
        assert.equal(bar.row.top, topbar.row.top);
      });

      test('(c) a toggle given as start has the same box in both', () => {
        assert.ok(topbar.toggle, 'the TopBar start has no toggle');
        assert.ok(bar.toggle, 'the bar start has no toggle');
        assert.deepEqual(bar.toggle, topbar.toggle);
      });

      test('(d) the bottom hairline pixel row is the same colour in both', () => {
        assert.deepEqual([...bar.hairline], [...topbar.hairline]);
        assert.notDeepEqual([...topbar.hairline], [...topbar.paper], 'no hairline is drawn');
        assert.deepEqual([...bar.paper], [...topbar.paper], 'the paper differs');
      });
    });
  }

  describe(`${kind}: keys walk the bar form`, () => {
    let page;
    before(async () => {
      const mounted = await mount(kind, VIEWPORTS[0]);
      page = mounted.page;
      await mounted.show('bar');
      await settle(page);
    });
    after(() => page?.context().close());
    const named = () =>
      page.evaluate(
        () =>
          globalThis.document.activeElement?.getAttribute('aria-label') ||
          globalThis.document.activeElement?.textContent,
      );

    // The plain HTML specimen names its own controls, so the gates can tell its two bars apart.
    const names =
      kind === 'react'
        ? { clear: 'Clear selection', first: 'Copy links', last: 'Move to Trash' }
        : { clear: 'Clear all', first: 'Share', last: 'Delete' };

    test('(e) arrows, Home and End walk the toolbar from the start slot to the last action', async () => {
      await page.getByRole('button', { name: 'Toggle sidebar' }).focus();
      assert.equal(await named(), 'Toggle sidebar');
      await page.keyboard.press('ArrowRight');
      assert.equal(await named(), names.clear);
      await page.keyboard.press('ArrowRight');
      assert.equal(await named(), names.first);
      await page.keyboard.press('End');
      assert.equal(await named(), names.last);
      await page.keyboard.press('ArrowRight');
      assert.equal(await named(), names.last);
      await page.keyboard.press('Home');
      assert.equal(await named(), 'Toggle sidebar');
      await page.keyboard.press('ArrowLeft');
      assert.equal(await named(), 'Toggle sidebar');
    });
  });
}

// The row form is what it was: a filter-row-high toolbar with the pane inset, the clear button and the
// count at the start. These numbers were read from the build before the bar form was added.
const ROW_FORM = {
  'desktop 1280': {
    bar: { x: 0, y: 0, width: 1280, height: 40 },
    clear: { x: 16, y: 8, width: 24, height: 24 },
    count: { x: 48, y: 10 },
    lastActionRight: 1264,
  },
  'phone 390': {
    bar: { x: 0, y: 0, width: 390, height: 52 },
    clear: { x: 16, y: 8, width: 36, height: 36 },
    count: { x: 60, y: 16 },
    lastActionRight: 374,
  },
};

const ROW_CODE = bundle(`import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Icon, SelectionBar } from ${JSON.stringify(entry)};
const actions = [['Copy links', 'link', 'quiet'], ['Download', 'download', 'quiet'], ['Move to Trash', 'trash', 'danger']]
  .map(([text, icon, variant]) => h(Button, { key: text, variant, size: 'sm', collapse: true }, h(Icon, { name: icon }), text));
createRoot(globalThis.document.getElementById('root')).render(h(SelectionBar, { count: 3, onClear() {} }, actions));`);

for (const kind of ['react', 'html']) {
  for (const viewport of VIEWPORTS) {
    test(`(f) ${kind} at ${viewport.name}: the row form's box is unchanged`, async () => {
      const page = await open(
        browser,
        BODY_RESET + (kind === 'react' ? '<div id="root"></div>' : fixture),
        { ...viewport, reducedMotion: 'reduce' },
      );
      if (kind === 'react') await page.addScriptTag({ content: await ROW_CODE });
      await settle(page);
      const want = ROW_FORM[viewport.name];
      const got = await page.evaluate(() => {
        const bar = globalThis.document.querySelector('.os-selection-bar');
        const r = (el) => {
          const b = el.getBoundingClientRect();
          return { x: b.x, y: b.y, width: b.width, height: b.height };
        };
        const cs = globalThis.getComputedStyle(bar);
        const actions = [...bar.querySelectorAll('.os-selection-bar-actions .os-button')];
        return {
          bar: r(bar),
          clear: r(bar.querySelector('button[aria-label="Clear selection"]')),
          count: r(bar.querySelector('.os-selection-bar-count')),
          lastActionRight: r(actions.at(-1)).x + r(actions.at(-1)).width,
          padding: cs.padding,
          wrap: cs.flexWrap,
          position: cs.position,
          shadow: cs.boxShadow,
        };
      });
      assert.deepEqual(got.bar, want.bar);
      assert.deepEqual(got.clear, want.clear);
      assert.equal(got.count.x, want.count.x);
      assert.equal(got.count.y, want.count.y);
      assert.equal(Math.round(got.lastActionRight), want.lastActionRight);
      assert.equal(got.padding, '8px 16px');
      assert.equal(got.wrap, 'wrap');
      assert.equal(got.position, 'static');
      assert.match(got.shadow, /0px -1px 0px 0px inset$/);
      await page.context().close();
    });
  }
}

test('(g) the bar form keeps one line and the count whole when the actions do not fit', async () => {
  const page = await open(browser, BODY_RESET + '<div id="root"></div>', {
    width: 390,
    touch: true,
    reducedMotion: 'reduce',
  });
  const code = await bundle(`import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, SelectionBar } from ${JSON.stringify(entry)};
const actions = ['Copy links', 'Download', 'Publish', 'Move to Trash']
  .map((text) => h(Button, { key: text, variant: 'quiet', size: 'sm' }, text));
createRoot(globalThis.document.getElementById('root')).render(
  h(SelectionBar, { variant: 'bar', count: 12, onClear() {} }, actions));`);
  await page.addScriptTag({ content: code });
  await settle(page);
  const got = await page.evaluate(() => {
    const bar = globalThis.document.querySelector('.os-selection-bar');
    const count = bar.querySelector('.os-selection-bar-count');
    const tops = new Set(
      [...bar.querySelectorAll('button')].map((b) => b.getBoundingClientRect().top),
    );
    return {
      height: bar.getBoundingClientRect().height,
      lines: tops.size,
      truncated: count.scrollWidth > count.clientWidth,
      wraps: globalThis.getComputedStyle(count).whiteSpace,
    };
  });
  assert.equal(got.height, 48, 'the bar grew a second line');
  assert.equal(got.lines, 1, 'the actions wrapped');
  assert.equal(got.truncated, false);
  assert.equal(got.wraps, 'nowrap');
  await page.context().close();
});
