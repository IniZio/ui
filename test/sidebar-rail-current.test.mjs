import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Sidebar } from '@iniz/ui';
import { withStyles } from './support/styled-html.mjs';

// The rail's current link is a raised tile with the nav-current shadow on the canvas, so a theme
// with a tinted page gets the lifted white tile with no rule of its own.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const html = renderToStaticMarkup(
  h(Sidebar, {
    rail: true,
    groups: [
      {
        links: [
          { label: 'Home', href: '#', icon: 'inbox', current: true },
          { label: 'Tasks', href: '#', icon: 'list' },
        ],
      },
    ],
  }),
);

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1280, height: 700 } });
  page.setDefaultTimeout(5000);
  await page.setContent(
    withStyles('<html><body style="--k-hue: 60; --k-chroma: 0.02">' + html + '</body></html>', css),
  );
});
after(() => browser?.close());

const look = (selector) =>
  page.locator(selector).evaluate((el) => {
    const probe = globalThis.document.createElement('i');
    globalThis.document.body.append(probe);
    const token = (name, property) => {
      probe.style[property] = 'var(--os-' + name + ')';
      return globalThis.getComputedStyle(probe)[property];
    };
    const cs = globalThis.getComputedStyle(el);
    const out = {
      background: cs.backgroundColor,
      shadow: cs.boxShadow,
      radius: cs.borderTopLeftRadius,
      tile: token('nav-current', 'backgroundColor'),
      lift: token('shadow-nav-current', 'boxShadow'),
      control: token('radius-control', 'width'),
      canvas: token('bg', 'backgroundColor'),
      nav: globalThis.getComputedStyle(el.closest('.os-sidebar')).backgroundColor,
    };
    probe.remove();
    return out;
  });

test('the current link in the rail is the raised tile with the nav-current shadow', async () => {
  const m = await look('.os-sidebar-link[aria-current="page"]');
  assert.equal(m.background, m.tile);
  assert.equal(m.shadow, m.lift);
  assert.equal(m.radius, m.control);
  assert.notEqual(m.background, m.nav);
});

test('the other links in the rail stay flat on the canvas', async () => {
  const m = await look('.os-sidebar-link:not([aria-current])');
  assert.equal(m.background, 'rgba(0, 0, 0, 0)');
  assert.equal(m.shadow, 'none');
});
