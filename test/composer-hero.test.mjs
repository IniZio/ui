import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Composer, IconButton } from '@iniz/ui';
import { launch, open, style, token } from './support/styled-page.mjs';

const props = {
  label: 'Message',
  id: 'c',
  end: h(IconButton, {
    variant: 'accent',
    shape: 'round',
    icon: 'arrow-up',
    label: 'Start',
    type: 'submit',
    id: 'send',
  }),
};
const html = (extra) => renderToStaticMarkup(h(Composer, { ...props, ...extra }));

test('hero is a typed variant that renders as data-variant, default leaves the markup as it was', () => {
  const form = (out) => out.match(/<form[^>]*>/)[0];
  assert.match(form(html({ variant: 'hero' })), /data-variant="hero"/);
  assert.doesNotMatch(form(html({ variant: 'default' })), /data-variant/);
  assert.doesNotMatch(form(html({})), /data-variant/);
});

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const lift = (page) => style(page, '#c', ['boxShadow', 'transform']);

test('a hero composer is rounder than a sheet by the space-2 step, from the tokens', async () => {
  const page = await open(browser, html({ variant: 'hero' }) + html({ id: 'plain' }));
  const radius = (sel) =>
    style(page, sel, ['borderTopLeftRadius']).then((s) => parseFloat(s.borderTopLeftRadius));
  const sheet = await page.evaluate(() => {
    const p = globalThis.document.createElement('div');
    p.style.borderRadius = 'var(--os-radius-sheet)';
    globalThis.document.body.append(p);
    return parseFloat(globalThis.getComputedStyle(p).borderTopLeftRadius);
  });
  assert.equal(await radius('#plain'), sheet);
  assert.equal(await radius('#c'), sheet + 8);
  const input = await style(page, '#c textarea', ['borderTopLeftRadius']);
  assert.equal(parseFloat(input.borderTopLeftRadius), sheet + 8);
});

test('a hero composer rests on the sheet shadow and lifts to the float shadow with focus inside', async () => {
  const page = await open(browser, html({ variant: 'hero' }));
  const rest = await lift(page);
  assert.equal(rest.boxShadow, await token(page, 'shadow-sheet', 'boxShadow'));
  await page.locator('#c textarea').focus();
  await page.waitForTimeout(400);
  const lifted = await lift(page);
  assert.notEqual(lifted.boxShadow, rest.boxShadow);
  const float = await token(page, 'shadow-float', 'boxShadow');
  assert.ok(lifted.boxShadow.includes(float), 'the lift draws the float shadow');
  assert.notEqual(lifted.transform, 'none');
});

test('under reduced motion the lift does not move the box', async () => {
  const page = await open(browser, html({ variant: 'hero' }), { reducedMotion: 'reduce' });
  await page.locator('#c textarea').focus();
  await page.waitForTimeout(400);
  const lifted = await lift(page);
  assert.equal(lifted.transform, 'none');
  assert.notEqual(lifted.boxShadow, await token(page, 'shadow-sheet', 'boxShadow'));
});

test('a round accent send in the end slot submits the form with no product css', async () => {
  const page = await open(browser, html({ variant: 'hero', onSubmit: undefined }));
  await page.evaluate(() => {
    globalThis.submits = 0;
    globalThis.document.getElementById('c').addEventListener('submit', (e) => {
      e.preventDefault();
      globalThis.submits++;
    });
  });
  await page.locator('#send').click();
  assert.equal(await page.evaluate(() => globalThis.submits), 1);
  const box = await page.locator('#send').boundingBox();
  assert.equal(box.width, 36);
});
