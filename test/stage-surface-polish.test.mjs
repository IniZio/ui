import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Breadcrumb, IconButton, Textarea, TopBar } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// Two details the stage's screens show: a bare text area is an editor that fills its sheet, so it has no
// resize grip, and the pane header keeps its breadcrumb a 4px step from the favourite beside it.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const html = (body) => withStyles(`<html><body>${body}</body></html>`, css);

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
});
after(() => browser?.close());

test('a bare text area has no resize grip, a plain one keeps it', async () => {
  const resize = async (props) => {
    await page.setContent(
      html(renderToStaticMarkup(h(Textarea, { 'aria-label': 'Note', ...props }))),
    );
    return page
      .getByRole('textbox', { name: 'Note' })
      .evaluate((el) => el.ownerDocument.defaultView.getComputedStyle(el).resize);
  };
  assert.equal(await resize({ bare: true }), 'none');
  assert.equal(await resize({}), 'vertical');
});

test('the plain HTML bare text area has no resize grip', async () => {
  await page.setContent(
    html('<textarea class="os-textarea" data-bare aria-label="Note"></textarea>'),
  );
  const resize = await page
    .getByRole('textbox', { name: 'Note' })
    .evaluate((el) => el.ownerDocument.defaultView.getComputedStyle(el).resize);
  assert.equal(resize, 'none');
});

test('the pane header keeps its breadcrumb at least 4px from the favourite', async () => {
  const start = renderToStaticMarkup(
    h(TopBar, {
      variant: 'pane',
      start: [
        h(IconButton, { key: 'a', label: 'Toggle sidebar', icon: 'panel-left' }),
        h(Breadcrumb, { key: 'b', items: [{ label: 'Runs', href: '#' }], current: '#1505 Refund' }),
        h(IconButton, { key: 'c', label: 'Favourite', icon: 'star-fill', 'aria-pressed': true }),
      ],
    }),
  );
  await page.setContent(html(start));
  const gaps = await page.evaluate(() => {
    const doc = globalThis.document;
    const textBox = (el) => {
      const range = doc.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect();
    };
    const buttons = [...doc.querySelectorAll('.os-top-bar-start .os-icon-button')];
    const crumb = textBox(doc.querySelector('.os-breadcrumb-current'));
    return {
      toggleToCrumb:
        doc.querySelector('.os-breadcrumb').getBoundingClientRect().left -
        buttons[0].getBoundingClientRect().right,
      crumbToStar: buttons[1].getBoundingClientRect().left - crumb.right,
    };
  });
  assert.ok(gaps.crumbToStar >= 4, `the breadcrumb ends ${gaps.crumbToStar}px from the favourite`);
  assert.ok(gaps.toggleToCrumb >= 4, `the toggle is ${gaps.toggleToCrumb}px from the breadcrumb`);
});
