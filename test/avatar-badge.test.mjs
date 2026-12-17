import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Avatar } from '@iniz/ui';
import { launch, open } from './support/styled-page.mjs';

const SIZES = ['xs', 'sm', 'md', 'lg'];
const body = renderToStaticMarkup(
  h(
    'div',
    { style: { display: 'flex', gap: 24, padding: 24, alignItems: 'stretch' } },
    SIZES.map((size) =>
      h(Avatar, {
        key: size,
        name: 'Rosa Park',
        size,
        badge: { glyph: 'at-sign', label: 'mentioned you' },
      }),
    ),
  ),
);

/** How far the badge reaches past the avatar's right and bottom edges, and how deep it cuts into the circle. */
const reach = (page, size) =>
  page.locator(`.os-avatar[data-size="${size}"]`).evaluate((avatar) => {
    const a = avatar.getBoundingClientRect();
    const b = avatar.parentElement.querySelector('.os-avatar-badge').getBoundingClientRect();
    const centre = (r) => [r.left + r.width / 2, r.top + r.height / 2];
    const [ax, ay] = centre(a);
    const [bx, by] = centre(b);
    const bite = a.width / 2 + b.width / 2 - Math.hypot(bx - ax, by - ay);
    return { right: b.right - a.right, bottom: b.bottom - a.bottom, bite };
  });

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

test('a badge cuts about 2px into the circle at every size, also in a row that stretches', async () => {
  const page = await open(browser, body, {});
  for (const size of SIZES) {
    const { right, bottom, bite } = await reach(page, size);
    assert.equal(right, bottom, size);
    assert.ok(Number.isInteger(right), `${size}: the badge sits on a whole pixel`);
    assert.ok(bite > 1.5 && bite < 3, `${size}: cuts ${bite.toFixed(2)}px into the circle`);
  }
});
