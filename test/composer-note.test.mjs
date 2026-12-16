import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button, Composer } from '@iniz/ui';
import { launch, open, style, token } from './support/styled-page.mjs';

const html = (extra) =>
  renderToStaticMarkup(
    h(Composer, {
      label: 'Message',
      id: 'c',
      start: h(Button, { variant: 'quiet', id: 'attach' }, 'Attach'),
      end: h(Button, { type: 'submit', variant: 'primary', id: 'go' }, 'Start'),
      ...extra,
    }),
  );

test('a note renders in the foot row after the start controls, and only when given', () => {
  const out = html({ note: 'Opens pull requests. Never merges.' });
  assert.match(out, /class="os-composer-note"[^>]*>Opens pull requests\. Never merges\.</);
  assert.match(out, /data-note/);
  assert.ok(out.indexOf('os-composer-start') < out.indexOf('os-composer-note'));
  assert.ok(out.indexOf('os-composer-note') < out.indexOf('os-composer-end'));
  assert.doesNotMatch(html({}), /os-composer-note|data-note/);
});

let browser;
before(async () => {
  browser = await launch();
});
after(() => browser?.close());

const rect = (page, sel) => page.locator(sel).boundingBox();
const body = html({ note: 'Opens pull requests. Never merges.' });

test('the note is one muted 12px line', async () => {
  const page = await open(browser, body);
  const n = await style(page, '.os-composer-note', ['fontSize', 'color']);
  assert.equal(n.fontSize, '12px');
  assert.equal(n.color, await token(page, 'muted', 'color'));
});

test('on a desktop the note sits on the controls row, between the start and end controls', async () => {
  const page = await open(browser, body);
  const [a, n, g] = await Promise.all([
    rect(page, '#attach'),
    rect(page, '.os-composer-note'),
    rect(page, '#go'),
  ]);
  assert.ok(n.x >= a.x + a.width, 'after the start controls');
  assert.ok(n.x + n.width <= g.x, 'before the end controls');
  assert.ok(n.y < g.y + g.height && n.y + n.height > g.y, 'on the same row');
});

test('on a phone the note wraps under the controls, and the controls keep one row', async () => {
  const page = await open(browser, body, { width: 390, touch: true });
  const [a, n, g] = await Promise.all([
    rect(page, '#attach'),
    rect(page, '.os-composer-note'),
    rect(page, '#go'),
  ]);
  assert.ok(n.y >= Math.max(a.y + a.height, g.y + g.height), 'under both');
  assert.ok(Math.abs(a.y - g.y) < 8, 'the controls share a row');
  const form = await rect(page, '#c');
  assert.ok(n.x + n.width <= form.x + form.width, 'inside the box');
});
