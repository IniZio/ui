import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Sidebar } from '@iniz/ui';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// railSearch keeps a search button in the head of the rail, where the search field gives way: a 36px
// raised control with the search glyph that the product wires to its own search. Unfolded, the
// product's own search field in the head stays as it is, and the button is out of the way.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

const groups = [{ links: [{ label: 'Inbox', href: '#', icon: 'inbox' }] }];
const head = h('input', {
  type: 'search',
  'aria-label': 'Find',
  className: 'os-input-group-control',
});
const markup = (props) =>
  renderToStaticMarkup(
    h(Sidebar, { groups, head, railSearch: { label: 'Search tasks', onClick() {} }, ...props }),
  );

let browser;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

async function open(html, width = 1280) {
  const page = await browser.newPage({ viewport: { width, height: 700 } });
  page.setDefaultTimeout(5000);
  await page.setContent(withStyles('<html><body>' + html + '</body></html>', css));
  return page;
}

const button = (page) => page.getByRole('button', { name: 'Search tasks' });

const read = (locator) =>
  locator.evaluate((el) => {
    const probe = globalThis.document.createElement('i');
    globalThis.document.body.append(probe);
    const token = (name, property) => {
      probe.style[property] = 'var(--os-' + name + ')';
      return globalThis.getComputedStyle(probe)[property];
    };
    const cs = globalThis.getComputedStyle(el);
    const box = el.getBoundingClientRect();
    const out = {
      display: cs.display,
      width: box.width,
      height: box.height,
      background: cs.backgroundColor,
      shadow: cs.boxShadow,
      radius: cs.borderTopLeftRadius,
      control: token('control', 'backgroundColor'),
      shadowControl: token('shadow-control', 'boxShadow'),
      shadowHover: token('shadow-control-hover', 'boxShadow'),
      radiusControl: token('radius-control', 'width'),
      glyphs: el.querySelectorAll('svg[data-glyph="search"]').length,
      head: el.closest('.os-sidebar-head') !== null,
    };
    probe.remove();
    return out;
  });

test('a link is an anchor, and without href a button', () => {
  assert.match(markup({ rail: true }), /<button[^>]*aria-label="Search tasks"/);
  const out = markup({ rail: true, railSearch: { label: 'Search tasks', href: '#search' } });
  assert.match(out, /<a [^>]*href="#search"[^>]*aria-label="Search tasks"/);
});

test('without the option the head has no search button', () => {
  assert.doesNotMatch(markup({ rail: true, railSearch: undefined }), /rail-search/);
});

test('in the rail it is a 36px raised control with the search glyph, in the head', async () => {
  const page = await open(markup({ rail: true }));
  const m = await read(button(page));
  assert.equal(m.width, 36);
  assert.equal(m.height, 36);
  assert.equal(m.background, m.control);
  assert.equal(m.shadow, m.shadowControl);
  assert.equal(m.radius, m.radiusControl);
  assert.equal(m.glyphs, 1);
  assert.equal(m.head, true);
});

test('hover lifts it', async () => {
  const page = await open(markup({ rail: true }));
  await button(page).hover();
  await page.waitForTimeout(250);
  const m = await read(button(page));
  assert.equal(m.shadow, m.shadowHover);
});

test('the search field gives way in the rail and the button takes its place', async () => {
  const page = await open(
    markup({
      rail: true,
      head: h('input', { id: 'field', type: 'search', className: 'os-input-group' }),
    }),
  );
  assert.equal(await page.locator('#field').isVisible(), false);
  assert.equal(await button(page).isVisible(), true);
});

test('unfolded, the button is out of the way and the head stays as the product set it', async () => {
  const page = await open(markup({ rail: false }));
  const control = page.locator('.os-sidebar-rail-search');
  assert.equal(await control.count(), 1);
  assert.equal(await control.isVisible(), false);
  assert.equal(await page.getByRole('searchbox', { name: 'Find' }).isVisible(), true);
});

test('where the width makes the rail, the button shows', async () => {
  const page = await open(markup({}), 800);
  assert.equal(await button(page).isVisible(), true);
  const wide = await open(markup({}), 1280);
  assert.equal(await button(wide).isVisible(), false);
});

test('pressing it calls the product', async () => {
  const code = await bundle(`import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Sidebar } from ${JSON.stringify(entry)};
window.pressed = 0;
createRoot(document.getElementById('root')).render(
  h(Sidebar, { rail: true, groups: ${JSON.stringify(groups)}, railSearch: { label: 'Search tasks', onClick: () => { window.pressed += 1; } } }),
);`);
  const page = await open('<div id="root"></div>');
  await page.addScriptTag({ content: code });
  await button(page).click();
  assert.equal(await page.evaluate(() => globalThis.pressed), 1);
  assert.equal(await button(page).getAttribute('aria-label'), 'Search tasks');
});
