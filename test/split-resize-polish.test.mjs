import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SeparatorHandle, SplitView } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// The look of a resizable split view: its side pane starts a pane's padding under the top like the main
// region, its handle's line sits on whole device pixels and lifts under the pointer.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const split = (props) =>
  renderToStaticMarkup(
    h(SplitView, {
      main: h('p', null, 'Body'),
      side: h('div', null, 'Comments'),
      sideLabel: 'Comments',
      ...props,
    }),
  );
const html = (body) =>
  withStyles(`<html><body><div style="height:400px">${body}</div></body></html>`, css);

let browser;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

const open = async (body, options = {}) => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, ...options });
  await page.setContent(html(body));
  return page;
};

test('a filled view starts its side pane a pane padding under the top', async () => {
  const page = await open(split({ fill: true }));
  const top = await page.locator('aside').evaluate((aside) => {
    const text = aside.firstElementChild.getBoundingClientRect().top;
    return text - aside.getBoundingClientRect().top;
  });
  assert.equal(top, 16);
  await page.close();
});

for (const scale of [1, 2]) {
  test(`the handle's line sits on whole device pixels at ${scale}x`, async () => {
    const page = await open(split({ fill: true, resizable: true }), { deviceScaleFactor: scale });
    const line = await page
      .getByRole('separator')
      .locator('.os-separator')
      .evaluate((el) => {
        const box = el.getBoundingClientRect();
        return { left: box.left, right: box.right };
      });
    const device = (px) => px * scale;
    assert.ok(
      Math.abs(device(line.left) - Math.round(device(line.left))) < 0.01,
      `left ${line.left}`,
    );
    assert.ok(
      Math.abs(device(line.right) - Math.round(device(line.right))) < 0.01,
      `right ${line.right}`,
    );
    await page.close();
  });
}

test('the handle lifts its line under the pointer and while it is pressed', async () => {
  const page = await open(
    '<div style="display:flex;height:40px;width:200px">' +
      renderToStaticMarkup(
        h(SeparatorHandle, {
          'aria-label': 'Resize',
          value: 240,
          min: 100,
          max: 400,
          pane: 'before',
          onValueChange: () => {},
        }),
      ) +
      '</div>',
  );
  const handle = page.getByRole('separator');
  const line = () =>
    handle
      .locator('.os-separator')
      .evaluate((el) => el.ownerDocument.defaultView.getComputedStyle(el).backgroundColor);
  const rest = await line();
  await handle.hover();
  await page.waitForTimeout(300);
  const hover = await line();
  assert.notEqual(hover, rest, 'the line does not change under the pointer');
  await page.mouse.down();
  await page.waitForTimeout(300);
  const pressed = await line();
  assert.notEqual(pressed, hover, 'the line does not change while pressed');
  await page.mouse.up();
  await page.close();
});
