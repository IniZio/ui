import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { launch, open } from './support/styled-page.mjs';

// Plain HTML: a popup whose trigger sits in a corner of the window flips on both axes when it must. Near
// the bottom-right corner of a scrolling document or a scrolling pane it opens above and to the left of
// its trigger: the page does not scroll, the popup stays inside the window and never covers its trigger.

const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const fixture = (name) =>
  readFile(new URL(`../src/components/${name}/${name}.html`, import.meta.url), 'utf8');

/** Each part's fixture, the element that holds its trigger in the page, the trigger, and the popup. */
const PARTS = [
  {
    name: 'Menu',
    mover: '#os-menu-demo-trigger',
    trigger: '#os-menu-demo-trigger',
    popup: '#os-menu-demo',
  },
  {
    name: 'Popover',
    mover: '#os-popover-demo-trigger',
    trigger: '#os-popover-demo-trigger',
    popup: '#os-popover-demo',
  },
  {
    name: 'SearchSelect',
    mover: '.os-search-select:has(#repo-trigger)',
    trigger: '#repo-trigger',
    popup: '#repo-popup',
  },
];

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

/** The fixture inside a 3000px document or a fixed pane that scrolls, with the trigger 850px down and 12px from one side. */
async function corner(part, mode, spot) {
  const page = await open(browser, await fixture(part.name));
  await page.addScriptTag({ content: script });
  await page.locator(part.mover).evaluate(
    (mover, { mode, spot }) => {
      const doc = globalThis.document;
      const pane = doc.createElement('div');
      pane.id = 'pane';
      pane.style.setProperty('position', mode === 'pane' ? 'fixed' : 'relative');
      if (mode === 'pane') {
        pane.style.setProperty('inset', '0');
        pane.style.setProperty('overflow', 'auto');
      }
      pane.append(...doc.body.childNodes);
      const spacer = doc.createElement('div');
      spacer.style.setProperty('height', '3000px');
      pane.append(spacer);
      doc.body.append(pane);
      mover.style.setProperty('position', 'absolute');
      mover.style.setProperty('top', '850px');
      mover.style.setProperty(spot, '12px');
    },
    { mode, spot },
  );
  return page;
}

const scrolls = (page) =>
  page.evaluate(() => [globalThis.scrollY, globalThis.document.getElementById('pane').scrollTop]);

for (const part of PARTS) {
  for (const mode of ['document', 'pane']) {
    for (const spot of ['right', 'left']) {
      test(`plain HTML: ${part.name} near the bottom-${spot} corner of a scrolling ${mode} opens inside the window, clear of its trigger`, async () => {
        const page = await corner(part, mode, spot);
        const trigger = page.locator(part.trigger);
        const before = await trigger.boundingBox();
        await page.mouse.click(before.x + before.width / 2, before.y + before.height / 2);
        const popup = page.locator(part.popup);
        await popup.waitFor();
        await page.waitForTimeout(400);
        assert.deepEqual(await scrolls(page), [0, 0], 'the page scrolled');
        const box = await popup.boundingBox();
        const at = await trigger.boundingBox();
        const rect = [box.x, box.y, box.x + box.width, box.y + box.height].map(Math.round);
        assert.ok(
          rect[0] >= 0 && rect[1] >= 0 && rect[2] <= 1280 && rect[3] <= 900,
          `popup ${JSON.stringify(rect)} runs past the 1280 by 900 window`,
        );
        const covers =
          rect[0] < at.x + at.width &&
          rect[2] > at.x &&
          rect[1] < at.y + at.height &&
          rect[3] > at.y;
        assert.ok(
          !covers,
          `popup ${JSON.stringify(rect)} covers its trigger at y ${Math.round(at.y)}`,
        );
        await page.context().close();
      });
    }
  }
}

test('plain HTML: a submenu at the right edge of the window opens on the left of its item, inside the window', async () => {
  const page = await open(browser, await fixture('Menu'));
  await page.addScriptTag({ content: script });
  await page.locator('#os-menu-demo-trigger').evaluate((el) => {
    el.style.setProperty('position', 'fixed');
    el.style.setProperty('top', '40px');
    el.style.setProperty('right', '12px');
  });
  await page.locator('#os-menu-demo-trigger').click();
  await page.locator('#os-menu-demo-assign').hover();
  const sub = page.locator('#os-menu-demo-assign-menu');
  await sub.waitFor();
  await page.waitForTimeout(400);
  const box = await sub.boundingBox();
  const item = await page.locator('#os-menu-demo-assign').boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= 1280, `submenu x ${box.x} runs past the window`);
  assert.ok(
    box.x + box.width <= item.x + item.width / 2,
    `submenu [${box.x}, ${box.x + box.width}] does not sit left of its item at ${item.x}`,
  );
  await page.context().close();
});
