import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button } from '@inizio/ui';

test('Button renders the os-button class and its variant through the exports map', () => {
  const html = renderToStaticMarkup(createElement(Button, { variant: 'primary' }, 'Save'));
  assert.match(html, /class="os-button"/);
  assert.match(html, /data-variant="primary"/);
});

test('the ./os.css export resolves to a file that contains .os-button', async () => {
  const href = import.meta.resolve('@inizio/ui/os.css');
  assert.match(href, /\/dist\/os\.css$/);
  const css = await readFile(fileURLToPath(href), 'utf8');
  assert.ok(css.includes('.os-button'));
});
