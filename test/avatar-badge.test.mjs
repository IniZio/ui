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

/** How far the badge reaches past the avatar's right and bottom edges, and how much of the avatar it covers. */
const reach = (page, size) =>
  page.locator(`.os-avatar[data-size="${size}"]`).evaluate((avatar) => {
    const a = avatar.getBoundingClientRect();
    const b = avatar.parentElement.querySelector('.os-avatar-badge').getBoundingClientRect();
    return { right: b.right - a.right, bottom: b.bottom - a.bottom, covers: a.right - b.left };
  });

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

test('a badge sits half outside its avatar at every size, also in a row that stretches', async () => {
  const page = await open(browser, body, {});
  for (const size of SIZES) {
    assert.deepEqual(await reach(page, size), { right: 6, bottom: 6, covers: 6 }, size);
  }
});
