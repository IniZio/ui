import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { withStyles } from './support/styled-html.mjs';

// A resizable split view has a handle on the hairline between the main column and the side pane.
// It is a focusable separator whose value is the side pane's width: dragged, moved with the arrow
// keys, sent to its bounds with Home and End, and put back with a double-click. SeparatorHandle
// is the same handle on its own, for a product's own two panes.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));

const bundle = async () => {
  const virtual = '\0resize-entry';
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'resize-entry',
        resolveId: (source) => (source.endsWith('resize-entry') ? virtual : null),
        load: (source) =>
          source === virtual
            ? `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { SplitView, SeparatorHandle } from ${JSON.stringify(entry)};
const side = h('p', null, 'Status and branch');
globalThis.reported = [];
function Controlled() {
  const [width, setWidth] = useState(300);
  return h(SplitView, {
    main: h('p', null, 'Body'), side, sideLabel: 'Properties', resizable: true,
    sideWidth: globalThis.frozen ? 300 : width,
    onSideWidthChange: (w) => { globalThis.reported.push(w); setWidth(w); },
  });
}
function Pair() {
  const [width, setWidth] = useState(200);
  return h('div', { id: 'pair' },
    h('div', { id: 'list' }, 'List'),
    h(SeparatorHandle, { 'aria-label': 'Resize the list', value: width, min: 100, max: 400, pane: 'before', onValueChange: setWidth }),
    h('div', null, 'Preview'),
  );
}
const app = {
  uncontrolled: () => h(SplitView, { main: h('p', null, 'Body'), side, sideLabel: 'Properties', resizable: true, minSideWidth: 200, maxSideWidth: 480 }),
  controlled: () => h(Controlled),
  pair: () => h(Pair),
}[globalThis.mode];
createRoot(document.getElementById('root')).render(h(app));`
            : null,
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'resize-entry', formats: ['iife'], name: 'Resize', fileName: 'resize' },
    },
  });
  return [out].flat()[0].output[0].code;
};

let browser;
let script;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  script = await bundle();
});
after(() => browser?.close());
beforeEach(async () => {
  page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
});

const PAIR_CSS =
  '#pair { display: flex; height: 200px } #list { width: var(--w) } #pair > :last-child { flex: 1 }';

const load = async (mode, extra = '') => {
  await page.setContent(
    withStyles(
      `<html data-scheme="light"><head><style>${PAIR_CSS}</style></head><body style="margin:0"><div id="root"></div>` +
        `<script>globalThis.mode = ${JSON.stringify(mode)}; ${extra}</script><script>${script}</script></body></html>`,
      css,
    ),
  );
  await page.getByRole('separator').waitFor();
};

const handle = () => page.getByRole('separator');
const paneWidth = () =>
  page.locator('aside').evaluate((el) => Math.round(el.getBoundingClientRect().width));
const value = async () => Number(await handle().getAttribute('aria-valuenow'));

test('the handle is a focusable separator that names its bounds and the pane width', async () => {
  await load('uncontrolled');
  const h = handle();
  assert.equal(await h.getAttribute('aria-orientation'), 'vertical');
  assert.equal(await h.getAttribute('aria-valuemin'), '200');
  assert.equal(await h.getAttribute('aria-valuemax'), '480');
  assert.equal(await h.getAttribute('aria-label'), 'Resize Properties');
  assert.equal(await value(), 260);
  assert.equal(await paneWidth(), 260);
  await page.keyboard.press('Tab');
  assert.equal(await h.evaluate((el) => el === el.ownerDocument.activeElement), true);
});

test('arrow keys move the line a step, and the side pane follows', async () => {
  await load('uncontrolled');
  await handle().focus();
  await page.keyboard.press('ArrowLeft');
  assert.equal(await paneWidth(), 276);
  assert.equal(await value(), 276);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  assert.equal(await paneWidth(), 244);
});

test('Home and End send the pane to its bounds, and a double-click puts it back', async () => {
  await load('uncontrolled');
  await handle().focus();
  await page.keyboard.press('End');
  assert.equal(await paneWidth(), 480);
  await page.keyboard.press('Home');
  assert.equal(await paneWidth(), 200);
  await handle().dblclick();
  assert.equal(await paneWidth(), 260);
  assert.equal(await value(), 260);
});

test('a double-click names the width it puts back in the same task, before the next frame', async () => {
  await load('uncontrolled');
  await handle().focus();
  await page.keyboard.press('Home');
  await handle().evaluate((el) => {
    const doc = el.ownerDocument;
    doc.addEventListener('dblclick', () =>
      doc.defaultView.queueMicrotask(() => {
        el.dataset.afterReset = JSON.stringify({
          value: Number(el.getAttribute('aria-valuenow')),
          width: Math.round(doc.querySelector('aside').getBoundingClientRect().width),
        });
      }),
    );
  });
  await handle().dblclick();
  assert.deepEqual(JSON.parse(await handle().getAttribute('data-after-reset')), {
    value: 260,
    width: 260,
  });
});

test('dragging the line resizes the pane, held past the handle and clamped at the bounds', async () => {
  await load('uncontrolled');
  const box = await handle().boundingBox();
  const x = box.x + box.width / 2;
  const y = box.y + 100;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 60, y, { steps: 4 });
  assert.equal(await paneWidth(), 320);
  await page.mouse.move(x - 600, y + 200, { steps: 4 });
  assert.equal(await paneWidth(), 480);
  await page.mouse.up();
  await page.mouse.move(x - 700, y);
  assert.equal(await paneWidth(), 480, 'a released pointer moves nothing');
});

test('a controlled view reports each width and shows the one it is given', async () => {
  await load('controlled');
  assert.equal(await paneWidth(), 300);
  await handle().focus();
  await page.keyboard.press('ArrowLeft');
  assert.equal(await paneWidth(), 316);
  assert.deepEqual(await page.evaluate(() => globalThis.reported), [316]);
});

test('a controlled view that keeps its width does not move when the handle does', async () => {
  await load('controlled', 'globalThis.frozen = true;');
  await handle().focus();
  await page.keyboard.press('ArrowLeft');
  assert.equal(await paneWidth(), 300);
  assert.equal(await value(), 300);
});

test('the focus ring is the token ring', async () => {
  await load('uncontrolled');
  await page.keyboard.press('Tab');
  const ring = await handle().evaluate((el) => {
    const view = el.ownerDocument.defaultView;
    const style = view.getComputedStyle(el);
    const probe = el.ownerDocument.createElement('i');
    probe.style.color = 'var(--os-focus)';
    el.append(probe);
    const focus = view.getComputedStyle(probe).color;
    probe.remove();
    return {
      width: style.outlineWidth,
      style: style.outlineStyle,
      color: style.outlineColor,
      focus,
    };
  });
  assert.equal(ring.style, 'solid');
  assert.equal(ring.width, '2px');
  assert.equal(ring.color, ring.focus);
});

test('a handle whose pane comes before it grows that pane toward the end', async () => {
  await load('pair');
  await handle().focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await value(), 216);
  const box = await handle().boundingBox();
  await page.mouse.move(box.x + 2, box.y + 50);
  await page.mouse.down();
  await page.mouse.move(box.x + 42, box.y + 50, { steps: 4 });
  await page.mouse.up();
  assert.equal(await value(), 256);
});
