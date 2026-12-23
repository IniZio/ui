import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ENGINE, launchEngine } from './support/layout-frames.mjs';
import { bundle } from './support/react-page.mjs';
import { open, token } from './support/styled-page.mjs';

const entry = JSON.stringify(fileURLToPath(import.meta.resolve('@iniz/ui')));
const source = `import { createElement as h, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { ToastProvider, useToast } from ${entry};
function Seed() {
  const { add } = useToast();
  useEffect(() => {
    add({ text: 'Saved' });
    add({ text: 'Sent' });
  }, []);
  return null;
}
createRoot(globalThis.document.getElementById('root')).render(h(ToastProvider, null, h(Seed)));`;

let browser;
let code;
before(async () => {
  browser = await launchEngine(ENGINE);
  code = await bundle(source);
});
after(() => browser?.close());

/** The text of the toast that holds focus, or the tag of the element that does. */
const focused = (page) =>
  page.evaluate(() => {
    const el = globalThis.document.activeElement;
    return el?.closest('[class~="os-toast"]')?.textContent ?? el?.tagName;
  });

test('React: Escape on a toast focused by the pointer moves focus to the other toast', async () => {
  const page = await open(browser, '<div id="root"></div>');
  await page.addScriptTag({ content: code });
  const toasts = page.locator('[class~="os-toast"]');
  await page.waitForFunction(
    () => globalThis.document.querySelectorAll('[class~="os-toast"]').length === 2,
  );
  await toasts.filter({ hasText: 'Sent' }).getByText('Sent').click();
  assert.equal(await focused(page), 'Sent', 'the press did not focus the toast');
  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () => globalThis.document.querySelectorAll('[class~="os-toast"]').length === 1,
  );
  assert.equal(await focused(page), 'Saved');
  await page.context().close();
});

test('React: the toast that takes focus after Escape draws the focus ring, a press on a toast does not', async () => {
  const page = await open(browser, '<div id="root"></div>');
  await page.addScriptTag({ content: code });
  const toasts = page.locator('[class~="os-toast"]');
  await page.waitForFunction(
    () => globalThis.document.querySelectorAll('[class~="os-toast"]').length === 2,
  );
  const ring = () =>
    page.evaluate(() => {
      const cs = globalThis.getComputedStyle(globalThis.document.activeElement);
      return { style: cs.outlineStyle, width: cs.outlineWidth, color: cs.outlineColor };
    });
  await toasts.filter({ hasText: 'Sent' }).getByText('Sent').click();
  assert.equal(await focused(page), 'Sent', 'the press did not focus the toast');
  assert.equal((await ring()).style, 'none', 'a press on a toast drew the ring');
  await page.keyboard.press('Escape');
  await page.waitForFunction(
    () => globalThis.document.querySelectorAll('[class~="os-toast"]').length === 1,
  );
  assert.equal(await focused(page), 'Saved');
  assert.deepEqual(await ring(), {
    style: 'solid',
    width: '2px',
    color: await token(page, 'focus', 'outlineColor'),
  });
  await page.context().close();
});
