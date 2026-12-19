import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button, Composer, IconButton } from '@iniz/ui';
import { launch, open } from './support/styled-page.mjs';

const truncating = {
  minWidth: 0,
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
};

const body = renderToStaticMarkup(
  h(Composer, {
    label: 'Message',
    id: 'c',
    variant: 'hero',
    hint: false,
    note: 'Opens pull requests. Never merges.',
    start: h(IconButton, { icon: 'upload', label: 'Attach', id: 'attach' }),
    end: h(
      Fragment,
      null,
      h(
        Button,
        { id: 'repo', variant: 'quiet', style: truncating },
        'example-org/a-repository-with-a-very-long-name-that-keeps-going',
      ),
      h(IconButton, {
        type: 'submit',
        variant: 'accent',
        round: true,
        icon: 'arrow-up',
        label: 'Send',
        id: 'go',
      }),
    ),
  }),
);

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const rect = (page, sel) => page.locator(sel).boundingBox();
const centre = (r) => r.y + r.height / 2;

test('at 320px a long end control truncates, and start and end stay on one row above the note', async () => {
  const page = await open(browser, body, { width: 320, touch: true });
  const [a, r, g, n, form, end] = await Promise.all([
    rect(page, '#attach'),
    rect(page, '#repo'),
    rect(page, '#go'),
    rect(page, '.os-composer-note'),
    rect(page, '#c'),
    rect(page, '.os-composer-end'),
  ]);
  const overflow = await page.evaluate(
    () =>
      globalThis.document.documentElement.scrollWidth -
      globalThis.document.documentElement.clientWidth,
  );
  assert.ok(overflow <= 0, 'the page does not scroll sideways');
  assert.ok(Math.abs(centre(a) - centre(end)) <= 1, 'start and end share one row');
  assert.ok(Math.abs(centre(a) - centre(g)) <= 1, 'the submit button is on that row');
  assert.ok(g.x + g.width <= form.x + form.width, 'the submit button is inside the box');
  assert.ok(r.x >= a.x + a.width, 'the long control starts after the start control');
  assert.ok(n.y >= Math.max(a.y + a.height, r.y + r.height, g.y + g.height), 'the note is below');
});

test('at 1280px the end slot keeps its natural width', async () => {
  const page = await open(browser, body);
  const [r, g, end] = await Promise.all([
    rect(page, '#repo'),
    rect(page, '#go'),
    rect(page, '.os-composer-end'),
  ]);
  const clipped = await page.locator('#repo').evaluate((el) => el.scrollWidth > el.clientWidth);
  assert.equal(clipped, false, 'the long label shows in full');
  assert.ok(end.width >= r.width + g.width, 'the slot holds both controls');
  assert.ok(
    Math.abs(g.x + g.width - (end.x + end.width)) <= 1,
    'the submit button is at its right edge',
  );
});
