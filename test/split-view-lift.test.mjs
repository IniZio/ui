import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SplitView, Stage, StageSheet } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// A pane beside a stage casts the soft shadow of its side onto it, in place of the hairline. A split view
// does this by itself: its side pane when the main region holds a stage, its main region when the side
// pane holds one. With no stage the hairline stays, and below 640px wide nothing insets.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
});
after(() => browser?.close());

const stage = h(Stage, { measure: 'fill' }, h(StageSheet, null, h('p', null, 'Document')));

const view = (props) =>
  renderToStaticMarkup(
    h(
      'div',
      { id: 'host', style: { height: '600px' } },
      h(SplitView, { sideLabel: 'Comments', fill: true, ...props }),
    ),
  );

const load = (body, scheme = 'light') =>
  page.setContent(
    withStyles(`<html data-scheme="${scheme}"><body style="margin:0">${body}</body></html>`, css),
  );

/** What the view paints at its pane edges: each region's shadow, whether the hairline draws, and what the handle draws. */
const edges = () =>
  page.locator('#host').evaluate((host) => {
    const win = host.ownerDocument.defaultView;
    const shadow = (el) => win.getComputedStyle(el).boxShadow;
    const probe = (token) => {
      const el = host.ownerDocument.createElement('i');
      el.style.boxShadow = `var(${token})`;
      host.append(el);
      const value = shadow(el);
      el.remove();
      return value;
    };
    const root = host.firstElementChild;
    const handle = host.querySelector('[role="separator"] > [role="none"]');
    return {
      side: host.querySelector('aside') ? shadow(host.querySelector('aside')) : 'none',
      main: shadow(root.firstElementChild),
      hairline: win.getComputedStyle(root, '::before').display,
      handleLine: handle ? win.getComputedStyle(handle).backgroundColor : null,
      start: probe('--os-shadow-pane-start'),
      end: probe('--os-shadow-pane-end'),
    };
  });

for (const scheme of ['light', 'dark']) {
  test(`a side pane beside a stage casts the end shadow onto it and drops the hairline (${scheme})`, async () => {
    for (const fill of [true, false]) {
      await load(view({ fill, main: stage, side: h('p', null, 'Comments') }), scheme);
      const e = await edges();
      assert.equal(e.side, e.end, `fill ${fill}`);
      assert.notEqual(e.side, 'none');
      assert.equal(e.hairline, 'none', `fill ${fill}`);
      assert.equal(e.main, 'none', `fill ${fill}`);
    }
  });
}

test('a resizable view keeps its handle and draws no line in it at rest', async () => {
  await load(view({ resizable: true, main: stage, side: h('p', null, 'Comments') }));
  const e = await edges();
  assert.equal(e.side, e.end);
  assert.match(e.handleLine, /rgba\(0, 0, 0, 0\)/);
  await page.getByRole('separator').hover();
  const lit = await page
    .getByRole('separator')
    .locator('> *')
    .evaluate((el) => el.ownerDocument.defaultView.getComputedStyle(el).backgroundColor);
  assert.doesNotMatch(lit, /rgba\(0, 0, 0, 0\)/);
  const hit = await page.evaluate(() => {
    const r = globalThis.document.querySelector('[role="separator"]').getBoundingClientRect();
    return globalThis.document
      .elementFromPoint(r.right - 1, r.top + r.height / 2)
      .closest('[role="separator"]')
      ?.getAttribute('role');
  });
  assert.equal(hit, 'separator', 'the pane does not cover the handle');
});

test('a main region beside a side pane that holds a stage casts the start shadow onto it', async () => {
  await load(view({ main: h('ul', null, h('li', null, 'a.pdf')), side: stage }));
  const e = await edges();
  assert.equal(e.main, e.start);
  assert.notEqual(e.main, 'none');
  assert.equal(e.side, 'none');
  assert.equal(e.hairline, 'none');
});

test('with no stage the pane edge is the hairline and nothing casts', async () => {
  await load(view({ main: h('p', null, 'Body'), side: h('p', null, 'Comments') }));
  const e = await edges();
  assert.equal(e.side, 'none');
  assert.equal(e.main, 'none');
  assert.notEqual(e.hairline, 'none');
});

test('a stage with no side pane casts nothing', async () => {
  await load(view({ main: stage }));
  const e = await edges();
  assert.equal(e.main, 'none');
});

test('under 640px wide nothing insets, so the pane casts no shadow', async () => {
  await page.setViewportSize({ width: 390, height: 800 });
  try {
    await load(view({ main: stage, side: h('p', null, 'Comments'), phone: 'collapse' }));
    const e = await edges();
    assert.equal(e.side, 'none');
    assert.equal(e.main, 'none');
  } finally {
    await page.setViewportSize({ width: 1280, height: 800 });
  }
});
