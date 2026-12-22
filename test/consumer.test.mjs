import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { Script, createContext } from 'node:vm';
import { URL, fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button, Icon } from '@iniz/ui';
import { GLYPH_NAMES } from '../src/icons/glyphs.ts';

test('Button renders the os-button class and its variant through the exports map', () => {
  const html = renderToStaticMarkup(createElement(Button, { variant: 'primary' }, 'Save'));
  assert.match(html, /class="os-button"/);
  assert.match(html, /data-variant="primary"/);
});

test('the ./os.css export resolves to a file that contains .os-button', async () => {
  const href = import.meta.resolve('@iniz/ui/os.css');
  assert.match(href, /\/dist\/os\.css$/);
  const css = await readFile(fileURLToPath(href), 'utf8');
  assert.ok(css.includes('.os-button'));
});

test('the ./base.css export resolves to the page base, which os.css leaves out', async () => {
  const base = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/base.css')), 'utf8');
  const os = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
  assert.match(base, /@layer os\.base \{[^]*\bbody \{/);
  assert.doesNotMatch(os, /(^|[\s,}])(body|html|::selection)\s*[{,]/);
});

test('the ./fonts.css export resolves to a file that references a woff2 that exists', async () => {
  const href = import.meta.resolve('@iniz/ui/fonts.css');
  assert.match(href, /\/dist\/fonts\.css$/);
  const css = await readFile(fileURLToPath(href), 'utf8');
  const fonts = [...css.matchAll(/url\('?([^')]+\.woff2)'?\)/g)].map((m) => m[1]);
  assert.ok(fonts.length > 0, 'fonts.css references no woff2 file');
  for (const font of fonts) await access(fileURLToPath(new URL(font, href)));
});

test('the ./icons.svg export resolves to a sprite with one symbol per glyph', async () => {
  const href = import.meta.resolve('@iniz/ui/icons.svg');
  assert.match(href, /\/dist\/icons\.svg$/);
  const svg = await readFile(fileURLToPath(href), 'utf8');
  const ids = [...svg.matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(ids, GLYPH_NAMES);
});

/** A page with no elements. It records what os.js listens to and what it watches. */
function fakePage() {
  const listened = new Map();
  const watched = [];
  const document = {
    addEventListener: (type, _fn, capture) => listened.set(type, capture),
    querySelectorAll: () => [],
  };
  class MutationObserver {
    observe(target, options) {
      watched.push([target, options]);
    }
  }
  return { document, listened, watched, context: createContext({ document, MutationObserver }) };
}

test('the ./os.js export is a classic script that listens on document and watches it for added elements', async () => {
  const href = import.meta.resolve('@iniz/ui/os.js');
  assert.match(href, /\/dist\/os\.js$/);
  const code = await readFile(fileURLToPath(href), 'utf8');
  assert.doesNotMatch(code, /setAttribute\(\s*['"`]style/);
  const { document, listened, watched, context } = fakePage();
  new Script(code).runInContext(context);
  assert.deepEqual([...listened.keys()].sort(), [
    'beforetoggle',
    'click',
    'contextmenu',
    'dragend',
    'dragenter',
    'dragleave',
    'dragover',
    'dragstart',
    'drop',
    'focusin',
    'focusout',
    'keydown',
    'mouseout',
    'mouseover',
    'pointerdown',
    'toggle',
  ]);
  assert.equal(watched.length, 1);
  assert.equal(watched[0][0], document);
  assert.deepEqual({ ...watched[0][1] }, { childList: true, subtree: true });
});

test('os.js captures toggle and beforetoggle, which do not bubble, and bubbles every other event', async () => {
  const href = import.meta.resolve('@iniz/ui/os.js');
  const code = await readFile(fileURLToPath(href), 'utf8');
  const { listened, context } = fakePage();
  new Script(code).runInContext(context);
  for (const [type, capture] of listened)
    assert.equal(capture, type === 'toggle' || type === 'beforetoggle', type);
});

test('Icon renders the os-icon class, hidden unless it has a label', () => {
  const hidden = renderToStaticMarkup(createElement(Icon, { name: 'bell' }));
  assert.match(hidden, /class="os-icon"/);
  assert.match(hidden, /aria-hidden="true"/);
  const named = renderToStaticMarkup(createElement(Icon, { name: 'bell', label: 'Alerts' }));
  assert.match(named, /role="img"/);
  assert.match(named, /aria-label="Alerts"/);
  assert.doesNotMatch(named, /aria-hidden/);
});
