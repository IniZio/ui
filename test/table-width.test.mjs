import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { withStyles } from './support/styled-html.mjs';

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const WIDTHS = { xs: 64, sm: 96, md: 144, lg: 224, xl: 288 };
// A fill column takes the spare width, so the fixed columns keep theirs.
const FILL = '<th scope="col" data-width="fill">fill</th>';

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const heads = Object.keys(WIDTHS)
    .map((w) => `<th scope="col" data-width="${w}">${w}</th>`)
    .join('');
  const cells = Object.keys(WIDTHS)
    .map((w) => `<td data-width="${w}">cell</td>`)
    .join('');
  await page.setContent(
    withStyles(
      `<html data-scheme="light"><body><table class="os-table"><thead><tr>${heads}${FILL}</tr></thead><tbody><tr>${cells}</tr></tbody></table></body></html>`,
      css,
    ),
  );
});
after(() => browser?.close());

test('each width option sets the column to its pixel width, xl at 288', async () => {
  const widths = await page
    .locator('th')
    .evaluateAll((ths) =>
      Object.fromEntries(ths.map((th) => [th.dataset.width, th.getBoundingClientRect().width])),
    );
  delete widths.fill;
  assert.deepEqual(widths, WIDTHS);
});
