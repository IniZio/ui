import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Pin } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

const html = (props) =>
  renderToStaticMarkup(h(Pin, { state: 'open', label: 'Thread 3', ...props }));
const glyphOf = (out) => /data-glyph="([^"]+)"/.exec(out)?.[1];
const textOf = (out) => out.replace(/<[^>]*>/g, '');

test('an overlay pin is a button named by its label', () => {
  const out = html({ number: 3 });
  assert.match(out, /^<button [^>]*type="button"/);
  assert.match(out, /aria-label="Thread 3"/);
});

test('an inline pin is a named image, not a button', () => {
  const out = html({ number: 3, placement: 'inline' });
  assert.doesNotMatch(out, /<button/);
  assert.match(out, /^<span [^>]*role="img"/);
  assert.match(out, /aria-label="Thread 3"/);
});

test('the caller positions an overlay pin through style and className', () => {
  const out = html({ number: 1, className: 'mine', style: { left: 10, top: 20 } });
  assert.match(out, /class="[^"]*\bmine\b/);
  assert.match(out, /style="left:10px;top:20px"/);
});

test('a number from 1 to 99 shows as digits', () => {
  for (const n of [1, 42, 99]) {
    const out = html({ number: n });
    assert.equal(textOf(out), String(n));
    assert.equal(glyphOf(out), undefined);
  }
});

test('no number, or one past 99, shows the message glyph', () => {
  for (const number of [undefined, 0, 100]) {
    const out = html({ number });
    assert.equal(textOf(out), '');
    assert.equal(glyphOf(out), 'message-square');
  }
});

test('draft, resolved and outdated show their glyph instead of the number', () => {
  const expected = { draft: 'plus', resolved: 'tick', outdated: 'unlink' };
  for (const [state, glyph] of Object.entries(expected)) {
    for (const placement of ['overlay', 'inline']) {
      const out = html({ state, number: 7, placement });
      assert.equal(glyphOf(out), glyph, state + ' ' + placement);
      assert.equal(textOf(out), '', state + ' ' + placement);
    }
  }
});

test('selected and hollow keep the number', () => {
  for (const state of ['selected', 'hollow']) {
    assert.equal(textOf(html({ state, number: 12 })), '12');
    assert.equal(textOf(html({ state, number: 12, placement: 'inline' })), '12');
  }
});

test('a count makes a stack marker that shows the count', () => {
  assert.equal(textOf(html({ count: 5, number: 2, label: '5 threads' })), '5');
  assert.equal(textOf(html({ count: 140, label: '140 threads' })), '99+');
});

test('highlighted reaches the markup in both placements, and is off by default', () => {
  for (const placement of ['overlay', 'inline']) {
    assert.match(html({ placement, highlighted: true }), /data-highlighted=""/);
    assert.doesNotMatch(html({ placement }), /data-highlighted/);
  }
});

test('the state and placement reach the markup the stylesheet keys on', () => {
  const out = html({ state: 'outdated', placement: 'inline' });
  assert.match(out, /data-pin="outdated"/);
  assert.match(out, /data-placement="inline"/);
  assert.match(html({}), /data-placement="overlay"/);
});

// What follows reads the pins as Chrome paints them, with the built stylesheet.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 800, height: 400 } });
});
after(() => browser?.close());

const load = (pins, ground = '#fff') =>
  page.setContent(
    withStyles(
      `<html data-scheme="light"><body style="margin:0;padding:40px;display:flex;gap:40px;background:${ground}">${pins
        .map((props, i) =>
          renderToStaticMarkup(h(Pin, { state: 'open', label: 'Pin ' + i, id: 'p' + i, ...props })),
        )
        .join('')}</body></html>`,
      css,
    ),
  );

const LOOK = [
  'backgroundColor',
  'color',
  'boxShadow',
  'outlineStyle',
  'outlineColor',
  'outlineWidth',
  'outlineOffset',
];
const lookOf = (id) =>
  page.evaluate(
    ([id, keys]) => {
      const s = globalThis.getComputedStyle(globalThis.document.getElementById(id));
      return Object.fromEntries(keys.map((k) => [k, s[k]]));
    },
    [id, LOOK],
  );

test('a highlighted pin looks exactly like the same pin under the pointer, in both placements', async () => {
  for (const placement of ['overlay', 'inline']) {
    for (const state of ['open', 'selected', 'resolved', 'outdated']) {
      await load([
        { state, number: 3, placement },
        { state, number: 3, placement, highlighted: true },
        { state, number: 3, placement },
      ]);
      const rest = await lookOf('p0');
      const lit = await lookOf('p1');
      await page.hover('#p2');
      const hovered = await lookOf('p2');
      await page.mouse.move(0, 0);
      assert.deepEqual(lit, hovered, placement + ' ' + state);
      assert.notDeepEqual(
        lit,
        rest,
        placement + ' ' + state + ' highlighted should differ from rest',
      );
    }
  }
});

test('a stack marker reads differently from a numbered pin, on the same footprint', async () => {
  for (const placement of ['overlay', 'inline']) {
    for (const ground of ['#fff', '#0a0a0a']) {
      await load(
        [
          { number: 12, placement },
          { count: 12, placement },
        ],
        ground,
      );
      const box = async (id) => page.locator('#' + id).boundingBox();
      const [a, b] = [await box('p0'), await box('p1')];
      assert.equal(a.width, b.width);
      assert.equal(a.height, b.height);
      const shot = (r) =>
        page.screenshot({
          clip: { x: r.x - 8, y: r.y - 8, width: r.width + 16, height: r.height + 16 },
        });
      const [one, many] = [await shot(a), await shot(b)];
      assert.notDeepEqual(one, many, placement + ' on ' + ground);
      // The drawing behind the stack takes no clicks: a point above its right edge is not the pin.
      const hit = await page.evaluate(
        ([x, y]) => globalThis.document.elementFromPoint(x, y)?.id ?? '',
        [b.x + b.width + 2, b.y - 2],
      );
      assert.notEqual(hit, 'p1', placement);
    }
  }
});
