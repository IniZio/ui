import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { List, ListItem, Skeleton } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// A Skeleton that stands in for a row's title while it loads takes the width the title would:
// a full one runs to the meta, a short one is a share of that. It never collapses to nothing.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 800, height: 600 } });
});
after(() => browser?.close());

const measure = async (item) => {
  const markup = renderToStaticMarkup(
    h('div', { id: 'host', style: { width: '400px' } }, h(List, null, h(ListItem, item))),
  );
  await page.setContent(
    withStyles(`<html data-scheme="light"><body style="margin:0">${markup}</body></html>`, css),
  );
  return page.locator('#host').evaluate((host) => {
    const w = (sel) => host.querySelector(sel)?.getBoundingClientRect().width ?? 0;
    return {
      skeleton: w('.os-list-title > .os-skeleton'),
      title: w('.os-list-title'),
      row: w('.os-list-row'),
    };
  });
};

for (const layout of ['row', 'stacked', 'inbox', 'step']) {
  test(`a full Skeleton title in a ${layout} row fills the title's free width`, async () => {
    const m = await measure({
      layout,
      leading: h(Skeleton, { variant: 'circle', size: 'sm' }),
      title: h(Skeleton, { length: 'full' }),
      meta: '2m',
    });
    assert.ok(m.skeleton > 100, `skeleton is ${m.skeleton}px wide`);
    assert.equal(m.skeleton, m.title);
  });
}

test('a short Skeleton title is a share of the free width, beside a summary', async () => {
  const full = await measure({ title: h(Skeleton, { length: 'full' }), meta: '2m' });
  const short = await measure({
    title: h(Skeleton, { length: 'short' }),
    summary: h(Skeleton, { length: 'long' }),
    meta: '2m',
  });
  assert.ok(short.skeleton > 20, `short skeleton is ${short.skeleton}px wide`);
  assert.ok(short.skeleton < full.skeleton);
});
