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
    const description = root.querySelector('.os-page-head-description');
    const actions = root.querySelector('.os-page-head-actions');
    const measureBox = root.ownerDocument.createElement('i');
    measureBox.style.cssText = 'display:block;width:72ch;height:0';
    (description ?? root).append(measureBox);
    const cap = rect(measureBox).width;
    measureBox.remove();
    const top = rect(root).top;
    return {
      titleBaseline: baseline(title),
      titleBottom: rect(title).bottom,
      subtitle: subtitle && {
        baseline: baseline(subtitle),
        top: rect(subtitle).top,
        height: rect(subtitle).height,
        clipped: subtitle.scrollWidth > subtitle.clientWidth,
      },
      description: description && {
        top: rect(description).top,
        width: rect(description).width,
        height: rect(description).height,
      },
      cap,
      actions: actions && { x: rect(actions).x, y: rect(actions).y - top },
    };
  });

test('a subtitle shares the title baseline', async () => {
  const m = await measure('.os-page-head:first-of-type');
  assert.ok(Math.abs(m.titleBaseline - m.subtitle.baseline) <= 1, JSON.stringify(m));
  assert.ok(m.subtitle.top < m.titleBottom, 'subtitle sits beside the title');
});

test('a long subtitle stays on the title line and is cut with an ellipsis', async () => {
  const m = await measure('.os-page-head[data-example="long"]');
  assert.ok(Math.abs(m.titleBaseline - m.subtitle.baseline) <= 1, JSON.stringify(m));
  assert.ok(m.subtitle.height <= 20.5, 'subtitle keeps one line');
  assert.ok(m.subtitle.clipped, 'subtitle is cut');
});

test('a description sits under the title and breaks at 72ch', async () => {
  const m = await measure('.os-page-head[data-example="description"]');
  assert.ok(m.description.top >= m.titleBottom, 'description sits under the title');
  assert.ok(m.description.height > 30, 'description wraps onto several lines');
  assert.ok(m.description.width <= m.cap + 0.5, `${m.description.width} within ${m.cap}`);
});

test('the actions keep their place when the subtitle grows too long for its line', async () => {
  const before = await measure('.os-page-head:first-of-type');
  const longText = await page
    .locator('.os-page-head[data-example="long"] .os-page-head-subtitle')
    .textContent();
  await page
    .locator('.os-page-head:first-of-type .os-page-head-subtitle')
    .evaluate((el, text) => (el.textContent = text), longText);
  const after = await measure('.os-page-head:first-of-type');
  assert.ok(after.subtitle.clipped, 'subtitle is cut');
  assert.deepEqual(after.actions, before.actions);
});
