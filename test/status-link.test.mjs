import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Status } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// With an href a Status is a link for a summary in a top bar, such as "3 tasks need you": the tone
// glyph and the text in a control-high row with a hover wash and the focus ring.

const html = (props, children = 'Needs review') => renderToStaticMarkup(h(Status, props, children));

test('without href it stays a span', () => {
  assert.match(html({ tone: 'warn' }), /^<span /);
});

test('with href it is a link that keeps the tone, the glyph and its other attributes', () => {
  const out = html({ tone: 'warn', href: '#tasks', 'aria-label': '3 tasks need you' });
  assert.match(out, /^<a /);
  assert.match(out, /href="#tasks"/);
  assert.match(out, /class="os-status"/);
  assert.match(out, /data-tone="warn"/);
  assert.match(out, /data-glyph="status-warn"/);
  assert.match(out, /aria-label="3 tasks need you"/);
});

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const fixture = await readFile(
  new URL('../src/components/Status/Status.html', import.meta.url),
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

const link = () => page.locator('a.os-status[data-state="rest"]').first();
const read = (locator) =>
  locator.evaluate((el) => {
    const probe = globalThis.document.createElement('i');
    globalThis.document.body.append(probe);
    const token = (name) => {
      probe.style.background = 'var(--os-' + name + ')';
      return globalThis.getComputedStyle(probe).backgroundColor;
    };
    const cs = globalThis.getComputedStyle(el);
    const out = {
      height: el.getBoundingClientRect().height,
      left: cs.paddingLeft,
      right: cs.paddingRight,
      radius: cs.borderTopLeftRadius,
      decoration: cs.textDecorationLine,
      background: cs.backgroundColor,
      ring: cs.outlineStyle + ' ' + cs.boxShadow,
      hover: token('hover'),
      pressed: token('pressed'),
    };
    probe.remove();
    return out;
  });

test('the link is 28px high with 10px inline padding, the control radius and no underline', async () => {
  const m = await read(link());
  assert.equal(m.height, 28);
  assert.equal(m.left, '10px');
  assert.equal(m.right, '10px');
  assert.equal(m.radius, '6px');
  assert.equal(m.decoration, 'none');
  assert.equal(m.background, 'rgba(0, 0, 0, 0)');
});

test('hover washes the link and pressing deepens it', async () => {
  const el = link();
  await el.hover();
  await page.waitForTimeout(250);
  const hovered = await read(el);
  assert.equal(hovered.background, hovered.hover);
  await page.mouse.down();
  await page.waitForTimeout(250);
  const pressed = await read(el);
  await page.mouse.up();
  assert.equal(pressed.background, pressed.pressed);
});

test('the keyboard focus ring shows on the link', async () => {
  await page.mouse.move(0, 0);
  await link().focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  const m = await read(link());
  assert.notEqual(m.ring.trim(), 'none none');
});

test('a plain Status keeps its 18px line', async () => {
  const m = await read(page.locator('span.os-status[data-tone="ok"]').first());
  assert.equal(m.height, 18);
});
