import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SidebarBrand } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

const html = (props) =>
  renderToStaticMarkup(h(SidebarBrand, { mark: h('i', null, 'm'), name: 'artifacts', ...props }));

test('mark and name are one link when href is given', () => {
  const out = html({ href: '/' });
  assert.match(
    out,
    /<a class="os-sidebar-brand-home" href="\/"><span class="os-sidebar-brand-mark"><i>m<\/i><\/span><span class="os-sidebar-brand-name">artifacts<\/span><\/a>/,
  );
});

test('with no href the mark and name are plain text, not a link', () => {
  const out = html({});
  assert.doesNotMatch(out, /<a /);
  assert.match(out, /<span class="os-sidebar-brand-home">/);
});

test('the name may be a node, and the end slot renders only when given', () => {
  assert.match(html({ name: h('b', null, 'W') }), /brand-name"><b>W<\/b>/);
  assert.doesNotMatch(html({}), /brand-end/);
  assert.match(html({ end: h('u', null, 'x') }), /brand-end"><u>x<\/u>/);
});

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const fixture = await readFile(
  new URL('../src/components/SidebarBrand/SidebarBrand.html', import.meta.url),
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

const box = (selector) => page.locator(selector).first().boundingBox();

test('the row is one nav row high, the mark an 18px clipped square of 5px radius', async () => {
  const row = page.locator('.specimen-grid > .os-sidebar-brand').first();
  assert.equal((await row.boundingBox()).height, 28);
  const mark = await page
    .locator('.specimen-grid > .os-sidebar-brand .os-sidebar-brand-mark')
    .first();
  const m = await mark.evaluate((el) => {
    const cs = globalThis.getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { w: r.width, h: r.height, radius: cs.borderTopLeftRadius, overflow: cs.overflow };
  });
  assert.deepEqual(m, { w: 18, h: 18, radius: '5px', overflow: 'hidden' });
});

test('the name is 14px medium in the title face', async () => {
  const n = await page
    .locator('.specimen-grid > .os-sidebar-brand .os-sidebar-brand-name')
    .first()
    .evaluate((el) => {
      const cs = globalThis.getComputedStyle(el);
      const probe = globalThis.document.createElement('i');
      probe.style.fontFamily = 'var(--os-font-title)';
      globalThis.document.body.append(probe);
      const face = globalThis.getComputedStyle(probe).fontFamily;
      probe.remove();
      return { size: cs.fontSize, weight: cs.fontWeight, family: cs.fontFamily, face };
    });
  assert.equal(n.size, '14px');
  assert.equal(n.weight, '500');
  assert.equal(n.family, n.face);
});

test('the end slot sits at the far end of the row', async () => {
  const row = await box('.specimen-grid > .os-sidebar-brand:has(.os-sidebar-brand-end)');
  const end = await box('.specimen-grid > .os-sidebar-brand .os-sidebar-brand-end');
  assert.ok(Math.abs(row.x + row.width - (end.x + end.width)) <= 3);
});

test('in the rail only the mark shows, centred', async () => {
  const nav = await box('nav.os-sidebar[data-rail]');
  const mark = await box('nav.os-sidebar[data-rail] .os-sidebar-brand-mark');
  assert.ok(Math.abs(nav.x + nav.width / 2 - (mark.x + mark.width / 2)) <= 0.5);
  const name = await box('nav.os-sidebar[data-rail] .os-sidebar-brand-name');
  assert.ok(name.width <= 1);
  assert.equal(
    await page.locator('nav.os-sidebar[data-rail] .os-sidebar-brand-end').isVisible(),
    false,
  );
  const link = page.locator('nav.os-sidebar[data-rail]').getByRole('link', { name: 'artifacts' });
  assert.equal(await link.count(), 1);
});
