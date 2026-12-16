import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { withStyles } from './support/styled-html.mjs';

// An unread count is a filled accent circle with on-accent numerals; a plain count is muted text.

const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const fixture = await readFile(
  new URL('../src/components/Sidebar/Sidebar.html', import.meta.url),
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

const read = (selector) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => {
      const probe = globalThis.document.createElement('i');
      globalThis.document.body.append(probe);
      const token = (name) => {
        probe.style.color = 'var(--os-' + name + ')';
        return globalThis.getComputedStyle(probe).color;
      };
      const cs = globalThis.getComputedStyle(el);
      const out = {
        height: el.getBoundingClientRect().height,
        width: el.getBoundingClientRect().width,
        background: cs.backgroundColor,
        color: cs.color,
        radius: cs.borderTopLeftRadius,
        numerals: cs.fontVariantNumeric,
        fill: token('accent-fill'),
        onAccent: token('on-accent'),
        muted: token('muted'),
      };
      probe.remove();
      return out;
    });

const full = '.os-sidebar:not([data-rail]) .os-sidebar-count';

test('an unread count is a filled accent circle with on-accent text', async () => {
  const c = await read(full + '[data-unread]');
  assert.equal(c.background, c.fill);
  assert.equal(c.color, c.onAccent);
  assert.equal(c.height, 18);
  assert.ok(c.width >= 18);
  assert.match(c.numerals, /tabular-nums/);
  assert.ok(parseFloat(c.radius) >= 9);
});

test('a plain count is muted text with no fill', async () => {
  const c = await read(full + ':not([data-unread])');
  assert.equal(c.color, c.muted);
  assert.equal(c.background, 'rgba(0, 0, 0, 0)');
});
