import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StatusBar } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

const html = (props) => renderToStaticMarkup(h(StatusBar, props));

test('each item is its own span and the separator is not in the text', () => {
  const out = html({ items: ['15 items', '1 selected'] });
  assert.equal(out.match(/<span class="os-status-bar-item">/g)?.length, 2);
  assert.doesNotMatch(out, /·/);
  assert.match(out, /^<div class="os-status-bar"><div class="os-status-bar-start">/);
});

test('the end slot renders only when given', () => {
  assert.doesNotMatch(html({ items: ['a'] }), /os-status-bar-end/);
  assert.match(
    html({ items: ['a'], end: h('span', null, 'z') }),
    /os-status-bar-end"><span>z<\/span>/,
  );
});

test('it is a live region only when asked', () => {
  assert.doesNotMatch(html({ items: ['a'] }), /role=/);
  assert.match(html({ items: ['a'], live: true }), /^<div [^>]*role="status"/);
});

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const fixture = await readFile(
  new URL('../src/components/StatusBar/StatusBar.html', import.meta.url),
  'utf8',
);

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.setDefaultTimeout(5000);
  await page.setContent(withStyles('<html><body>' + fixture + '</body></html>', css));
});
after(() => browser?.close());

test('the bar is 24px high with a 12px inset and muted small tabular text', async () => {
  const bar = page.locator('.os-status-bar').first();
  const m = await bar.evaluate((el) => {
    const cs = globalThis.getComputedStyle(el);
    return {
      height: el.getBoundingClientRect().height,
      left: cs.paddingLeft,
      right: cs.paddingRight,
      size: cs.fontSize,
      line: cs.lineHeight,
      nums: cs.fontVariantNumeric,
      edge: cs.boxShadow,
    };
  });
  assert.equal(m.height, 24);
  assert.equal(m.left, '12px');
  assert.equal(m.right, '12px');
  assert.equal(m.size, '12px');
  assert.equal(m.line, '16px');
  assert.match(m.nums, /tabular-nums/);
  assert.match(m.edge, /inset/);
});

test('a dot in the faint colour sits between items and not before the first', async () => {
  const [first, second] = await page
    .locator('.os-status-bar')
    .first()
    .locator('.os-status-bar-item')
    .evaluateAll((els) =>
      els.slice(0, 2).map((el) => {
        const cs = globalThis.getComputedStyle(el, '::before');
        const probe = globalThis.document.createElement('i');
        probe.style.color = 'var(--os-faint)';
        globalThis.document.body.append(probe);
        const faint = globalThis.getComputedStyle(probe).color;
        probe.remove();
        return { content: cs.content, color: cs.color, faint };
      }),
    );
  assert.equal(first.content, 'none');
  assert.equal(second.content, '"·"');
  assert.equal(second.color, second.faint);
});

test('a narrow bar cuts the items with an ellipsis and keeps the end whole', async () => {
  const bar = page.locator('.os-status-bar').nth(1);
  const r = await bar.evaluate((el) => {
    const end = el.querySelector('.os-status-bar-end');
    const start = el.querySelector('.os-status-bar-start');
    const before = end.getBoundingClientRect().width;
    el.parentElement.style.width = '160px';
    return {
      overflow: globalThis.getComputedStyle(start).textOverflow,
      cut: start.scrollWidth > start.clientWidth,
      kept: end.getBoundingClientRect().width === before,
      gap: globalThis.getComputedStyle(end).columnGap,
    };
  });
  assert.equal(r.overflow, 'ellipsis');
  assert.equal(r.cut, true);
  assert.equal(r.kept, true);
  assert.equal(r.gap, '12px');
});
