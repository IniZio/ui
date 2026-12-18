import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { launch, open } from './support/styled-page.mjs';

// A menu popup reserves the glyph column for every item when any item in it has a glyph, so all labels
// start on one line. A popup with no glyph keeps the label at the item's padding, and headings never move.

const entry = JSON.stringify(fileURLToPath(import.meta.resolve('@iniz/ui')));
const head = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Menu, MenuCheckboxItem, MenuItem, MenuRadioGroup, MenuRadioItem, MenuSubmenu } from ${entry};
const render = (...children) =>
  createRoot(globalThis.document.getElementById('root')).render(
    h(Menu, { open: true, trigger: h('button', null, 'Open') }, ...children));`;

const body = (icon) => `
  h(MenuItem, { icon: ${icon('play')} }, 'Rerun'),
  h(MenuCheckboxItem, { defaultChecked: true }, 'Withhold from viewers'),
  h(MenuRadioGroup, { label: 'Sort by', defaultValue: 'a' },
    h(MenuRadioItem, { value: 'a' }, 'Updated'),
    h(MenuRadioItem, { value: 'b', description: 'Urgent first' }, 'Priority')),
  h(MenuSubmenu, { label: 'Move to' },
    h(MenuItem, null, 'Archive'),
    h(MenuItem, null, 'Trash')),
  h(MenuItem, { icon: ${icon('box')} }, 'Archive')`;

const mixed = head + `render(${body((n) => JSON.stringify(n))});`;
const plain = head + `render(${body(() => 'undefined')});`;

// Where a label starts inside its popup, and where the heading starts, measured on the code before
// the glyph column existed (b15c81a): popup padding plus item padding, 4 + 8 on desktop, 8 + 8 in a sheet.
const PLAIN_LABEL = { desktop: 12, phone: 16 };
const near = (a, b, why) => assert.ok(Math.abs(a - b) <= 0.5, `${why}: ${a} vs ${b}`);

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const read = (page) =>
  page.evaluate(() => {
    const rects = (root, sel) =>
      [...root.querySelectorAll(sel)].map((el) => el.getBoundingClientRect());
    const popup = globalThis.document.querySelector('[role=menu]');
    const left = popup.getBoundingClientRect().left;
    const rel = (list) => list.map((r) => r.left - left);
    return {
      labels: rel(rects(popup, '[role^=menuitem] > [class*="label"]')),
      headings: rel(rects(popup, '[class*="heading"]')),
    };
  });

for (const [where, width] of [
  ['desktop', 1280],
  ['phone', 390],
]) {
  for (const scheme of ['light', 'dark']) {
    const page = async (source) => {
      const p = await open(browser, '<div id="root"></div>', { width, scheme });
      await p.addScriptTag({ content: await bundle(source) });
      await p.getByRole('menu').waitFor();
      return p;
    };

    test(`a menu with one glyph puts every label on one line, with ${scheme} on ${where}`, async () => {
      const got = await read(await page(mixed));
      assert.ok(got.labels.length === 6, 'not every kind of item rendered');
      for (const l of got.labels) near(l, got.labels[0], 'label edge');
      assert.ok(got.labels[0] > PLAIN_LABEL[where] + 8, 'no glyph column reserved');
    });

    test(`a menu with no glyph keeps its labels where they were, with ${scheme} on ${where}`, async () => {
      const got = await read(await page(plain));
      for (const l of got.labels) near(l, PLAIN_LABEL[where], 'label edge');
    });

    test(`headings keep their edge in both, with ${scheme} on ${where}`, async () => {
      const a = await read(await page(mixed));
      const b = await read(await page(plain));
      assert.deepEqual(a.headings, b.headings);
      assert.equal(a.headings.length, 1);
    });

    test(`a submenu is judged on its own, with ${scheme} on ${where}`, async () => {
      const p = await page(mixed);
      await p.getByRole('menuitem', { name: 'Move to' }).click();
      await p.getByRole('menuitem', { name: 'Trash' }).waitFor();
      const sub = await p.evaluate(() => {
        const popup = globalThis.document.querySelector('[data-submenu]');
        const left = popup.getBoundingClientRect().left;
        return [...popup.querySelectorAll('[role^=menuitem] > [class*="label"]')].map(
          (el) => el.getBoundingClientRect().left - left,
        );
      });
      assert.equal(sub.length, 2);
      for (const l of sub) near(l, PLAIN_LABEL[where], 'submenu label edge');
    });
  }
}
