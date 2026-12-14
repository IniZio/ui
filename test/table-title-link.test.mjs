import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Table, TableCell, TableRow, TableTitle, Tag } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// A TableTitle with an href is a link: the title text becomes an a with the title's look and its
// ellipsis, and the labels stay outside it. The row is not a link; a click on the row stays the
// caller's.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const html = (element) => renderToStaticMarkup(element);

test('an href renders the title text as a link with the link attributes, labels after it', () => {
  const out = html(
    h(
      TableTitle,
      {
        href: '/f/report.pdf',
        target: '_blank',
        rel: 'noopener',
        download: 'report.pdf',
        labels: h(Tag, null, 'new'),
      },
      'report.pdf',
    ),
  );
  assert.match(
    out,
    /^<span class="os-table-title"><a class="os-table-title-text" href="\/f\/report.pdf" target="_blank" rel="noopener" download="report.pdf">report.pdf<\/a><span class="os-table-labels">/,
  );
});

test('with no href the title text stays a span', () => {
  assert.match(
    html(h(TableTitle, null, 'report.pdf')),
    /<span class="os-table-title-text">report.pdf<\/span>/,
  );
});

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1280, height: 600 } });
});
after(() => browser?.close());

const LONG = 'Quarterly ledger reconciliation across every region and settlement window.pdf';

test('the link keeps the title colour, weight and ellipsis, with no underline at rest', async () => {
  const row = (props) =>
    h(
      TableRow,
      null,
      h(TableCell, { part: 'title' }, h(TableTitle, props, LONG)),
      h(TableCell, { width: 'md' }, 'PDF'),
    );
  const markup = html(
    h(
      'div',
      { id: 'host', style: { width: '400px' } },
      h(Table, { 'aria-label': 'Files' }, h('tbody', null, row({}), row({ href: '/f' }))),
    ),
  );
  await page.setContent(
    withStyles(`<html data-scheme="light"><body style="margin:0">${markup}</body></html>`, css),
  );
  const [plain, link] = await page.locator('.os-table-title-text').evaluateAll((els) =>
    els.map((el) => {
      const s = globalThis.getComputedStyle(el);
      return {
        tag: el.tagName,
        color: s.color,
        weight: s.fontWeight,
        size: s.fontSize,
        decoration: s.textDecorationLine,
        overflow: s.textOverflow,
        cut: el.scrollWidth > el.clientWidth,
        height: el.getBoundingClientRect().height,
      };
    }),
  );
  assert.equal(link.tag, 'A');
  assert.deepEqual({ ...link, tag: 'SPAN' }, plain);
  assert.equal(link.decoration, 'none');
  assert.equal(link.overflow, 'ellipsis');
  assert.equal(link.cut, true);
});
