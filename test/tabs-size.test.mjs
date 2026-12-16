import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tabs, TabsList, TabsTab } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

const html = (props) =>
  renderToStaticMarkup(
    h(
      Tabs,
      { variant: 'segmented', defaultValue: 'a', ...props },
      h(TabsList, { label: 'L' }, h(TabsTab, { value: 'a' }, 'A')),
    ),
  );

test('a size other than md renders as data-size, md leaves the markup as it was', () => {
  assert.match(html({ size: 'sm' }), /data-size="sm"/);
  assert.match(html({ size: 'xs' }), /data-size="xs"/);
  assert.doesNotMatch(html({ size: 'md' }), /data-size/);
  assert.doesNotMatch(html({}), /data-size/);
});

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const fixture = await readFile(
  new URL('../src/components/Tabs/Tabs.html', import.meta.url),
  'utf8',
);

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.setDefaultTimeout(5000);
  await page.setContent(withStyles('<html><body>' + fixture + '</body></html>', css));
  await page.addScriptTag({ content: script });
});
after(() => browser?.close());

const measure = (selector) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => {
      const cs = globalThis.getComputedStyle(el);
      const hit = globalThis.getComputedStyle(el, '::before');
      return {
        height: el.getBoundingClientRect().height,
        width: el.getBoundingClientRect().width,
        size: cs.fontSize,
        line: cs.lineHeight,
        hitHeight: hit.height,
        hitPosition: hit.position,
      };
    });

test('sm is the small control height', async () => {
  const list = await measure('.os-tabs[data-size="sm"] .os-tabs-list');
  assert.equal(list.height, 24);
});

test('xs is 20px high with 11px and 16px text and 20px segments at least', async () => {
  assert.equal((await measure('.os-tabs[data-size="xs"] .os-tabs-list')).height, 20);
  const tab = await measure('.os-tabs[data-size="xs"] .os-tabs-tab');
  assert.equal(tab.size, '11px');
  assert.equal(tab.line, '16px');
  assert.ok(tab.width >= 20);
});

test('an xs segment has a 24px tall hit area drawn by a pseudo-element', async () => {
  const tab = await measure('.os-tabs[data-size="xs"] .os-tabs-tab');
  assert.equal(tab.hitPosition, 'absolute');
  assert.equal(tab.hitHeight, '24px');
});

test('md is unchanged', async () => {
  const list = await measure('.os-tabs[data-variant="segmented"]:not([data-size]) .os-tabs-list');
  assert.equal(list.height, 28);
});

test('arrow keys and Enter drive an xs control in plain HTML', async () => {
  const group = page.getByRole('tablist', { name: 'Row size, extra small' });
  await group.getByRole('tab', { name: 'M' }).focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(
    await group
      .getByRole('tab', { name: 'L' })
      .evaluate((el) => el === globalThis.document.activeElement),
    true,
  );
  await page.keyboard.press('Enter');
  assert.equal(await group.getByRole('tab', { name: 'L' }).getAttribute('aria-selected'), 'true');
  assert.equal(await group.getByRole('tab', { name: 'M' }).getAttribute('aria-selected'), 'false');
});
