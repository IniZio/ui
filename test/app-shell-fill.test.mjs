import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AppShell } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

const shell = (props) =>
  renderToStaticMarkup(
    h(
      'div',
      { style: { height: '600px', width: '900px' } },
      h(AppShell, { ...props }, h('iframe', { title: 'Viewer', srcDoc: '<p>viewer</p>' })),
    ),
  );

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
});
after(() => browser?.close());

const load = (props) =>
  page.setContent(
    withStyles(
      `<html data-scheme="light"><body style="margin:0">${shell(props)}</body></html>`,
      css,
    ),
  );

const measure = () =>
  page.locator('main').evaluate((main) => {
    const frame = main.querySelector('iframe').getBoundingClientRect();
    const pane = main.getBoundingClientRect();
    const style = main.ownerDocument.defaultView.getComputedStyle(main);
    return {
      pane: { width: pane.width, height: pane.height },
      frame: { width: frame.width, height: frame.height },
      overflowY: style.overflowY,
      gutter: style.scrollbarGutter,
    };
  });

test('a filled main region has no scroll and no gutter, and its child fills the pane', async () => {
  await load({ fill: true });
  const m = await measure();
  assert.notEqual(m.overflowY, 'auto');
  assert.notEqual(m.overflowY, 'scroll');
  assert.equal(m.gutter, 'auto');
  assert.equal(Math.round(m.frame.width), Math.round(m.pane.width));
  assert.equal(Math.round(m.frame.height), Math.round(m.pane.height));
});

test('without fill the main region still scrolls on its own and keeps its gutter', async () => {
  await load({});
  const m = await measure();
  assert.equal(m.overflowY, 'auto');
  assert.match(m.gutter, /stable/);
  assert.ok(m.frame.width < m.pane.width, 'the child keeps its own size');
});
