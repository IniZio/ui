import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button, ErrorState } from '@iniz/ui';

const html = (props) => renderToStaticMarkup(h(ErrorState, { title: 'Could not load', ...props }));
const link = h(Button, { href: '/status', variant: 'quiet' }, 'Open status page');

test('an action node is shown in the action row of an error with no retry', () => {
  const out = html({ action: link });
  assert.match(
    out,
    /<div class="os-error-state-action"><a [^>]*href="\/status"[^>]*>Open status page<\/a><\/div>/,
  );
  assert.doesNotMatch(out, /Retry/);
});

test('an action node sits beside the retry button, after it', () => {
  const out = html({ onRetry: () => {}, action: link });
  assert.match(out, />Retry<[\s\S]*Open status page/);
  assert.equal(out.match(/os-error-state-action/g).length, 1, 'one row holds both');
});

test('with neither retry nor action there is no action row', () => {
  assert.doesNotMatch(html({}), /os-error-state-action/);
});
