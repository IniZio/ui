import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// An idle DropOverlay is hidden, not only transparent: at opacity 0 it still paints a layer, and Chrome
// then composites what sits above it with greyscale text. Its live region stays visible, so it stays
// in the accessibility tree and announces the label when the overlay turns active. The fade out
// still plays: the overlay hides only once it ends.

const entry = JSON.stringify(fileURLToPath(import.meta.resolve('@iniz/ui')));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const LABEL = 'Drop to upload to Reports';

const SOURCE = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { DropOverlay } from ${entry};
const zone = (id, active) =>
  h('div', { id, className: 'zone' }, h(DropOverlay, { active, label: ${JSON.stringify(LABEL)} }));
createRoot(globalThis.document.getElementById('root')).render(
  h('div', null, zone('idle', false), zone('active', true)),
);`;

const plain = (id, active) => `<div id="${id}" class="zone">
  <div class="os-drop-overlay"${active ? ' data-active=""' : ''}>
    <div class="os-drop-overlay-frame" aria-hidden="true"><div class="os-drop-overlay-card"><span class="os-drop-overlay-label">${LABEL}</span></div></div>
    <span class="os-visually-hidden os-drop-overlay-status" role="status" aria-live="polite"></span>
  </div></div>`;

const LAYOUT = '<style>.zone{position:relative;width:300px;height:120px}</style>';

let browser;
let code;
before(async () => {
  code = await bundle(SOURCE);
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

const open = async (rendering, reducedMotion = 'no-preference') => {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 }, reducedMotion });
  const body =
    rendering === 'react' ? '<div id="root"></div>' : plain('idle', false) + plain('active', true);
  await page.setContent(
    withStyles('<html><head>' + LAYOUT + '</head><body>' + body + '</body></html>', css),
  );
  await page.addScriptTag({ content: rendering === 'react' ? code : script });
  await page.locator('#active .os-drop-overlay').waitFor({ state: 'attached' });
  return page;
};

/** The computed visibility and transition of a zone's overlay and of its live region. */
const read = (page, id) =>
  page.locator('#' + id + ' .os-drop-overlay').evaluate((el) => {
    const s = globalThis.getComputedStyle(el);
    const delays = s.transitionDelay.split(', ');
    const region = el.querySelector('[role="status"]');
    return {
      root: s.visibility,
      region: globalThis.getComputedStyle(region).visibility,
      transition: s.transitionProperty
        .split(', ')
        .map((p, i) => p + ' ' + delays[i % delays.length]),
    };
  });

for (const rendering of ['react', 'html']) {
  test(`${rendering}: idle, the overlay is hidden and its live region is not`, async () => {
    const page = await open(rendering);
    try {
      const idle = await read(page, 'idle');
      assert.equal(idle.root, 'hidden');
      assert.equal(idle.region, 'visible');
      const active = await read(page, 'active');
      assert.equal(active.root, 'visible');
      assert.equal(active.region, 'visible');
    } finally {
      await page.close();
    }
  });

  test(`${rendering}: the idle live region stays in the accessibility tree`, async () => {
    const page = await open(rendering);
    try {
      assert.equal(await page.locator('#idle').getByRole('status').count(), 1);
      assert.equal(await page.locator('#active').getByRole('status').count(), 1);
    } finally {
      await page.close();
    }
  });

  test(`${rendering}: it hides after the fade out and shows at once on the way in`, async () => {
    const page = await open(rendering);
    const calm = await open(rendering, 'reduce');
    try {
      assert.deepEqual((await read(page, 'idle')).transition, ['opacity 0s', 'visibility 0.15s']);
      assert.deepEqual((await read(page, 'active')).transition, ['opacity 0s', 'visibility 0s']);
      assert.equal((await read(calm, 'idle')).transition.length, 1, 'no transition, all at once');
    } finally {
      await page.close();
      await calm.close();
    }
  });
}

test('react: turning idle keeps it visible through the fade, then hides it', async () => {
  const page = await open('react');
  try {
    const states = await page.locator('#active .os-drop-overlay').evaluate(async (el) => {
      el.removeAttribute('data-active');
      const seen = () => globalThis.getComputedStyle(el).visibility;
      const during = seen();
      await new Promise((done) => globalThis.setTimeout(done, 400));
      return { during, after: seen() };
    });
    assert.deepEqual(states, { during: 'visible', after: 'hidden' });
  } finally {
    await page.close();
  }
});
