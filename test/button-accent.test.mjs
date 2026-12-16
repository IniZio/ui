import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button, IconButton } from '@iniz/ui';
import { launch, open, style, token } from './support/styled-page.mjs';

test('accent is a typed variant on Button and IconButton', () => {
  assert.match(
    renderToStaticMarkup(h(Button, { variant: 'accent' }, 'Go')),
    /data-variant="accent"/,
  );
  assert.match(
    renderToStaticMarkup(h(IconButton, { variant: 'accent', label: 'Send', icon: 'arrow-up' })),
    /data-variant="accent"/,
  );
});

test('an IconButton without a variant keeps its markup as it was', () => {
  assert.doesNotMatch(
    renderToStaticMarkup(h(IconButton, { label: 'Send', icon: 'arrow-up' })),
    /data-variant/,
  );
});

const body = renderToStaticMarkup(
  h(
    'div',
    null,
    h(Button, { variant: 'accent', id: 'b' }, 'Go'),
    h(Button, { variant: 'accent', id: 'bd', disabled: true }, 'Go'),
    h(IconButton, { variant: 'accent', id: 'i', label: 'Send', icon: 'arrow-up' }),
    h(IconButton, { variant: 'accent', id: 'id', label: 'Send', icon: 'arrow-up', disabled: true }),
  ),
);

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

for (const scheme of ['light', 'dark']) {
  for (const id of ['b', 'i']) {
    test(`accent ${id} is the accent fill with its text colour, in ${scheme}`, async () => {
      const page = await open(browser, body, { scheme });
      const rest = await style(page, '#' + id, ['backgroundColor', 'color']);
      assert.equal(rest.backgroundColor, await token(page, 'accent-fill'));
      assert.equal(rest.color, await token(page, 'on-accent', 'color'));
    });

    test(`accent ${id} changes fill on hover and again when pressed, in ${scheme}`, async () => {
      const page = await open(browser, body, { scheme });
      const rest = (await style(page, '#' + id, ['backgroundColor'])).backgroundColor;
      await page.locator('#' + id).hover();
      await page.waitForTimeout(300);
      const hover = (await style(page, '#' + id, ['backgroundColor'])).backgroundColor;
      await page.mouse.down();
      await page.waitForTimeout(300);
      const pressed = (await style(page, '#' + id, ['backgroundColor'])).backgroundColor;
      await page.mouse.up();
      assert.notEqual(hover, rest, 'hover');
      assert.notEqual(pressed, hover, 'pressed');
      assert.notEqual(pressed, rest, 'pressed against rest');
    });

    test(`accent ${id} shows a focus ring from the keyboard, in ${scheme}`, async () => {
      const page = await open(browser, body, { scheme });
      await page.keyboard.press('Tab');
      await page.locator('#' + id).focus();
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      const ring = await style(page, '#' + id, ['outlineStyle', 'outlineWidth', 'boxShadow']);
      assert.ok(
        ring.outlineStyle !== 'none' || ring.boxShadow.includes('rgb'),
        JSON.stringify(ring),
      );
    });

    test(`accent ${id} dims when disabled, in ${scheme}`, async () => {
      const page = await open(browser, body, { scheme });
      const off = await style(page, id === 'b' ? '#bd' : '#id', ['backgroundColor', 'color']);
      assert.notEqual(off.backgroundColor, await token(page, 'accent-fill'));
      assert.equal(off.color, await token(page, 'disabled', 'color'));
    });
  }
}
