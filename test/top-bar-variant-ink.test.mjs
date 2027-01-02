import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button, IconButton, TopBar } from '@iniz/ui';
import { launch, open, token } from './support/styled-page.mjs';

// The bar sets the chrome ink on the buttons in its end slot while they are hovered or pressed. A
// button whose variant brings its own ink and fill keeps that ink, or its label lands on a fill of
// nearly the same lightness. A plain or quiet bar button still takes the chrome ink.

const OWN = ['primary', 'destructive', 'accent', 'danger'];
const PLAIN = ['default', 'quiet'];

const bar = renderToStaticMarkup(
  h(TopBar, {
    variant: 'pane',
    start: h('span', null, 'Title'),
    end: [
      ...[...OWN, ...PLAIN].map((variant) =>
        h(Button, { key: variant, variant, id: variant }, 'Action'),
      ),
      h(IconButton, { key: 'icon', id: 'icon', label: 'More', icon: 'dots' }),
      h(IconButton, {
        key: 'accent-icon',
        id: 'accent-icon',
        label: 'Go',
        icon: 'dots',
        variant: 'accent',
      }),
    ],
  }),
);

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const colour = (page, id) =>
  page.locator('#' + id).evaluate((el) => globalThis.getComputedStyle(el).color);

/** The label colour at rest, under the pointer, and while pressed. */
async function inks(page, id) {
  await page.mouse.move(2, 2);
  const rest = await colour(page, id);
  await page.locator('#' + id).hover();
  const hover = await colour(page, id);
  await page.mouse.down();
  const press = await colour(page, id);
  await page.mouse.up();
  return { rest, hover, press };
}

for (const scheme of ['light', 'dark']) {
  test(`${scheme}: a variant button in the end slot keeps its ink on hover and press`, async () => {
    const page = await open(browser, bar, { scheme });
    for (const id of [...OWN, 'accent-icon']) {
      const { rest, hover, press } = await inks(page, id);
      assert.equal(hover, rest, `${id} on hover`);
      assert.equal(press, rest, `${id} on press`);
    }
    await page.context().close();
  });

  test(`${scheme}: a plain or quiet button in the end slot still takes the chrome ink`, async () => {
    const page = await open(browser, bar, { scheme });
    const chrome = await token(page, 'on-chrome', 'color');
    for (const id of [...PLAIN, 'icon']) {
      const { hover, press } = await inks(page, id);
      assert.equal(hover, chrome, `${id} on hover`);
      assert.equal(press, chrome, `${id} on press`);
    }
    await page.context().close();
  });
}
