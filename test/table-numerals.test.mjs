import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { withStyles } from './support/styled-html.mjs';

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

const markup = `<html data-scheme="light"><body><table class="os-table"><tbody><tr>
<td id="text">dev-repo-000</td>
<td id="muted" data-kind="muted">2 min ago</td>
<td id="end" data-align="end">4m 12s</td>
<td id="numeric" data-kind="numeric">12</td>
<td id="id" data-kind="id">#1491</td>
</tr></tbody></table></body></html>`;

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage();
  await page.setContent(withStyles(markup, css));
});
after(() => browser?.close());

const numerals = (selector) =>
  page
    .locator(selector)
    .evaluate((el) => el.ownerDocument.defaultView.getComputedStyle(el).fontVariantNumeric);

test('the table root and text cells keep the font default figures', async () => {
  assert.equal(await numerals('table.os-table'), 'normal');
  assert.equal(await numerals('#text'), 'normal');
  assert.equal(await numerals('#muted'), 'normal');
});

test('an id cell is set in the text face with tabular figures, as the design language says', async () => {
  const face = (selector) =>
    page
      .locator(selector)
      .evaluate((el) => el.ownerDocument.defaultView.getComputedStyle(el).fontFamily);
  assert.equal(await numerals('#id'), 'tabular-nums');
  assert.equal(await face('#id'), await face('#text'));
  assert.doesNotMatch(await face('#id'), /mono/i);
});

test('end-aligned and numeric cells set tabular figures', async () => {
  assert.equal(await numerals('#end'), 'tabular-nums');
  assert.equal(await numerals('#numeric'), 'tabular-nums');
});
