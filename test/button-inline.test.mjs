import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button } from '@iniz/ui';
import { launch, open, style, token } from './support/styled-page.mjs';

test('inline is a typed variant, and a busy one draws no glyph', () => {
  const out = renderToStaticMarkup(h(Button, { variant: 'inline', busy: true }, 'choose…'));
  assert.match(out, /data-variant="inline"/);
  assert.match(out, /aria-busy="true"/);
  assert.doesNotMatch(out, /<svg/);
});

const body = renderToStaticMarkup(
  h(
    'p',
    { id: 'p', style: { color: 'var(--os-muted)', fontSize: 12, lineHeight: '16px' } },
    h('span', { id: 't' }, 'Drop a file, or '),
    h(Button, { variant: 'inline', id: 'b' }, 'choose…'),
    ' ',
    h(Button, { variant: 'inline', size: 'sm', id: 's' }, 'paste'),
    ' ',
    h(Button, { variant: 'inline', id: 'd', disabled: true }, 'import'),
    ' ',
    h(Button, { variant: 'inline', id: 'w', busy: true }, 'sync'),
  ),
);

/** Where the element's text sits, so a button and a span on one baseline give the same answer. */
const box = (page, id) =>
  page.locator('#' + id).evaluate((el) => {
    const range = globalThis.document.createRange();
    range.selectNodeContents(el);
    const r = range.getBoundingClientRect();
    return { top: r.top, height: r.height };
  });

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

for (const scheme of ['light', 'dark']) {
  test(`an inline button takes the sentence's type, colour and line, in ${scheme}`, async () => {
    const page = await open(browser, body, { scheme });
    const props = ['color', 'fontSize', 'fontWeight', 'fontFamily', 'lineHeight'];
    assert.deepEqual(await style(page, '#b', props), await style(page, '#t', props));
    assert.deepEqual(await box(page, 'b'), await box(page, 't'));
    assert.deepEqual(await box(page, 's'), await box(page, 't'), 'size changes nothing');
    const line = await page.locator('#p').evaluate((el) => el.getBoundingClientRect().height);
    assert.equal(line, 16, 'the sentence stays one 16px line');
  });

  test(`an inline button has no box and an underline, in ${scheme}`, async () => {
    const page = await open(browser, body, { scheme });
    const got = await style(page, '#b', [
      'display',
      'paddingTop',
      'paddingLeft',
      'paddingRight',
      'minWidth',
      'backgroundColor',
      'backgroundImage',
      'boxShadow',
      'textDecorationLine',
    ]);
    assert.deepEqual(got, {
      display: 'inline-block',
      paddingTop: '0px',
      paddingLeft: '0px',
      paddingRight: '0px',
      minWidth: '0px',
      backgroundColor: 'rgba(0, 0, 0, 0)',
      backgroundImage: 'none',
      boxShadow: 'none',
      textDecorationLine: 'underline',
    });
  });

  test(`hover darkens an inline button and its underline, and a press keeps it flat, in ${scheme}`, async () => {
    const page = await open(browser, body, { scheme });
    const rest = await style(page, '#b', ['color', 'textDecorationColor']);
    await page.locator('#b').hover();
    await page.waitForTimeout(300);
    const hover = await style(page, '#b', ['color', 'textDecorationColor', 'boxShadow']);
    assert.equal(hover.color, await token(page, 'text', 'color'));
    assert.equal(hover.textDecorationColor, hover.color);
    assert.notEqual(hover.textDecorationColor, rest.textDecorationColor);
    assert.equal(hover.boxShadow, 'none');
    await page.mouse.down();
    const pressed = await style(page, '#b', ['paddingTop', 'boxShadow', 'backgroundImage']);
    await page.mouse.up();
    assert.deepEqual(pressed, { paddingTop: '0px', boxShadow: 'none', backgroundImage: 'none' });
    assert.deepEqual(await box(page, 'b'), await box(page, 't'));
  });

  test(`a disabled inline button is the disabled colour and a busy one keeps its label, in ${scheme}`, async () => {
    const page = await open(browser, body, { scheme });
    const off = await style(page, '#d', ['color', 'boxShadow']);
    assert.equal(off.color, await token(page, 'disabled', 'color'));
    assert.equal(off.boxShadow, 'none');
    const busy = await style(page, '#w', ['color', 'cursor']);
    assert.equal(busy.color, (await style(page, '#t', ['color'])).color);
    assert.equal(busy.cursor, 'progress');
  });
}

test('an inline button shows the focus ring from the keyboard', async () => {
  const page = await open(browser, body);
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => globalThis.document.activeElement.id), 'b');
  const ring = await style(page, '#b', ['outlineStyle', 'outlineWidth']);
  assert.deepEqual(ring, { outlineStyle: 'solid', outlineWidth: '2px' });
});

test('an inline button has a 44px tap area under a finger', async () => {
  const page = await open(browser, body, { touch: true });
  const tap = await page
    .locator('#b')
    .evaluate((el) => parseFloat(globalThis.getComputedStyle(el, '::before').height));
  assert.ok(tap >= 44, `tap area is ${tap}px tall`);
});
