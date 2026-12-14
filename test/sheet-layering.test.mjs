import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { withStyles } from './support/styled-html.mjs';

// A row's menu and a modal Sheet can be open together: on a tablet, a right-click selects the row,
// which opens its preview sheet, and opens the row's menu. The menu the user just asked for shows
// over the sheet and takes the click. A menu opened from inside the sheet shows over it too.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const SOURCE = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Menu, MenuItem, Sheet } from ${JSON.stringify(entry)};
function App() {
  const [sheet, setSheet] = useState(false);
  globalThis.openSheet = () => setSheet(true);
  globalThis.picked = [];
  const pick = (name) => () => globalThis.picked.push(name);
  return h('div', null,
    h(Menu, { trigger: h(Button, null, 'Row actions') },
      h(MenuItem, { onClick: pick('rename') }, 'Rename'),
    ),
    h(Sheet, { open: sheet, onOpenChange: setSheet, title: 'Preview' },
      h(Menu, { trigger: h(Button, null, 'Preview actions') },
        h(MenuItem, { onClick: pick('download') }, 'Download'),
      ),
    ),
  );
}
createRoot(document.getElementById('root')).render(h(App));`;

const bundle = async () => {
  const virtual = '\0layer-entry';
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'layer-entry',
        resolveId: (source) => (source.endsWith('layer-entry') ? virtual : null),
        load: (source) => (source === virtual ? SOURCE : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'layer-entry', formats: ['iife'], name: 'Layer', fileName: 'layer' },
    },
  });
  return [out].flat()[0].output[0].code;
};

let browser;
let script;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  script = await bundle();
});
after(() => browser?.close());

const load = async () => {
  const page = await browser.newPage({ viewport: { width: 820, height: 1180 } });
  await page.setContent(withStyles('<html><body><div id="root"></div></body></html>', css));
  await page.addScriptTag({ content: script });
  return page;
};

/** Whether the item is what a pointer at its centre lands on. */
const onTop = (item) =>
  item.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const hit = el.ownerDocument.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    return el.contains(hit);
  });

test('a row menu open when a modal sheet opens stays over the sheet and takes the click', async () => {
  const page = await load();
  await page.getByRole('button', { name: 'Row actions' }).click();
  await page.getByRole('menuitem', { name: 'Rename' }).waitFor();
  const item = page.getByText('Rename', { exact: true });
  await page.evaluate(() => globalThis.openSheet());
  await page.getByRole('dialog', { name: 'Preview' }).waitFor();
  await page.waitForTimeout(400);
  assert.equal(await item.isVisible(), true, 'the menu closed');
  assert.equal(await onTop(item), true, 'the sheet covers the menu');
  await item.click();
  assert.deepEqual(await page.evaluate(() => globalThis.picked), ['rename']);
  await page.close();
});

test('a menu opened from inside the sheet shows over it and takes the click', async () => {
  const page = await load();
  await page.evaluate(() => globalThis.openSheet());
  await page.getByRole('button', { name: 'Preview actions' }).click();
  const item = page.getByRole('menuitem', { name: 'Download' });
  await item.waitFor();
  assert.equal(await onTop(item), true, 'the sheet covers its own menu');
  await item.click();
  assert.deepEqual(await page.evaluate(() => globalThis.picked), ['download']);
  await page.close();
});
