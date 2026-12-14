import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// A split view with no side shows its main region alone, full width, with no pane, hairline or
// handle. Giving it a side later opens the pane beside the same main region: the main subtree
// stays mounted, so the element that has focus keeps it, and closing the pane keeps it too.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { SplitView } from ${JSON.stringify(entry)};
function Browse() {
  const [open, setOpen] = useState(false);
  globalThis.setPane = setOpen;
  return h('div', { id: 'host', style: { height: '600px', width: '1200px' } },
    h(SplitView, {
      fill: true,
      resizable: true,
      sideLabel: 'Preview',
      main: h('ul', null, ['a.pdf', 'b.pdf', 'c.pdf'].map((name) =>
        h('li', { key: name }, h('button', { type: 'button' }, name)),
      )),
      side: open ? h('p', null, 'Preview of b.pdf') : undefined,
    }),
  );
}
createRoot(document.getElementById('root')).render(h(Browse));`;

let browser;
let page;
before(async () => {
  const script = await bundle(SOURCE);
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.setContent(
    withStyles(
      '<html data-scheme="light"><body style="margin:0"><div id="root"></div></body></html>',
      css,
    ),
  );
  await page.addScriptTag({ content: script });
  await page.getByRole('button', { name: 'b.pdf' }).waitFor();
});
after(() => browser?.close());

const state = () =>
  page.evaluate(() => {
    const doc = globalThis.document;
    const list = doc.querySelector('#host ul');
    const button = [...doc.querySelectorAll('#host button')].find((b) => b.textContent === 'b.pdf');
    return {
      sameList: list === globalThis.list,
      sameButton: button === globalThis.button,
      focused: doc.activeElement === globalThis.button,
      pane: doc.querySelector('#host aside') !== null,
      handle: doc.querySelector('#host [role="separator"]') !== null,
      mainWidth: Math.round(list.getBoundingClientRect().width),
    };
  });

const settle = () =>
  page.evaluate(() => new Promise((r) => globalThis.requestAnimationFrame(() => r())));

test('with no side the main region is alone and takes the whole width', async () => {
  await page.evaluate(() => {
    const doc = globalThis.document;
    globalThis.list = doc.querySelector('#host ul');
    globalThis.button = [...doc.querySelectorAll('#host button')].find(
      (b) => b.textContent === 'b.pdf',
    );
  });
  await page.getByRole('button', { name: 'b.pdf' }).focus();
  const s = await state();
  assert.equal(s.pane, false);
  assert.equal(s.handle, false);
  assert.equal(s.mainWidth, 1200);
});

test('opening the pane keeps the main list mounted and focus where it was', async () => {
  await page.evaluate(() => globalThis.setPane(true));
  await page.getByRole('complementary', { name: 'Preview' }).waitFor();
  await settle();
  const s = await state();
  assert.deepEqual(
    {
      sameList: s.sameList,
      sameButton: s.sameButton,
      focused: s.focused,
      pane: s.pane,
      handle: s.handle,
    },
    { sameList: true, sameButton: true, focused: true, pane: true, handle: true },
  );
  assert.ok(s.mainWidth < 1200, 'the pane takes its width from the main region');
});

test('closing the pane keeps the main list mounted and focus where it was', async () => {
  await page.evaluate(() => globalThis.setPane(false));
  await page.getByRole('complementary', { name: 'Preview' }).waitFor({ state: 'detached' });
  await settle();
  const s = await state();
  assert.deepEqual(
    { sameList: s.sameList, sameButton: s.sameButton, focused: s.focused, pane: s.pane },
    { sameList: true, sameButton: true, focused: true, pane: false },
  );
  assert.equal(s.mainWidth, 1200);
});
