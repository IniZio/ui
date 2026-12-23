import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { launch, open } from './support/styled-page.mjs';

let browser;
let page;
before(async () => {
  browser = await launch();
  const html = await readFile(
    join(import.meta.dirname, '../src/components/StatusBar/StatusBar.html'),
    'utf8',
  );
  page = await open(browser, html, { width: 390, touch: true });
});
after(() => browser?.close());

const read = () =>
  page
    .locator('.os-status-bar')
    .first()
    .evaluate((el) => {
      const cs = globalThis.getComputedStyle(el);
      const item = el.querySelector('.os-status-bar-item').getBoundingClientRect();
      return {
        paddingBottom: cs.paddingBottom,
        height: el.getBoundingClientRect().height,
        itemMiddle: item.top + item.height / 2 - el.getBoundingClientRect().top,
      };
    });

test('the bar pads its bottom edge by the safe area and keeps its content where it was', async () => {
  const flat = await read();
  assert.equal(flat.paddingBottom, '0px');
  await page.evaluate(() =>
    globalThis.document.documentElement.style.setProperty('--os-safe-bottom', '20px'),
  );
  const notched = await read();
  assert.equal(notched.paddingBottom, '20px');
  assert.equal(notched.height, flat.height + 20);
  assert.equal(notched.itemMiddle, flat.itemMiddle);
});
