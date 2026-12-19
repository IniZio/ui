import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Sidebar } from '@iniz/ui';

// A group with no heading can still name its list for assistive technology. A visible label wins.

const links = [{ label: 'Runs', href: '#' }];
const render = (group) => renderToStaticMarkup(h(Sidebar, { groups: [{ links, ...group }] }));
const list = (html) => html.match(/<ul[^>]*>/)[0];

test('a group with no label and an aria-label names its list and draws no heading', () => {
  const html = render({ 'aria-label': 'Projects' });
  assert.match(list(html), /aria-label="Projects"/);
  assert.doesNotMatch(html, /<p /);
});

test('a group with a label keeps the label as the name', () => {
  const html = render({ label: 'Workspace', 'aria-label': 'Projects' });
  assert.match(list(html), /aria-label="Workspace"/);
  assert.doesNotMatch(html, /aria-label="Projects"/);
});

test('a group with neither has an unnamed list', () => {
  assert.doesNotMatch(list(render({})), /aria-label/);
});
