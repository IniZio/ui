import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Status } from '@iniz/ui';
import { GLYPHS } from '../src/icons/glyphs.ts';
import { withStyles } from './support/styled-html.mjs';

// Tone attention is for "a person is needed": the exclamation mark in a filled disc, in the accent.

test('the status-attention glyph is an exclamation cut from a filled disc', () => {
  const { body } = GLYPHS['status-attention'];
  assert.match(body, /fill="currentColor"/);
  assert.match(body, /fill-rule="evenodd"/);
  assert.doesNotMatch(body, /dasharray/);
});

test('tone attention draws the status-attention glyph', () => {
  const out = renderToStaticMarkup(h(Status, { tone: 'attention' }, 'Needs you'));
  assert.match(out, /data-tone="attention"/);
  assert.match(out, /data-glyph="status-attention"/);
});

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const fixture = await readFile(
  new URL('../src/components/Status/Status.html', import.meta.url),
  'utf8',
);

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.setDefaultTimeout(5000);
  await page.setContent(withStyles('<html><body>' + fixture + '</body></html>', css));
});
after(() => browser?.close());

test('the attention mark takes the accent colour', async () => {
  const m = await page
    .locator('.os-status[data-tone="attention"] > svg')
    .first()
    .evaluate((el) => {
      const probe = globalThis.document.createElement('i');
      globalThis.document.body.append(probe);
      probe.style.background = 'var(--os-accent)';
      const accent = globalThis.getComputedStyle(probe).backgroundColor;
      probe.remove();
      return { color: globalThis.getComputedStyle(el).color, accent };
    });
  assert.equal(m.color, m.accent);
});
