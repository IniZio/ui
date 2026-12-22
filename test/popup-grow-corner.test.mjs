import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { drift, origins, record, slowMotion, stop } from './support/popup-frames.mjs';
import { bundle } from './support/react-page.mjs';
import { launch, open } from './support/styled-page.mjs';

// A popup grows from the point where it meets its trigger, wherever it lands: under or above it, lined up
// with its start or its end edge, a submenu on either side of its item, a context menu on any side of the
// pointer. That point stays within half a pixel while it grows, and the popup keeps one transform origin
// from its first visible frame, in React and in plain HTML.

const entry = JSON.stringify(fileURLToPath(import.meta.resolve('@iniz/ui')));
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const fixture = (name) =>
  readFile(new URL(`../src/components/${name}/${name}.html`, import.meta.url), 'utf8');

const PLACES = {
  'top-left': { left: '40px', top: '40px' },
  'bottom-left': { left: '40px', bottom: '12px' },
  'bottom-right': { right: '12px', bottom: '12px' },
  'top-right': { right: '12px', top: '40px' },
};

const source = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ContextMenu, Menu, MenuItem, MenuSubmenu, Popover, SearchSelect } from ${entry};
const scene = globalThis.__scene;
const items = () => [
  h(MenuItem, { key: 'a' }, 'Rerun'),
  h(MenuItem, { key: 'b' }, 'Pause'),
  h(MenuSubmenu, { key: 'c', label: 'Assign to' }, h(MenuItem, null, 'Sam Kade'), h(MenuItem, null, 'Ines Varga')),
  h(MenuItem, { key: 'd' }, 'Export logs'),
];
const repos = Array.from({ length: 10 }, (_, i) => ({ value: 'r' + i, label: 'example-org/repository-' + i }));
function Select() {
  const [value, setValue] = useState('r0');
  return h(SearchSelect, { items: repos, value, onValueChange: setValue, label: 'Repository' });
}
const at = h('div', { style: { position: 'fixed', ...scene.place } },
  scene.part === 'Menu' ? h(Menu, { trigger: h('button', { id: 'trigger' }, 'Run actions') }, items())
  : scene.part === 'Popover' ? h(Popover, { trigger: h('button', { id: 'trigger' }, 'Display'), title: 'Display', align: scene.align ?? 'start' }, h('p', null, 'Show passed runs'))
  : h(Select));
const area = h(ContextMenu, { target: h('div', { id: 'area', tabIndex: 0, style: { position: 'fixed', inset: 0 } }, 'Run 4182') }, items());
createRoot(globalThis.document.getElementById('root')).render(scene.part === 'ContextMenu' ? area : at);`;

let browser;
let code;
before(async () => {
  browser = await launch();
  code = await bundle(source);
});
after(() => browser?.close());

const rectOf = (box) => [box.x, box.y, box.x + box.width, box.y + box.height];

/** Records the popup the selector names while the act opens it, slowed to a fifth, and checks how it grows. */
async function grows(page, selector, act, anchor, options) {
  await slowMotion(page);
  await record(page, selector);
  await act();
  await page.waitForTimeout(1400);
  const [frames] = await stop(page);
  assert.ok(frames?.length > 1, 'no visible frames');
  const point = typeof anchor === 'function' ? await anchor() : anchor;
  const moved = drift(frames, point, options);
  assert.ok(
    moved <= 0.5,
    `the corner at the trigger travels ${moved.toFixed(1)}px while the popup grows`,
  );
  assert.deepEqual(origins(frames).length, 1, `the origin changes: ${origins(frames).join(' → ')}`);
}

const reactPage = async (scene) => {
  const page = await open(browser, '<div id="root"></div>');
  await page.evaluate((s) => (globalThis.__scene = s), scene);
  await page.addScriptTag({ content: code });
  await page
    .locator(scene.part === 'ContextMenu' ? '#area' : '#trigger, .os-search-select-trigger')
    .first()
    .waitFor();
  return page;
};

const PLAIN = {
  Menu: {
    trigger: '#os-menu-demo-trigger',
    mover: '#os-menu-demo-trigger',
    popup: '#os-menu-demo',
  },
  Popover: {
    trigger: '#os-popover-demo-trigger',
    mover: '#os-popover-demo-trigger',
    popup: '#os-popover-demo',
  },
  SearchSelect: {
    trigger: '#repo-trigger',
    mover: '.os-search-select:has(#repo-trigger)',
    popup: '#repo-popup',
  },
};

const plainPage = async (name, place) => {
  const part = PLAIN[name];
  const page = await open(browser, await fixture(name));
  await page.addScriptTag({ content: script });
  await page.locator(part.mover).evaluate((el, spot) => {
    el.style.setProperty('position', 'fixed');
    for (const [k, v] of Object.entries(spot)) el.style.setProperty(k, v);
  }, place);
  return page;
};

const click = (page, locator) => async () => {
  const box = await locator.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
};

for (const [place, spot] of Object.entries(PLACES)) {
  for (const name of ['Menu', 'Popover', 'SearchSelect']) {
    test(`React: ${name} at the ${place} grows from its trigger`, async () => {
      const page = await reactPage({ part: name, place: spot });
      const trigger = page.locator('#trigger, .os-search-select-trigger').first();
      const anchor = rectOf(await trigger.boundingBox());
      await grows(
        page,
        `.os-${name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}-popup`,
        click(page, trigger),
        anchor,
      );
      await page.context().close();
    });
    test(`plain HTML: ${name} at the ${place} grows from its trigger`, async () => {
      const page = await plainPage(name, spot);
      const trigger = page.locator(PLAIN[name].trigger);
      const anchor = rectOf(await trigger.boundingBox());
      await grows(page, PLAIN[name].popup, click(page, trigger), anchor);
      await page.context().close();
    });
  }
}

for (const align of ['end', 'center']) {
  test(`React: a Popover aligned to its trigger's ${align} grows from its trigger`, async () => {
    const page = await reactPage({ part: 'Popover', place: { left: '560px', top: '40px' }, align });
    const trigger = page.locator('#trigger');
    const anchor = rectOf(await trigger.boundingBox());
    await grows(page, '.os-popover-popup', click(page, trigger), anchor, {
      centred: align === 'center',
    });
    await page.context().close();
  });
}

for (const [place, spot] of Object.entries({
  'top-left': PLACES['top-left'],
  'top-right': PLACES['top-right'],
})) {
  test(`React: a submenu of a menu at the ${place} grows from its item`, async () => {
    const page = await reactPage({ part: 'Menu', place: spot });
    await page.locator('#trigger').click();
    const item = page.getByRole('menuitem', { name: 'Assign to' });
    await item.waitFor();
    await page.waitForTimeout(400);
    const anchor = rectOf(await item.boundingBox());
    await grows(page, '.os-menu-popup[data-submenu]', () => item.hover(), anchor);
    await page.context().close();
  });
  test(`plain HTML: a submenu of a menu at the ${place} grows from its item`, async () => {
    const page = await plainPage('Menu', spot);
    await page.locator('#os-menu-demo-trigger').click();
    const item = page.locator('#os-menu-demo-assign');
    await page.waitForTimeout(400);
    const anchor = rectOf(await item.boundingBox());
    await grows(page, '#os-menu-demo-assign-menu', () => item.hover(), anchor);
    await page.context().close();
  });
}

for (const [where, point] of Object.entries({
  'top-left': [80, 80],
  'bottom-right': [1250, 880],
})) {
  test(`React: a context menu opened near the ${where} corner grows from the pointer`, async () => {
    const page = await reactPage({ part: 'ContextMenu' });
    const act = () => page.mouse.click(point[0], point[1], { button: 'right' });
    await grows(page, '.os-menu-popup', act, [point[0], point[1], point[0], point[1]]);
    await page.context().close();
  });
}
