import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { record, slowMotion, stop } from './support/popup-frames.mjs';
import { bundle } from './support/react-page.mjs';
import { launch, open } from './support/styled-page.mjs';

// A menu, its submenu, a context menu and a SearchSelect opened or closed from the keyboard show at
// once: the first visible frame after the key is at full scale and opacity, and a close leaves no fading
// frame. Opened with the pointer they still grow.

const entry = JSON.stringify(fileURLToPath(import.meta.resolve('@iniz/ui')));
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');

const source = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ContextMenu, Menu, MenuItem, MenuSubmenu, SearchSelect } from ${entry};
const items = () => [
  h(MenuItem, { key: 'a' }, 'Rerun'),
  h(MenuSubmenu, { key: 'b', label: 'Assign to' }, h(MenuItem, null, 'Sam Kade'), h(MenuItem, null, 'Ines Varga')),
  h(MenuItem, { key: 'c' }, 'Export logs'),
];
const repos = Array.from({ length: 10 }, (_, i) => ({ value: 'r' + i, label: 'example-org/repository-' + i }));
function Select() {
  const [value, setValue] = useState('r0');
  return h(SearchSelect, { items: repos, value, onValueChange: setValue, label: 'Repository' });
}
createRoot(globalThis.document.getElementById('root')).render(h('div', { style: { padding: '40px', display: 'flex', gap: '40px' } },
  h(Menu, { trigger: h('button', { id: 'trigger' }, 'Run actions') }, items()),
  h(ContextMenu, { target: h('div', { id: 'area', tabIndex: 0 }, 'Run 4182') }, items()),
  h(Select)));`;

let browser;
let code;
before(async () => {
  browser = await launch();
  code = await bundle(source);
});
after(() => browser?.close());

const reactPage = async () => {
  const page = await open(browser, '<div id="root"></div>');
  await page.addScriptTag({ content: code });
  await page.locator('#trigger').waitFor();
  await slowMotion(page);
  return page;
};

/** The visible frames of the popup the selector names while the act runs, after a settle. */
async function framesOf(page, selector, act) {
  await record(page, selector);
  await act();
  await page.waitForTimeout(1200);
  return stop(page);
}

const atRest = (frame) => frame.opacity === 1 && Math.abs(frame.scale - 1) < 0.001;
const describe = (frame) => `opacity ${frame.opacity}, scale ${frame.scale.toFixed(3)}`;

/** Asserts an open from the keyboard shows at full size on its first frame, and a close leaves no fading frame. */
async function instant(page, selector, open, close) {
  const [opened] = await framesOf(page, selector, open);
  assert.ok(opened?.length, 'the popup did not show');
  assert.ok(
    atRest(opened[0]),
    `opened by a key, the first visible frame is at ${describe(opened[0])}`,
  );
  const [closing = []] = await framesOf(page, selector, close);
  const fading = closing.find((frame) => !atRest(frame));
  assert.equal(
    fading,
    undefined,
    fading && `closed by a key, a frame shows at ${describe(fading)}`,
  );
}

for (const key of ['Enter', 'ArrowDown', 'ArrowUp']) {
  test(`React: a menu opened with ${key} and closed with Escape does not animate`, async () => {
    const page = await reactPage();
    await page.locator('#trigger').focus();
    await instant(
      page,
      '.os-menu-popup',
      () => page.keyboard.press(key),
      () => page.keyboard.press('Escape'),
    );
    await page.context().close();
  });
}

test('React: a submenu opened with ArrowRight and closed with ArrowLeft does not animate', async () => {
  const page = await reactPage();
  await page.locator('#trigger').focus();
  await page.keyboard.press('Enter');
  await page.getByRole('menuitem', { name: 'Rerun' }).waitFor();
  await page.waitForTimeout(300);
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction(() => globalThis.document.activeElement?.textContent === 'Assign to');
  await instant(
    page,
    '.os-menu-popup[data-submenu]',
    () => page.keyboard.press('ArrowRight'),
    () => page.keyboard.press('ArrowLeft'),
  );
  await page.context().close();
});

test('React: a context menu opened with Shift+F10 and closed with Escape does not animate', async () => {
  const page = await reactPage();
  await page.locator('#area').focus();
  await instant(
    page,
    '.os-menu-popup',
    () => page.keyboard.press('Shift+F10'),
    () => page.keyboard.press('Escape'),
  );
  await page.context().close();
});

test('React: a context menu opened with the ContextMenu key and closed with Escape does not animate', async () => {
  const page = await reactPage();
  await page.locator('#area').focus();
  await instant(
    page,
    '.os-menu-popup',
    () => page.keyboard.press('ContextMenu'),
    () => page.keyboard.press('Escape'),
  );
  await page.context().close();
});

test('React: a SearchSelect opened with ArrowDown and closed with Escape does not animate', async () => {
  const page = await reactPage();
  await page.locator('.os-search-select-trigger').focus();
  await instant(
    page,
    '.os-search-select-popup',
    () => page.keyboard.press('ArrowDown'),
    () => page.keyboard.press('Escape'),
  );
  await page.context().close();
});

for (const [name, trigger, popup] of [
  ['menu', '#trigger', '.os-menu-popup'],
  ['SearchSelect', '.os-search-select-trigger', '.os-search-select-popup'],
]) {
  test(`React: a ${name} opened with the pointer still grows`, async () => {
    const page = await reactPage();
    const box = await page.locator(trigger).boundingBox();
    const [opened] = await framesOf(page, popup, () =>
      page.mouse.click(box.x + box.width / 2, box.y + box.height / 2),
    );
    assert.ok(opened?.length, 'the popup did not show');
    assert.ok(!atRest(opened[0]), `opened by the pointer, the first frame is already at rest`);
    await page.context().close();
  });
}

for (const key of ['Enter', 'ArrowDown']) {
  test(`plain HTML: a menu opened with ${key} and closed with Escape does not animate`, async () => {
    const markup = await readFile(
      new URL('../src/components/Menu/Menu.html', import.meta.url),
      'utf8',
    );
    const page = await open(browser, markup);
    await page.addScriptTag({ content: script });
    await slowMotion(page);
    await page.locator('#os-menu-demo-trigger').focus();
    await instant(
      page,
      '#os-menu-demo',
      () => page.keyboard.press(key),
      () => page.keyboard.press('Escape'),
    );
    await page.context().close();
  });
}
