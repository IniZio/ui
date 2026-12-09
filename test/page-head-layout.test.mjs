import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { URL, fileURLToPath } from 'node:url';

const css = await readFile(
  fileURLToPath(import.meta.resolve('@inizio/ui/os.css')),
  'utf8',
);
const fixture = await readFile(
  new URL('../src/components/PageHead/PageHead.html', import.meta.url),
  'utf8',
);

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
  await page.setContent(
    `<html data-scheme="light"><body style="margin:0">${fixture}</body></html>`,
  );
  await page.addStyleTag({ content: css });
});
after(() => browser?.close());

const measure = (selector) =>
  page.locator(selector).evaluate((root) => {
    const rect = (el) => el.getBoundingClientRect();
    const baseline = (el) => {
      const probe = el.ownerDocument.createElement('span');
      probe.style.cssText = 'display:inline-block;width:0;height:0';
      el.append(probe);
      const y = rect(probe).bottom;
      probe.remove();
      return y;
    };
    const title = root.querySelector('.os-page-head-title');
    const subtitle = root.querySelector('.os-page-head-subtitle');
    const actions = root.querySelector('.os-page-head-actions');
    const measureBox = root.ownerDocument.createElement('i');
    measureBox.style.cssText = 'display:block;width:72ch;height:0';
    subtitle.append(measureBox);
    const cap = rect(measureBox).width;
    measureBox.remove();
    const top = rect(root).top;
    return {
      titleBaseline: baseline(title),
      subtitleBaseline: baseline(subtitle),
      titleBottom: rect(title).bottom,
      subtitleTop: rect(subtitle).top,
      subtitleWidth: rect(subtitle).width,
      subtitleHeight: rect(subtitle).height,
      cap,
      actions: actions && { x: rect(actions).x, y: rect(actions).y - top },
    };
  });

test('a short subtitle shares the title baseline', async () => {
  const m = await measure('.os-page-head:first-of-type');
  assert.ok(Math.abs(m.titleBaseline - m.subtitleBaseline) <= 1, JSON.stringify(m));
  assert.ok(m.subtitleTop < m.titleBottom, 'subtitle sits beside the title');
});

test('a long subtitle wraps under the title at a readable measure', async () => {
  const long = await measure('.os-page-head[data-example="long"]');
  assert.ok(long.subtitleTop >= long.titleBottom, 'subtitle sits under the title');
  assert.ok(long.subtitleHeight > 30, 'subtitle wraps onto several lines');
  assert.ok(long.subtitleWidth <= long.cap + 0.5, `${long.subtitleWidth} within ${long.cap}`);
});

test('the actions keep their place when the same subtitle grows too long for one line', async () => {
  const before = await measure('.os-page-head:first-of-type');
  const longText = await page
    .locator('.os-page-head[data-example="long"] .os-page-head-subtitle')
    .textContent();
  await page
    .locator('.os-page-head:first-of-type .os-page-head-subtitle')
    .evaluate((el, text) => (el.textContent = text), longText);
  const after = await measure('.os-page-head:first-of-type');
  assert.ok(after.subtitleTop >= after.titleBottom, 'subtitle moved under the title');
  assert.deepEqual(after.actions, before.actions);
});

test('with room to spare the subtitle still breaks at 72ch', async () => {
  const root = page.locator('.os-page-head[data-example="long"]');
  await root.evaluate((el) => el.querySelector('.os-page-head-actions').remove());
  const m = await measure('.os-page-head[data-example="long"]');
  assert.ok(m.subtitleWidth <= m.cap + 0.5, `${m.subtitleWidth} within ${m.cap}`);
  assert.ok(m.subtitleHeight > 30, 'subtitle wraps onto several lines');
});
