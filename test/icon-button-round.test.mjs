import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { IconButton } from '@iniz/ui';
import { launch, open, style } from './support/styled-page.mjs';

const html = (props) =>
  renderToStaticMarkup(h(IconButton, { label: 'Send', icon: 'arrow-up', ...props }));

test('round is a boolean that renders as data-round, false leaves the markup as it was', () => {
  assert.match(html({ round: true }), /data-round=""/);
  assert.doesNotMatch(html({ round: false }), /data-round/);
  assert.doesNotMatch(html({}), /data-round/);
  assert.doesNotMatch(html({ round: true }), /data-shape/);
});

const body = html({ round: true, variant: 'accent', id: 'r' }) + html({ id: 'plain' });

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

test('a round button is a 36px circle with a fully rounded edge', async () => {
  const page = await open(browser, body);
  const box = await page.locator('#r').boundingBox();
  assert.equal(box.width, 36);
  assert.equal(box.height, 36);
  const { borderRadius } = await style(page, '#r', ['borderRadius']);
  assert.ok(parseFloat(borderRadius) >= 18, borderRadius);
});

test('a round button under a finger is 44px, a circle still', async () => {
  const page = await open(browser, body, { width: 390, touch: true });
  const box = await page.locator('#r').boundingBox();
  assert.ok(Math.abs(box.width - 44) < 0.01, String(box.width));
  assert.ok(Math.abs(box.height - 44) < 0.01, String(box.height));
});

test('a default button keeps the control square', async () => {
  const page = await open(browser, body);
  const box = await page.locator('#plain').boundingBox();
  assert.equal(box.width, 28);
  assert.equal(box.height, 28);
});
