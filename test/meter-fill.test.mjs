import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Meter } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// A meter is a 36px bar by default, for a table cell. With fill it takes the width of its parent,
// and the value text stays at the end of the row.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const page_ = (props) =>
  withStyles(
    '<html><body><div id="host" style="width:300px">' +
      renderToStaticMarkup(
        h(Meter, { kind: 'measure', value: 40, label: 'Coverage', valueText: '40%', ...props }),
      ) +
      '</div></body></html>',
    css,
  );

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage();
});
after(() => browser?.close());

const boxes = async (props) => {
  await page.setContent(page_(props));
  return page.locator('#host').evaluate((host) => {
    const width = (selector) => host.querySelector(selector)?.getBoundingClientRect().width;
    return {
      host: host.getBoundingClientRect().width,
      root: width('.os-meter'),
      bar: width('.os-meter-bar'),
      value: width('.os-meter-value'),
    };
  });
};

test('the bar is 36px wide by default', async () => {
  assert.equal((await boxes({})).bar, 36);
});

test('with fill the bar spans its parent', async () => {
  const { host, root, bar } = await boxes({ fill: true });
  assert.equal(root, host);
  assert.equal(bar, host);
});

test('with fill and a value the text sits at the end and the bar takes the rest', async () => {
  const { host, bar, value } = await boxes({ fill: true, showValue: true });
  assert.ok(value > 0);
  assert.equal(Math.round(bar + value + 8), host);
});

test('fill is opt-in, so a meter in a row still hugs its content', async () => {
  const { host, root } = await boxes({ showValue: true });
  assert.ok(root < host);
});
