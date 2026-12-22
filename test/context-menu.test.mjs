import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, beforeEach, test } from 'node:test';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { withStyles } from './support/styled-html.mjs';

// ContextMenu opens a menu at the pointer over its target: on a right-click, at the click, and from
// the keyboard on Shift+F10 or the ContextMenu key while the target has focus. An item runs and closes
// the menu, and focus goes back to the target.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const SOURCE = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { ContextMenu, MenuItem } from ${JSON.stringify(entry)};
window.ran = [];
createRoot(globalThis.document.getElementById('root')).render(
  h(ContextMenu, { target: h('div', { id: 'row', tabIndex: 0, 'aria-label': 'Run 4182' }, 'Run 4182') },
    h(MenuItem, { onClick: () => globalThis.ran.push('rerun') }, 'Rerun'),
    h(MenuItem, { tone: 'danger' }, 'Delete run'),
  ),
);`;

const bundle = async () => {
  const virtual = '\0context-entry';
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'context-entry',
        resolveId: (source) => (source.endsWith('context-entry') ? virtual : null),
        load: (source) => (source === virtual ? SOURCE : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'context-entry', formats: ['iife'], name: 'Entry', fileName: 'context' },
    },
  });
  return [out].flat()[0].output[0].code;
};

const PAGE = '<html><body><div id="root"></div></body></html>';
let browser;
let page;
let code;
before(async () => {
  code = await bundle();
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
beforeEach(async () => {
  page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  await page.setContent(withStyles(PAGE, css));
  await page.addScriptTag({ content: code });
  await page.locator('#row').waitFor();
});
after(() => browser?.close());

const menu = () => page.getByRole('menu');

test('a right-click opens the menu with its corner at the click', async () => {
  const row = await page.locator('#row').boundingBox();
  const at = { x: row.x + 40, y: row.y + 6 };
  await page.mouse.click(at.x, at.y, { button: 'right' });
  await menu().waitFor();
  await page.waitForTimeout(300);
  const box = await menu().boundingBox();
  assert.ok(Math.abs(box.x - at.x) <= 8, `menu left ${box.x}, click ${at.x}`);
  assert.ok(Math.abs(box.y - at.y) <= 8, `menu top ${box.y}, click ${at.y}`);
});

for (const key of ['Shift+F10', 'ContextMenu']) {
  test(`${key} on the focused target opens the menu and Escape gives focus back`, async () => {
    await page.locator('#row').focus();
    await page.keyboard.press(key);
    await menu().waitFor();
    await page.waitForFunction(() => globalThis.document.activeElement?.closest('[role="menu"]'));
    await page.keyboard.press('ArrowDown');
    await page.waitForFunction(() => globalThis.document.activeElement?.textContent === 'Rerun');
    await page.keyboard.press('Escape');
    await menu().waitFor({ state: 'hidden' });
    await page.waitForFunction(() => globalThis.document.activeElement?.id === 'row');
  });
}

// Base UI moves focus into the menu a frame after it opens. The menu takes focus in the task that
// opened it, so a key pressed at once reaches it rather than the target.
test('a key pressed as soon as the menu opens reaches the menu', async () => {
  await page.locator('#row').focus();
  const focusedAtOnce = await page.evaluate(async () => {
    const row = globalThis.document.getElementById('row');
    row.dispatchEvent(
      new globalThis.MouseEvent('contextmenu', { bubbles: true, cancelable: true }),
    );
    await new Promise((done) => globalThis.setTimeout(done));
    const active = globalThis.document.activeElement;
    active.dispatchEvent(
      new globalThis.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
    );
    return Boolean(active.closest('[role="menu"]'));
  });
  assert.equal(focusedAtOnce, true);
  await page.waitForFunction(() => globalThis.document.activeElement?.textContent === 'Rerun');
});

test('ArrowLeft and ArrowRight inside the menu leave it open', async () => {
  await page.locator('#row').focus();
  await page.keyboard.press('Shift+F10');
  await menu().waitFor();
  await page.keyboard.press('ArrowDown');
  await page.waitForFunction(() => globalThis.document.activeElement?.textContent === 'Rerun');
  for (const key of ['ArrowLeft', 'ArrowRight']) {
    await page.keyboard.press(key);
    await page.waitForTimeout(600);
    assert.equal(await menu().isVisible(), true, key);
    assert.equal(
      await page.evaluate(() => globalThis.document.activeElement?.textContent),
      'Rerun',
      key,
    );
  }
});

test('an item runs and closes the menu', async () => {
  await page.locator('#row').click({ button: 'right' });
  await page.getByRole('menuitem', { name: 'Rerun' }).click();
  await menu().waitFor({ state: 'hidden' });
  assert.deepEqual(await page.evaluate(() => globalThis.ran), ['rerun']);
});

test('the page does not show its own context menu over the target', async () => {
  const prevented = await page.evaluate(() => {
    const event = new globalThis.MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
      clientX: 20,
      clientY: 20,
    });
    globalThis.document.getElementById('row').dispatchEvent(event);
    return event.defaultPrevented;
  });
  assert.equal(prevented, true);
});

const fixture = await readFile(
  join(import.meta.dirname, '../src/components/Menu/Menu.html'),
  'utf8',
);
const script = await readFile(join(import.meta.dirname, '../dist/os.js'), 'utf8');

test('plain HTML: a right-click on the area opens its menu at the pointer', async () => {
  const plain = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  await plain.setContent(withStyles(`<html><body>${fixture}</body></html>`, css));
  await plain.addScriptTag({ content: script });
  const link = await plain.getByRole('link', { name: 'Run 4182' }).boundingBox();
  const at = { x: link.x + 10, y: link.y + 6 };
  await plain.mouse.click(at.x, at.y, { button: 'right' });
  const menu = plain.getByRole('menu');
  await menu.waitFor();
  await plain.waitForTimeout(300);
  const box = await menu.boundingBox();
  assert.ok(Math.abs(box.x - at.x) <= 8, `menu left ${box.x}, click ${at.x}`);
  assert.ok(Math.abs(box.y - at.y) <= 8, `menu top ${box.y}, click ${at.y}`);
  await plain.close();
});

test('plain HTML: Shift+F10 opens the menu, ArrowDown reaches the first item, Escape gives focus back', async () => {
  const plain = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  await plain.setContent(withStyles(`<html><body>${fixture}</body></html>`, css));
  await plain.addScriptTag({ content: script });
  await plain.getByRole('link', { name: 'Run 4182' }).focus();
  await plain.keyboard.press('Shift+F10');
  await plain.getByRole('menu').waitFor();
  await plain.keyboard.press('ArrowDown');
  await plain.waitForFunction(() => globalThis.document.activeElement?.textContent === 'Open run');
  await plain.keyboard.press('Escape');
  await plain.getByRole('menu').waitFor({ state: 'hidden' });
  await plain.waitForFunction(() => globalThis.document.activeElement?.textContent === 'Run 4182');
  await plain.close();
});

// A context menu has its top-left corner at the pointer, as the Finder's does, so the first item sits
// below the pointer rather than under it.
test('a right-click puts the menu corner on the pointer within half a pixel', async () => {
  const row = await page.locator('#row').boundingBox();
  const at = { x: row.x + 40, y: row.y + 6 };
  await page.mouse.click(at.x, at.y, { button: 'right' });
  await menu().waitFor();
  await page.waitForTimeout(300);
  const box = await menu().boundingBox();
  assert.ok(Math.abs(box.x - at.x) <= 0.5, `menu left ${box.x}, click ${at.x}`);
  assert.ok(Math.abs(box.y - at.y) <= 0.5, `menu top ${box.y}, click ${at.y}`);
});

test('plain HTML: a right-click puts the menu corner on the pointer within half a pixel', async () => {
  const plain = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  await plain.setContent(withStyles(`<html><body>${fixture}</body></html>`, css));
  await plain.addScriptTag({ content: script });
  const link = await plain.getByRole('link', { name: 'Run 4182' }).boundingBox();
  const at = { x: link.x + 10, y: link.y + 6 };
  await plain.mouse.click(at.x, at.y, { button: 'right' });
  const popup = plain.getByRole('menu');
  await popup.waitFor();
  await plain.waitForTimeout(300);
  const box = await popup.boundingBox();
  assert.ok(Math.abs(box.x - at.x) <= 0.5, `menu left ${box.x}, click ${at.x}`);
  assert.ok(Math.abs(box.y - at.y) <= 0.5, `menu top ${box.y}, click ${at.y}`);
  await plain.close();
});
