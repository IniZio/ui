import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { launch, open } from './support/styled-page.mjs';

const entry = JSON.stringify(fileURLToPath(import.meta.resolve('@iniz/ui')));
const source = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Dialog, EmptyState, ErrorState, Menu, MenuItem, PageHead, Popover } from ${entry};
const t = globalThis.LONG;
const parts = {
  dialog: () => h(Dialog, { open: true, title: t, text: t }),
  'empty state': () => h(EmptyState, { title: t, text: t }),
  'error state': () => h(ErrorState, { title: t, text: t }),
  'page head': () => h(PageHead, { title: 'Runs', description: t }),
  popover: () => h(Popover, { open: true, title: t, trigger: h('button', null, 'View') }, h('p', null, 'Options')),
  menu: () => h(Menu, { open: true, trigger: h('button', null, 'Open') }, h(MenuItem, { description: t }, 'Keep history')),
};
createRoot(globalThis.document.getElementById('root')).render(parts[globalThis.PART]());`;

const PARTS = {
  dialog: '.os-dialog-popup',
  'empty state': '.os-empty-state',
  'error state': '.os-error-state',
  'page head': '.os-page-head',
  popover: '.os-popover-popup',
  menu: '.os-menu-popup',
};
const LONG = {
  'a 200-character word': 'x'.repeat(200),
  'a very long sentence':
    'Every run in the nightly regression keeps its logs, traces and screenshots until someone clears them by hand. '.repeat(
      6,
    ),
};

let browser;
let code;
before(async () => {
  browser = await launch();
  code = await bundle(source);
});
after(() => browser?.close());

for (const width of [1280, 390]) {
  for (const [part, selector] of Object.entries(PARTS)) {
    for (const [what, text] of Object.entries(LONG)) {
      test(`the ${part} holds ${what} at ${width}px`, async () => {
        const page = await open(
          browser,
          '<div id="root" style="width: 320px; max-width: 100%"></div>',
          { width },
        );
        await page.addScriptTag({
          content: `globalThis.PART = ${JSON.stringify(part)}; globalThis.LONG = ${JSON.stringify(text)};`,
        });
        await page.addScriptTag({ content: code });
        await page.locator(selector).first().waitFor();
        const widths = await page
          .locator(selector)
          .first()
          .evaluate((el) => ({
            part: [el.scrollWidth, el.clientWidth],
            page: [
              globalThis.document.documentElement.scrollWidth,
              globalThis.document.documentElement.clientWidth,
            ],
          }));
        assert.ok(widths.part[0] <= widths.part[1], `the part scrolls sideways: ${widths.part}`);
        assert.ok(widths.page[0] <= widths.page[1], `the page scrolls sideways: ${widths.page}`);
      });
    }
  }
}
