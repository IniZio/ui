import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SplitView } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// A split view centres its main column at 720px at most and pads it. With fill the main region
// is full-bleed: no cap, no padding, and its one child, such as an iframe, takes the whole region.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

const markup = (props) =>
  renderToStaticMarkup(
    h(
      'div',
      { id: 'host', style: { height: '600px', width: '1200px' } },
      h(SplitView, {
        main: h('iframe', { title: 'Viewer', srcDoc: '<p>viewer</p>' }),
        side: h('p', null, 'Comments'),
        sideLabel: 'Comments',
        ...props,
      }),
    ),
  );

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
});
after(() => browser?.close());

const measure = async (props) => {
  await page.setContent(
    withStyles(
      `<html data-scheme="light"><body style="margin:0">${markup(props)}</body></html>`,
      css,
    ),
  );
  return page.locator('#host').evaluate((host) => {
    const box = (el) => el.getBoundingClientRect();
    const side = box(host.querySelector('aside'));
    const frame = box(host.querySelector('iframe'));
    return {
      host: { width: box(host).width, height: box(host).height },
      side: side.width,
      frame: { left: frame.left, width: frame.width, height: frame.height },
    };
  });
};

test('with fill the child takes every pixel beside the side pane, top to bottom', async () => {
  const m = await measure({ fill: true });
  assert.equal(m.frame.left, 0);
  assert.equal(Math.round(m.frame.width), m.host.width - m.side);
  assert.equal(Math.round(m.frame.height), m.host.height);
});

test('without fill the child sits in a padded column of 720px at most', async () => {
  const m = await measure({});
  assert.ok(m.frame.left > 0, 'the column is centred and padded');
  assert.ok(m.frame.width <= 720 - 48);
  assert.ok(m.frame.height < m.host.height);
});
