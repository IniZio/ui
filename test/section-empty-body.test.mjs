import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Banner, Section } from '@iniz/ui';

// A Section draws its card only when its children render something. Conditional children that are all
// false, such as the rows of a failed load, leave the head and the status alone in the frame.

const banner = h(Banner, { tone: 'bad' }, 'Webhooks did not load.');
const card = (html) => /class="[^"]*os-section-body/.test(html);

test('children that render nothing draw no card', () => {
  for (const [name, children] of [
    ['null', null],
    ['undefined', undefined],
    ['false', false],
    ['true', true],
    ['an empty array', []],
    ['an empty string', ''],
    ['an array of only false', [false, false]],
    ['an array of nothing', [null, undefined, true, '']],
  ]) {
    assert.equal(
      card(renderToStaticMarkup(h(Section, { title: 'Webhooks' }, children))),
      false,
      name,
    );
  }
});

test('a status with conditional children that are all false holds the head and the status only', () => {
  const html = renderToStaticMarkup(
    h(Section, { title: 'Webhooks', status: banner }, [false, false]),
  );
  assert.equal(card(html), false);
  assert.match(html, /role="alert"/);
  assert.match(
    html,
    /<\/header><div class="[^"]*os-section-status[^"]*"><div[^]*<\/div><\/div><\/section>$/,
  );
});

test('children that render something keep the card', () => {
  for (const [name, children] of [
    ['a string', 'No webhooks yet.'],
    ['the number 0', 0],
    ['an array with 0', [false, 0]],
    ['an element', h('p', null, 'Row')],
    ['an array with an element', [false, h('p', { key: 'a' }, 'Row')]],
  ]) {
    const html = renderToStaticMarkup(h(Section, { title: 'Webhooks', status: banner }, children));
    assert.equal(card(html), true, name);
  }
});
