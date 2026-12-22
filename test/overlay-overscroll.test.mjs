import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { launch, open } from './support/styled-page.mjs';

const entry = JSON.stringify(fileURLToPath(import.meta.resolve('@iniz/ui')));
const source = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Dialog, Popover } from ${entry};
createRoot(globalThis.document.getElementById('root')).render(h('div', null,
  h(Dialog, { open: true, title: 'Rename', text: 'Give it a new name.' }, h('input', { 'aria-label': 'Name' })),
  h(Popover, { open: true, title: 'Display', trigger: h('button', null, 'View') }, h('p', null, 'Options'))));`;

const SCROLL_AREAS = {
  dialog: '[class*="os-dialog-body"]',
  popover: '[class*="os-popover-popup"]',
};
const fixture = (name) =>
  readFile(join(import.meta.dirname, '../src/components', name, name + '.html'), 'utf8');

let browser;
let code;
let html;
before(async () => {
  browser = await launch();
  code = await bundle(source);
  html = (await Promise.all([fixture('Dialog'), fixture('Popover')])).join('');
});
after(() => browser?.close());

const read = (page, selector) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => globalThis.getComputedStyle(el).overscrollBehaviorY);

for (const width of [1280, 390]) {
  for (const [part, selector] of Object.entries(SCROLL_AREAS)) {
    test(`the ${part} scroll area contains overscroll at ${width}px, in React`, async () => {
      const page = await open(browser, '<div id="root"></div>', { width });
      await page.addScriptTag({ content: code });
      await page.locator(selector).first().waitFor();
      assert.equal(await read(page, selector), 'contain');
    });

    test(`the ${part} scroll area contains overscroll at ${width}px, in plain HTML`, async () => {
      const page = await open(browser, html, { width });
      assert.equal(
        await read(page, selector.replace('[class*="', '.').replace('"]', '')),
        'contain',
      );
    });
  }
}
