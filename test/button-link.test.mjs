import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button, IconButton } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

const html = (element) => renderToStaticMarkup(element);

test('a Button with an href is a link that keeps its class and knobs, and has no button type', () => {
  const out = html(h(Button, { href: '/runs', variant: 'primary', size: 'sm' }, 'Open'));
  assert.match(out, /^<a /);
  assert.match(out, /href="\/runs"/);
  assert.match(out, /class="os-button"/);
  assert.match(out, /data-variant="primary"/);
  assert.match(out, /data-size="sm"/);
  assert.doesNotMatch(out, /<button|type="button"/);
});

test('a Button without an href stays a native button', () => {
  assert.match(html(h(Button, null, 'Open')), /^<button [^>]*type="button"/);
});

test('an IconButton with an href is a named link', () => {
  const out = html(
    h(IconButton, { href: '/file.zip', download: true, label: 'Download', icon: 'download' }),
  );
  assert.match(out, /<a [^>]*href="\/file.zip"/);
  assert.match(out, /aria-label="Download"/);
  assert.match(out, /download=""/);
  assert.doesNotMatch(out, /<button/);
});

test('a disabled link has aria-disabled and no href, so it is not a way out', () => {
  for (const props of [{ disabled: true }, { 'aria-disabled': true }]) {
    const out = html(h(Button, { href: '/runs', ...props }, 'Open'));
    assert.match(out, /^<a /);
    assert.doesNotMatch(out, /href=/);
    assert.match(out, /aria-disabled="true"/);
    assert.match(out, /role="link"/);
    assert.doesNotMatch(out, /\sdisabled/);
  }
  const icon = html(
    h(IconButton, { href: '/x', disabled: true, label: 'Back', icon: 'chevron-left' }),
  );
  assert.doesNotMatch(icon, /href=/);
  assert.match(icon, /aria-disabled="true"/);
});

test('a disabled link ignores presses and an enabled one passes them on', () => {
  const press = (props) => {
    let prevented = false;
    let called = 0;
    Button({ href: '/x', onClick: () => called++, ...props }).props.onClick({
      preventDefault: () => (prevented = true),
    });
    return { prevented, called };
  };
  assert.deepEqual(press({ disabled: true }), { prevented: true, called: 0 });
  assert.deepEqual(press({}), { prevented: false, called: 1 });
});

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const VARIANTS = ['default', 'quiet', 'primary', 'danger', 'destructive'];
const page_html = withStyles(
  `<html data-scheme="light">${html(
    h(
      'body',
      null,
      ...VARIANTS.flatMap((variant) => [
        h(Button, { key: 'b' + variant, variant, 'data-case': 'button-' + variant }, 'Open'),
        h(
          Button,
          { key: 'a' + variant, variant, href: '#', 'data-case': 'link-' + variant },
          'Open',
        ),
      ]),
      h(IconButton, { 'data-case': 'icon-button', label: 'Back', icon: 'chevron-left' }),
      h(IconButton, { 'data-case': 'icon-link', href: '#', label: 'Back', icon: 'chevron-left' }),
    ),
  )}</html>`,
  css,
);

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage();
  await page.setContent(page_html);
});
after(() => browser?.close());

const look = (key) =>
  page.locator(`[data-case="${key}"]`).evaluate((el) => {
    const style = el.ownerDocument.defaultView.getComputedStyle(el);
    const box = el.getBoundingClientRect();
    return {
      width: box.width,
      height: box.height,
      background: style.backgroundColor,
      backgroundImage: style.backgroundImage,
      shadow: style.boxShadow,
      color: style.color,
      radius: style.borderTopLeftRadius,
      font: style.fontSize + ' ' + style.fontWeight,
      decoration: style.textDecorationLine,
      cursor: style.cursor,
    };
  });

for (const variant of VARIANTS) {
  test(`a ${variant} link looks like the ${variant} button`, async () => {
    assert.deepEqual(await look('link-' + variant), await look('button-' + variant));
  });
}

test('an icon link looks like the icon button', async () => {
  assert.deepEqual(await look('icon-link'), await look('icon-button'));
});

test('a link takes the focus ring from the keyboard', async () => {
  await page.locator('[data-case="link-default"]').focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  const ring = await page
    .locator('[data-case="link-default"]')
    .evaluate((el) => el.ownerDocument.defaultView.getComputedStyle(el).outlineWidth);
  assert.equal(ring, '2px');
});
