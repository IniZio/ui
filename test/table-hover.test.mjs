import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

const ROWS = [
  ['plain', ''],
  ['interactive', 'data-interactive=""'],
  ['selected', 'aria-selected="true" data-selected=""'],
  ['selected-interactive', 'aria-selected="true" data-selected="" data-interactive=""'],
  ['disabled-interactive', 'aria-disabled="true" data-disabled="" data-interactive=""'],
];
// The stylesheet is in the head from the first render, as on a real page. Added after the rows,
// it would fade every filled row in from transparent over --os-dur-state, and an early read lands
// mid-fade.
const markup = `<html data-scheme="light"><head><style>${css}</style></head><body><table class="os-table"><tbody>${ROWS.map(
  ([id, attrs]) => `<tr id="${id}" ${attrs}><td>${id}</td><td>x</td></tr>`,
).join('')}</tbody></table></body></html>`;

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.setContent(markup);
});
after(() => browser?.close());

const fill = (id) =>
  page
    .locator(`#${id}`)
    .evaluate((row) => row.ownerDocument.defaultView.getComputedStyle(row).backgroundColor);

async function fills(id) {
  await page.mouse.move(0, 0);
  const rest = await fill(id);
  await page.locator(`#${id} td`).first().hover();
  const hover = await fill(id);
  await page.mouse.down();
  const pressed = await fill(id);
  await page.mouse.up();
  return { rest, hover, pressed };
}

for (const id of ['plain', 'selected', 'disabled-interactive']) {
  test(`row "${id}" keeps its fill on hover and press`, async () => {
    const { rest, hover, pressed } = await fills(id);
    assert.equal(hover, rest);
    assert.equal(pressed, rest);
  });
}

for (const id of ['interactive', 'selected-interactive']) {
  test(`row "${id}" changes its fill on hover and again on press`, async () => {
    const { rest, hover, pressed } = await fills(id);
    assert.notEqual(hover, rest);
    assert.notEqual(pressed, hover);
  });
}
