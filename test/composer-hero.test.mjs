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
    round: true,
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

test('a hero composer rests on the composer shadow and lifts to the lift shadow with focus in the input', async () => {
  const page = await open(browser, html({ variant: 'hero' }));
  const rest = await lift(page);
  assert.equal(rest.boxShadow, await token(page, 'shadow-composer', 'boxShadow'));
  await page.locator('#c textarea').focus();
  await page.waitForTimeout(400);
  const lifted = await lift(page);
  assert.notEqual(lifted.boxShadow, rest.boxShadow);
  const float = await token(page, 'shadow-composer-lift', 'boxShadow');
  assert.ok(lifted.boxShadow.includes(float), 'the lift draws the lift shadow');
  assert.notEqual(lifted.transform, 'none');
});

test('focus on a footer control leaves a hero composer at rest, so one ring shows', async () => {
  const page = await open(browser, html({ variant: 'hero' }));
  const rest = await lift(page);
  await page.locator('#send').focus();
  await page.waitForTimeout(400);
  assert.deepEqual(await lift(page), rest);
});

test('the composer shadows are a hairline ring and three drops, deeper with the lift', async () => {
  const page = await open(browser, html({ variant: 'hero' }));
  const layers = async (name) =>
    (await token(page, name, 'boxShadow'))
      .split(/,(?![^(]*\))/)
      .map((s) => s.trim())
      .filter((s) => !s.startsWith('rgba(0, 0, 0, 0)'));
  const rest = await layers('shadow-composer');
  const lift = await layers('shadow-composer-lift');
  assert.equal(rest.length, 4);
  assert.equal(lift.length, 4);
  assert.match(rest[0], /0px 0px 0px 0\.5px$/);
  assert.match(rest[1], /0px 1px 1px 0px$/);
  assert.match(rest[2], /0px 3px 8px -2px$/);
  assert.match(rest[3], /0px 12px 32px -12px$/);
  assert.match(lift[2], /0px 6px 14px -4px$/);
  assert.match(lift[3], /0px 22px 48px -16px$/);
});

test('under reduced motion the lift does not move the box', async () => {
  const page = await open(browser, html({ variant: 'hero' }), { reducedMotion: 'reduce' });
  await page.locator('#c textarea').focus();
  await page.waitForTimeout(400);
  const lifted = await lift(page);
  assert.equal(lifted.transform, 'none');
  assert.notEqual(lifted.boxShadow, await token(page, 'shadow-composer', 'boxShadow'));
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
