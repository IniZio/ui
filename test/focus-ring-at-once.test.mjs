import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// The State row of the Motion table in docs/design-language.md: the focus ring appears and goes at once.
// Tab onto a control and the first painted frame already shows the ring. Tab off it and the first painted
// frame after the blur shows none. No frame carries a step between the two.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

const CONTROLS = ['Button', 'IconButton', 'Input'];

const html = `<div style="padding:40px;display:flex;gap:16px">
<button class="os-button" type="button" data-size="md" data-probe="Button">Save</button>
<button class="os-icon-button" type="button" aria-label="Play" data-size="md" data-probe="IconButton">P</button>
<input class="os-input" aria-label="Name" data-size="md" data-probe="Input">
<button type="button" data-after>After</button></div>`;

const react = await bundle(`import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, IconButton, Input } from ${JSON.stringify(entry)};
createRoot(document.getElementById('root')).render(
  h('div', { style: { padding: 40, display: 'flex', gap: 16 } },
    h(Button, { 'data-probe': 'Button' }, 'Save'),
    h(IconButton, { icon: 'play', label: 'Play', 'data-probe': 'IconButton' }),
    h(Input, { 'aria-label': 'Name', 'data-probe': 'Input' }),
    h('button', { type: 'button', 'data-after': '' }, 'After')));`);

const pages = {
  'plain HTML': (page) =>
    page.setContent(withStyles('<html><body style="margin:0">' + html + '</body></html>', css)),
  React: async (page) => {
    await page.setContent(
      withStyles('<html><body style="margin:0"><div id="root"></div></body></html>', css),
    );
    await page.addScriptTag({ content: react });
  },
};

let browser;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

/** The ring of the probed control on every painted frame from now on. */
const record = (page, name) =>
  page.evaluate((probe) => {
    const state = { frames: [], stop: false };
    globalThis.__ring = state;
    const el = globalThis.document.querySelector(`[data-probe="${probe}"]`);
    const loop = () => {
      if (state.stop) return;
      const cs = globalThis.getComputedStyle(el);
      const outline = [cs.outlineStyle, cs.outlineWidth, cs.outlineColor, cs.outlineOffset];
      state.frames.push([...outline, cs.boxShadow].join(' | '));
      globalThis.requestAnimationFrame(loop);
    };
    globalThis.requestAnimationFrame(loop);
  }, name);

for (const [kind, load] of Object.entries(pages)) {
  describe(kind, () => {
    for (const name of CONTROLS) {
      test(`${name}: the focus ring appears and goes at once`, async () => {
        const page = await browser.newPage({ viewport: { width: 1000, height: 400 } });
        page.setDefaultTimeout(5000);
        try {
          await load(page);
          await page.locator(`[data-probe="${name}"]`).waitFor();
          await page.waitForTimeout(300);
          await record(page, name);
          await page.waitForTimeout(100);
          const order = CONTROLS.indexOf(name) + 1;
          for (let i = 0; i < order; i++) await page.keyboard.press('Tab');
          await page.waitForTimeout(400);
          await page.keyboard.press('Tab');
          await page.waitForTimeout(400);
          const frames = await page.evaluate(() => {
            globalThis.__ring.stop = true;
            return globalThis.__ring.frames;
          });
          const rest = frames[0];
          const steps = frames.filter((f, i) => i === 0 || f !== frames[i - 1]);
          assert.equal(steps.length, 3, `rest, ring, rest expected, got ${steps.length} looks`);
          assert.equal(steps[2], rest, 'the ring did not go');
          assert.notEqual(steps[1], rest, 'focus showed no ring');
        } finally {
          await page.close();
        }
      });
    }
  });
}
