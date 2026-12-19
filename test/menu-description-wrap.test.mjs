import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { launch, open } from './support/styled-page.mjs';

// A description longer than the menu is wide wraps onto more lines while its label stays on one. Wider
// than 640px it is at most 40ch wide, so it does not stretch the popup. In a bottom sheet it wraps at
// the sheet's width and stays inside it.

const entry = JSON.stringify(fileURLToPath(import.meta.resolve('@iniz/ui')));
const source = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Menu, MenuItem } from ${entry};
createRoot(globalThis.document.getElementById('root')).render(
  h(Menu, { open: true, trigger: h('button', null, 'Open') },
    h(MenuItem, { icon: 'clock', description: 'Keeps every earlier version of the file until someone clears it by hand' }, 'Keep history'),
    h(MenuItem, { description: 'Sends a short note to everyone who follows this list when it changes' }, 'Notify followers')));`;

let browser;
let code;
before(async () => {
  browser = await launch();
  code = await bundle(source);
});
after(() => browser?.close());

const read = async (width) => {
  const page = await open(browser, '<div id="root"></div>', { width });
  await page.addScriptTag({ content: code });
  await page.getByRole('menu').waitFor();
  return page.evaluate(() => {
    const doc = globalThis.document;
    const popup = doc.querySelector('[role=menu]').getBoundingClientRect();
    return [...doc.querySelectorAll('[role=menuitem]')].map((item) => {
      const label = item.querySelector('[class*="label"]');
      const description = item.querySelector('[class*="description"]');
      const box = description.getBoundingClientRect();
      const probe = doc.createElement('span');
      probe.style.cssText = 'display:block;width:40ch';
      description.append(probe);
      const forty = probe.getBoundingClientRect().width;
      probe.remove();
      const range = doc.createRange();
      range.selectNodeContents(label.firstChild);
      return {
        popupRight: popup.right,
        right: box.right,
        width: box.width,
        height: box.height,
        lineHeight: parseFloat(globalThis.getComputedStyle(description).lineHeight),
        forty,
        labelLines: new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size,
      };
    });
  });
};

test('on a phone the description wraps at the sheet and stays inside it', async () => {
  const items = await read(390);
  assert.equal(items.length, 2);
  for (const d of items) {
    assert.ok(
      d.right <= d.popupRight,
      `description ends at ${d.right}, past the sheet at ${d.popupRight}`,
    );
    assert.ok(d.height > d.lineHeight * 1.5, `description is ${d.height}px tall, one line`);
    assert.equal(d.labelLines, 1);
  }
});

test('on a desktop the description is at most 40ch wide and the label is one line', async () => {
  const items = await read(1280);
  for (const d of items) {
    assert.ok(
      d.width <= d.forty + 0.5,
      `description is ${d.width}px wide, past 40ch (${d.forty}px)`,
    );
    assert.ok(d.height > d.lineHeight * 1.5, `description is ${d.height}px tall, one line`);
    assert.equal(d.labelLines, 1);
  }
});
