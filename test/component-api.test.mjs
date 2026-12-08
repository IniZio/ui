import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button, EmptyState, ErrorState, Icon, PageHead, TableRow } from '@inizio/ui';

const html = (element) => renderToStaticMarkup(element);

test('a busy Button is aria-busy and aria-disabled but not disabled, so it keeps focus', () => {
  const busy = html(h(Button, { busy: true }, 'Retry'));
  assert.match(busy, /aria-busy="true"/);
  assert.match(busy, /aria-disabled="true"/);
  assert.doesNotMatch(busy, /\sdisabled/);
  assert.match(busy, /data-glyph="status-run"/);
  assert.doesNotMatch(html(h(Button, null, 'Retry')), /aria-busy|aria-disabled|status-run/);
});

test('a busy Button ignores presses and an idle one passes them on', () => {
  const calls = [];
  const press = (props) => {
    let prevented = false;
    Button(props).props.onClick({ preventDefault: () => (prevented = true) });
    return prevented;
  };
  assert.equal(press({ busy: true, onClick: () => calls.push('busy') }), true);
  assert.equal(press({ onClick: () => calls.push('idle') }), false);
  assert.deepEqual(calls, ['idle']);
});

test('ErrorState shows its retry Button busy only while retrying', () => {
  const retry = () => {};
  const idle = html(h(ErrorState, { title: 'Failed', onRetry: retry }));
  const running = html(h(ErrorState, { title: 'Failed', onRetry: retry, retrying: true }));
  assert.doesNotMatch(idle, /aria-busy/);
  assert.match(running, /<button[^>]*aria-busy="true"/);
});

test('EmptyState and ErrorState take heading level 1 and a node as the glyph', () => {
  assert.match(html(h(EmptyState, { title: 'None', headingLevel: 1 })), /<h1 /);
  assert.match(html(h(ErrorState, { title: 'Failed', headingLevel: 1 })), /<h1 /);
  const node = html(h(EmptyState, { title: 'None', glyph: h(Icon, { name: 'search' }) }));
  assert.equal(node, html(h(EmptyState, { title: 'None', glyph: 'search' })));
  assert.match(
    html(h(EmptyState, { title: 'None', glyph: h('span', { id: 'own' }) })),
    /<span id="own">/,
  );
});

test('PageHead renders a title that can take focus from code only', () => {
  assert.match(html(h(PageHead, { title: 'Runs' })), /<h1 [^>]*tabindex="-1"/);
});

test('a TableRow is interactive only when it says so', () => {
  const row = (props) => html(h('table', null, h('tbody', null, h(TableRow, props, h('td')))));
  assert.match(row({ interactive: true }), /data-interactive=""/);
  assert.doesNotMatch(row({ onClick() {} }), /data-interactive/);
});
