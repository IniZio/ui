import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Sidebar } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// railCount="number" shows an unread count in the rail as a small numbered badge at the glyph's top
// corner, in the accent colours of the unfolded unread count. The default stays the dot.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

const groups = [
  {
    links: [
      { label: 'Inbox', href: '#', icon: 'inbox', count: 3, unread: true },
      { label: 'Alerts', href: '#', icon: 'bell', count: 120, unread: true, current: true },
      { label: 'Runs', href: '#', icon: 'play', count: 36 },
    ],
  },
];
const markup = (props) => renderToStaticMarkup(h(Sidebar, { groups, ...props }));

let browser;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

async function open(html, width = 1280) {
  const page = await browser.newPage({ viewport: { width, height: 700 } });
  page.setDefaultTimeout(5000);
  await page.setContent(withStyles('<html><body>' + html + '</body></html>', css));
  return page;
}

const badge = (page, label) =>
  page.locator('.os-sidebar-link', { hasText: label }).locator('.os-sidebar-count');

const read = (locator) =>
  locator.evaluate((el) => {
    const probe = globalThis.document.createElement('i');
    globalThis.document.body.append(probe);
    const token = (name) => {
      probe.style.background = 'var(--os-' + name + ')';
      return globalThis.getComputedStyle(probe).backgroundColor;
    };
    const cs = globalThis.getComputedStyle(el);
    const box = el.getBoundingClientRect();
    const link = el.closest('.os-sidebar-link');
    const lb = link.getBoundingClientRect();
    const gb = link.querySelector('svg').getBoundingClientRect();
    const out = {
      width: box.width,
      height: box.height,
      background: cs.backgroundColor,
      color: cs.color,
      size: cs.fontSize,
      weight: cs.fontWeight,
      radius: parseFloat(cs.borderTopLeftRadius),
      numerals: cs.fontVariantNumeric,
      shadow: cs.boxShadow,
      before: globalThis.getComputedStyle(el, '::before').content,
      fill: token('accent-fill'),
      onAccent: token('on-accent'),
      bg: token('bg'),
      current: token('nav-current'),
      boxLeft: box.left,
      boxTop: box.top,
      boxRight: box.right,
      linkRight: lb.right,
      glyphTop: gb.top,
      glyphLeft: gb.left,
      glyphRight: gb.right,
    };
    probe.remove();
    return out;
  });

test('the option renders data-rail-count only when it is number', () => {
  assert.match(markup({ rail: true, railCount: 'number' }), /data-rail-count="number"/);
  assert.doesNotMatch(markup({ rail: true }), /data-rail-count/);
  assert.doesNotMatch(markup({ rail: true, railCount: 'dot' }), /data-rail-count/);
});

test('the default rail still shows an unread count as a 6px dot', async () => {
  const page = await open(markup({ rail: true }));
  const m = await read(badge(page, 'Inbox'));
  assert.equal(m.width, 6);
  assert.equal(m.height, 6);
});

test('in the rail an unread count is a 15px accent badge with 10px numerals at the glyph corner', async () => {
  const page = await open(markup({ rail: true, railCount: 'number' }));
  const m = await read(badge(page, 'Inbox'));
  assert.equal(m.height, 15);
  assert.ok(m.width >= 15);
  assert.equal(m.size, '10px');
  assert.equal(m.background, m.fill);
  assert.equal(m.color, m.onAccent);
  assert.match(m.numerals, /tabular-nums/);
  assert.ok(m.radius >= 7.5);
  assert.ok(m.shadow.includes(m.bg) && m.shadow.includes('2px'), m.shadow);
  assert.ok(m.boxLeft >= (m.glyphLeft + m.glyphRight) / 2, 'starts at or after the glyph centre');
  assert.ok(m.boxTop < m.glyphTop, 'rises above the glyph top');
  assert.ok(m.boxRight <= m.linkRight + 4, 'stays near the link edge');
  assert.equal(await badge(page, 'Inbox').innerText(), '3');
});

test('the badge ring on the current link is the current tile colour', async () => {
  const page = await open(markup({ rail: true, railCount: 'number' }));
  const m = await read(badge(page, 'Alerts'));
  assert.ok(m.shadow.includes(m.current), m.shadow);
});

test('a count above 99 reads 99+', async () => {
  const page = await open(markup({ rail: true, railCount: 'number' }));
  const m = await read(badge(page, 'Alerts'));
  assert.equal(m.before, '"99+" / ""');
  assert.ok(m.width >= 15 && m.width < 30, String(m.width));
  assert.equal(
    await badge(page, 'Inbox').evaluate(
      (el) => globalThis.getComputedStyle(el, '::before').content,
    ),
    'none',
  );
});

test('a plain count stays out of sight in the rail', async () => {
  const page = await open(markup({ rail: true, railCount: 'number' }));
  const clip = await badge(page, 'Runs').evaluate((el) => globalThis.getComputedStyle(el).clipPath);
  assert.equal(clip, 'inset(50%)');
});

test('the accessible name of the link carries the count', async () => {
  const page = await open(markup({ rail: true, railCount: 'number' }));
  assert.equal(await page.getByRole('link', { name: /^Inbox\s*3$/ }).count(), 1);
  assert.equal(await page.getByRole('link', { name: /^Alerts\s*120$/ }).count(), 1);
});

test('the same badge shows in the tablet rail, where the width decides', async () => {
  const page = await open(markup({ railCount: 'number' }), 800);
  const m = await read(badge(page, 'Inbox'));
  assert.equal(m.height, 15);
  assert.equal(m.background, m.fill);
});

test('the unfolded sidebar keeps its 18px unread count', async () => {
  const page = await open(markup({ rail: false, railCount: 'number' }));
  const m = await read(badge(page, 'Inbox'));
  assert.equal(m.height, 18);
});
