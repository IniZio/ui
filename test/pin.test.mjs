import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Pin } from '@iniz/ui';

const html = (props) =>
  renderToStaticMarkup(h(Pin, { state: 'open', label: 'Thread 3', ...props }));
const glyphOf = (out) => /data-glyph="([^"]+)"/.exec(out)?.[1];
const textOf = (out) => out.replace(/<[^>]*>/g, '');

test('an overlay pin is a button named by its label', () => {
  const out = html({ number: 3 });
  assert.match(out, /^<button [^>]*type="button"/);
  assert.match(out, /aria-label="Thread 3"/);
});

test('an inline pin is a named image, not a button', () => {
  const out = html({ number: 3, placement: 'inline' });
  assert.doesNotMatch(out, /<button/);
  assert.match(out, /^<span [^>]*role="img"/);
  assert.match(out, /aria-label="Thread 3"/);
});

test('the caller positions an overlay pin through style and className', () => {
  const out = html({ number: 1, className: 'mine', style: { left: 10, top: 20 } });
  assert.match(out, /class="[^"]*\bmine\b/);
  assert.match(out, /style="left:10px;top:20px"/);
});

test('a number from 1 to 99 shows as digits', () => {
  for (const n of [1, 42, 99]) {
    const out = html({ number: n });
    assert.equal(textOf(out), String(n));
    assert.equal(glyphOf(out), undefined);
  }
});

test('no number, or one past 99, shows the message glyph', () => {
  for (const number of [undefined, 0, 100]) {
    const out = html({ number });
    assert.equal(textOf(out), '');
    assert.equal(glyphOf(out), 'message-square');
  }
});

test('draft, resolved and outdated show their glyph instead of the number', () => {
  const expected = { draft: 'plus', resolved: 'tick', outdated: 'unlink' };
  for (const [state, glyph] of Object.entries(expected)) {
    for (const placement of ['overlay', 'inline']) {
      const out = html({ state, number: 7, placement });
      assert.equal(glyphOf(out), glyph, state + ' ' + placement);
      assert.equal(textOf(out), '', state + ' ' + placement);
    }
  }
});

test('selected and hollow keep the number', () => {
  for (const state of ['selected', 'hollow']) {
    assert.equal(textOf(html({ state, number: 12 })), '12');
    assert.equal(textOf(html({ state, number: 12, placement: 'inline' })), '12');
  }
});

test('a count makes a stack marker that shows the count', () => {
  assert.equal(textOf(html({ count: 5, number: 2, label: '5 threads' })), '5');
  assert.equal(textOf(html({ count: 140, label: '140 threads' })), '99+');
});

test('the state and placement reach the markup the stylesheet keys on', () => {
  const out = html({ state: 'outdated', placement: 'inline' });
  assert.match(out, /data-pin="outdated"/);
  assert.match(out, /data-placement="inline"/);
  assert.match(html({}), /data-placement="overlay"/);
});
