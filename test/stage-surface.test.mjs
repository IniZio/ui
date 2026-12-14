import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// A viewer page puts its content on a stage: a fill one step under the well, holding raised sheets. The
// header beside it keeps an edge at all times, side panes cast onto it, and an editor in a sheet is bare.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const { Stage, StageSheet, TopBar, Textarea } = ui;

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
});
after(() => browser?.close());

const load = (body, scheme = 'light') =>
  page.setContent(
    withStyles(
      `<html data-scheme="${scheme}"><body style="margin:0;background:#fff">${body}</body></html>`,
      css,
    ),
  );

/** The colour a fill gives over white, as the page composites it, read back from a 1px canvas. */
const paint = (token) =>
  page.evaluate((token) => {
    const probe = globalThis.document.createElement('i');
    probe.style.cssText = `display:block;width:1px;height:1px;background:var(${token})`;
    globalThis.document.body.append(probe);
    const colour = globalThis.getComputedStyle(probe).backgroundColor;
    probe.remove();
    const ctx = Object.assign(globalThis.document.createElement('canvas'), {
      width: 1,
      height: 1,
    }).getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, 1, 1);
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return (r + g + b) / 3;
  }, token);

for (const scheme of ['light', 'dark']) {
  test(`the stage is a step darker than the well over the same paper (${scheme})`, async () => {
    await load('', scheme);
    const stage = await paint('--os-stage');
    const well = await paint('--os-well');
    assert.ok(stage < well, `stage ${stage} is under well ${well}`);
    assert.ok(stage > 0);
  });
}

const layers = (token) =>
  page.evaluate((token) => {
    const probe = globalThis.document.createElement('i');
    probe.style.boxShadow = `var(${token})`;
    globalThis.document.body.append(probe);
    const shadow = globalThis.getComputedStyle(probe).boxShadow;
    probe.remove();
    return [...shadow.matchAll(/\)\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px/g)].map((m) => ({
      x: Number(m[1]),
      y: Number(m[2]),
      blur: Number(m[3]),
    }));
  }, token);

test('a pane at the start casts its shadow sideways toward the end, and a pane at the end the other way', async () => {
  await load('');
  const start = await layers('--os-shadow-pane-start');
  const end = await layers('--os-shadow-pane-end');
  assert.equal(start.length, 3);
  assert.equal(end.length, 3);
  for (const l of start) assert.ok(l.x > 0 && l.y === 0 && l.blur > 0, JSON.stringify(start));
  for (const l of end) assert.ok(l.x < 0 && l.y === 0 && l.blur > 0, JSON.stringify(end));
  assert.deepEqual(
    start.map((l) => l.blur),
    [2, 4, 12],
  );
});

const box = (selector) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => {
      const r = el.getBoundingClientRect();
      const s = globalThis.getComputedStyle(el);
      return {
        top: r.top,
        left: r.left,
        right: r.right,
        bottom: r.bottom,
        width: r.width,
        height: r.height,
        padding: parseFloat(s.paddingTop),
        radius: parseFloat(s.borderTopLeftRadius),
        shadow: s.boxShadow,
        background: s.backgroundColor,
      };
    });

const stage = (props, child) =>
  renderToStaticMarkup(
    h(
      'div',
      { id: 'host', style: { height: '600px' } },
      h(Stage, props, h(StageSheet, { id: 'sheet' }, child ?? h('p', null, 'Body'))),
    ),
  );

test('a page stage holds its sheet as a centred 760px page, 32px under the top, padded 40', async () => {
  await load(stage({ measure: 'page' }));
  const host = await box('#host');
  const sheet = await box('#sheet');
  assert.equal(sheet.width, 760);
  assert.equal(Math.round(sheet.left - host.left), Math.round(host.right - sheet.right));
  assert.equal(sheet.top - host.top, 32);
  assert.equal(sheet.padding, 40);
  assert.equal(sheet.radius, 8);
  assert.notEqual(sheet.shadow, 'none');
  const paper = await page.evaluate(() => {
    const probe = globalThis.document.createElement('i');
    probe.style.background = 'var(--os-raised)';
    globalThis.document.body.append(probe);
    return globalThis.getComputedStyle(probe).backgroundColor;
  });
  assert.equal(sheet.background, paper);
});

test('a fill stage frames one sheet 8px in from every side, and an iframe in it fills the sheet', async () => {
  await load(stage({ measure: 'fill' }, h('iframe', { title: 'Build', id: 'frame' })));
  const host = await box('#host');
  const sheet = await box('#sheet');
  const frame = await box('#frame');
  assert.deepEqual(
    [
      sheet.top - host.top,
      host.right - sheet.right,
      host.bottom - sheet.bottom,
      sheet.left - host.left,
    ],
    [8, 8, 8, 8],
  );
  assert.equal(Math.round(frame.width), Math.round(sheet.width));
  assert.equal(Math.round(frame.height), Math.round(sheet.height));
});

test('the stage itself is filled with the stage step', async () => {
  await load(stage({ measure: 'fill' }));
  const fill = await page
    .locator('#host > *')
    .evaluate((el) => globalThis.getComputedStyle(el).backgroundColor);
  const want = await page.evaluate(() => {
    const probe = globalThis.document.createElement('i');
    probe.style.background = 'var(--os-stage)';
    globalThis.document.body.append(probe);
    return globalThis.getComputedStyle(probe).backgroundColor;
  });
  assert.equal(fill, want);
});

test('under 640px wide a sheet meets the edges of its stage, with no corner or shadow', async () => {
  await page.setViewportSize({ width: 390, height: 800 });
  try {
    for (const measure of ['page', 'fill']) {
      await load(stage({ measure }));
      const host = await box('#host');
      const sheet = await box('#sheet');
      assert.equal(sheet.left, host.left, measure);
      assert.equal(sheet.right, host.right, measure);
      assert.equal(sheet.top, host.top, measure);
      assert.equal(sheet.radius, 0, measure);
      assert.equal(sheet.shadow, 'none', measure);
    }
  } finally {
    await page.setViewportSize({ width: 1280, height: 800 });
  }
});

const bar = (props) =>
  renderToStaticMarkup(
    h(
      'div',
      { style: { height: '300px', overflow: 'auto' } },
      h(TopBar, { variant: 'pane', start: 'Title', id: 'bar', ...props }),
      h('div', { style: { height: '2000px' } }),
    ),
  );

test('a pane bar with edge="always" draws its hairline before anything scrolls; the default does not', async () => {
  await load(bar({ edge: 'always' }));
  const always = (await box('#bar')).shadow;
  await load(bar({}));
  const scroll = (await box('#bar')).shadow;
  const clear = /^none$|rgba\(0, 0, 0, 0\)|\/ 0\)/;
  assert.doesNotMatch(always, clear);
  assert.match(scroll, clear);
});

test('a bare text area shows no fill or ring until it has focus, then shows the focus ring', async () => {
  await load(
    renderToStaticMarkup(h(Textarea, { bare: true, 'aria-label': 'Draft', id: 'ta' })) +
      renderToStaticMarkup(h(Textarea, { 'aria-label': 'Plain', id: 'plain' })),
  );
  const rest = await box('#ta');
  assert.equal(rest.shadow, 'none');
  assert.equal(rest.background, 'rgba(0, 0, 0, 0)');
  assert.notEqual((await box('#plain')).shadow, 'none');
  await page.keyboard.press('Tab');
  await page.waitForFunction(() => globalThis.document.activeElement?.id === 'ta');
  await page.waitForFunction(
    () => globalThis.getComputedStyle(globalThis.document.activeElement).boxShadow !== 'none',
  );
});

test('a bare text area that is invalid keeps its invalid ring', async () => {
  await load(
    renderToStaticMarkup(
      h(Textarea, { bare: true, invalid: true, 'aria-label': 'Draft', id: 'ta' }),
    ),
  );
  assert.notEqual((await box('#ta')).shadow, 'none');
});
