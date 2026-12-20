import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { IconButton } from '@iniz/ui';
import { launch, open } from './support/styled-page.mjs';

const CASES = ['default', 'accent'].flatMap((variant) =>
  ['sm', 'md'].flatMap((size) =>
    [false, true].map((round) => ({
      variant,
      size,
      round,
      key: [variant, size, round ? 'round' : 'flat'].join('-'),
    })),
  ),
);

const send = (c, busy) =>
  renderToStaticMarkup(
    h(IconButton, {
      label: 'Send',
      icon: 'arrow-up',
      variant: c.variant,
      size: c.size,
      round: c.round,
      busy,
      id: c.key + (busy ? '-busy' : '-rest'),
    }),
  );
const body = CASES.map((c) => send(c, false) + send(c, true)).join('');

let browser;
let page;
let reduced;
before(async () => {
  browser = await launch();
  page = await open(browser, body);
  reduced = await open(browser, body, { reducedMotion: 'reduce' });
});
after(() => browser?.close());

const measure = (p, id) =>
  p.locator('#' + id).evaluate((button) => {
    const win = button.ownerDocument.defaultView;
    const style = win.getComputedStyle(button);
    const box = button.getBoundingClientRect();
    const own = button.querySelector('svg:first-child');
    const glyph = button.querySelector('svg[data-glyph="status-run"]');
    const glyphBox = glyph?.getBoundingClientRect();
    return {
      width: box.width,
      height: box.height,
      background: style.backgroundColor,
      color: style.color,
      shadow: style.boxShadow,
      radius: style.borderTopLeftRadius,
      cursor: style.cursor,
      disabledAttribute: button.hasAttribute('disabled'),
      ariaBusy: button.getAttribute('aria-busy'),
      ariaDisabled: button.getAttribute('aria-disabled'),
      ownVisibility: win.getComputedStyle(own).visibility,
      glyphVisibility: glyph && win.getComputedStyle(glyph).visibility,
      glyphAnimation: glyph && win.getComputedStyle(glyph).animationName,
      glyphLast: button.lastElementChild === glyph,
      glyphCentre: glyphBox && [
        glyphBox.x + glyphBox.width / 2 - (box.x + box.width / 2),
        glyphBox.y + glyphBox.height / 2 - (box.y + box.height / 2),
      ],
    };
  });

for (const c of CASES) {
  test(`busy ${c.key} is aria-busy and aria-disabled, never disabled, and shows only the busy glyph`, async () => {
    const busy = await measure(page, c.key + '-busy');
    const rest = await measure(page, c.key + '-rest');
    assert.equal(busy.ariaBusy, 'true');
    assert.equal(busy.ariaDisabled, 'true');
    assert.equal(busy.disabledAttribute, false);
    assert.equal(busy.cursor, 'progress');
    assert.equal(busy.ownVisibility, 'hidden', 'the own glyph is hidden');
    assert.equal(busy.glyphVisibility, 'visible');
    assert.ok(busy.glyphLast, 'the busy glyph is the last child');
    assert.ok(
      Math.abs(busy.glyphCentre[0]) <= 1 && Math.abs(busy.glyphCentre[1]) <= 1,
      `glyph off centre by ${busy.glyphCentre}`,
    );
    assert.equal(rest.ariaBusy, null);
    assert.equal(rest.ownVisibility, 'visible');
  });

  test(`busy ${c.key} keeps its fill, colour, size and form, under hover and press too`, async () => {
    const rest = await measure(page, c.key + '-rest');
    const same = (busy, when) => {
      for (const prop of ['width', 'height', 'background', 'color', 'shadow', 'radius']) {
        assert.equal(busy[prop], rest[prop], `${prop} ${when}`);
      }
    };
    same(await measure(page, c.key + '-busy'), 'at rest');
    const busy = page.locator('#' + c.key + '-busy');
    assert.match(await busy.ariaSnapshot(), /^- button "Send"(?: \[disabled\])?$/);
    await busy.hover({ force: true });
    same(await measure(page, c.key + '-busy'), 'on hover');
    await page.mouse.down();
    same(await measure(page, c.key + '-busy'), 'pressed');
    await page.mouse.up();
    await page.mouse.move(0, 0);
  });
}

test('the busy glyph turns, and stands still but shown under reduced motion', async () => {
  const turning = await measure(page, 'accent-md-round-busy');
  const still = await measure(reduced, 'accent-md-round-busy');
  assert.match(turning.glyphAnimation, /turn/);
  assert.equal(still.glyphAnimation, 'none');
  assert.equal(still.glyphVisibility, 'visible');
  assert.ok(Math.abs(still.glyphCentre[0]) <= 1 && Math.abs(still.glyphCentre[1]) <= 1);
});

test('busy false leaves the markup as it was', () => {
  const html = send(CASES[0], false);
  assert.doesNotMatch(html, /aria-busy|aria-disabled|status-run/);
});
