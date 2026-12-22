import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// The State row of the Motion table in docs/design-language.md: hover appears at once. On every frame
// after the pointer arrives, a control's fill, shadow and ink are either the rest look or the hover look,
// never a step between them.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');

const VARIANTS = ['default', 'primary', 'destructive', 'accent', 'danger', 'quiet'];
const CONTROLS = [
  ...VARIANTS.map((v) => `Button ${v}`),
  'IconButton default',
  'IconButton accent',
  'Tabs underline',
  'Tabs segmented',
];

const html = `<div style="padding:40px;display:flex;flex-wrap:wrap;gap:16px">
${VARIANTS.map((v) => `<button class="os-button" type="button" data-variant="${v}" data-size="md" data-probe="Button ${v}">Save</button>`).join('')}
<button class="os-icon-button" type="button" aria-label="Play" data-size="md" data-probe="IconButton default">P</button>
<button class="os-icon-button" type="button" aria-label="Play" data-size="md" data-variant="accent" data-probe="IconButton accent">P</button>
${['underline', 'segmented']
  .map(
    (
      v,
    ) => `<div class="os-tabs" data-variant="${v}"><div class="os-tabs-list" role="tablist" aria-label="Views">
<button type="button" class="os-tabs-tab" role="tab" aria-selected="true">One</button>
<button type="button" class="os-tabs-tab" role="tab" aria-selected="false" tabindex="-1" data-probe="Tabs ${v}">Two</button></div></div>`,
  )
  .join('')}</div>`;

const react = await bundle(`import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, IconButton, Tabs, TabsList, TabsTab } from ${JSON.stringify(entry)};
const tabs = (variant) => h(Tabs, { key: variant, variant, defaultValue: 'one' },
  h(TabsList, { label: 'Views' },
    h(TabsTab, { value: 'one' }, 'One'),
    h(TabsTab, { value: 'two', 'data-probe': 'Tabs ' + variant }, 'Two')));
createRoot(document.getElementById('root')).render(
  h('div', { style: { padding: 40, display: 'flex', flexWrap: 'wrap', gap: 16 } },
    ...${JSON.stringify(VARIANTS)}.map((v) => h(Button, { key: v, variant: v, 'data-probe': 'Button ' + v }, 'Save')),
    h(IconButton, { icon: 'play', label: 'Play', 'data-probe': 'IconButton default' }),
    h(IconButton, { icon: 'play', label: 'Play', variant: 'accent', 'data-probe': 'IconButton accent' }),
    tabs('underline'), tabs('segmented')));`);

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

/** The look of the probed control on every painted frame from now on. */
const record = (page, name) =>
  page.evaluate((probe) => {
    const state = { frames: [], stop: false };
    globalThis.__hover = state;
    const el = globalThis.document.querySelector(`[data-probe="${probe}"]`);
    const loop = () => {
      if (state.stop) return;
      const cs = globalThis.getComputedStyle(el);
      state.frames.push([cs.backgroundColor, cs.boxShadow, cs.color].join(' | '));
      globalThis.requestAnimationFrame(loop);
    };
    globalThis.requestAnimationFrame(loop);
  }, name);

for (const [kind, load] of Object.entries(pages)) {
  describe(kind, () => {
    for (const name of CONTROLS) {
      test(`${name}: hover appears at once`, async () => {
        const page = await browser.newPage({ viewport: { width: 1000, height: 400 } });
        page.setDefaultTimeout(5000);
        try {
          await load(page);
          const control = page.locator(`[data-probe="${name}"]`);
          const box = await control.boundingBox();
          await page.mouse.move(0, 0);
          await page.waitForTimeout(300);
          await record(page, name);
          await page.waitForTimeout(50);
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
          await page.waitForTimeout(400);
          const frames = await page.evaluate(() => {
            globalThis.__hover.stop = true;
            return globalThis.__hover.frames;
          });
          const rest = frames[0];
          const hover = frames.at(-1);
          assert.notEqual(hover, rest, 'hover changed nothing');
          const between = frames.filter((f) => f !== rest && f !== hover);
          assert.equal(
            between.length,
            0,
            `${between.length} frames between rest and hover, first: ${between[0]}`,
          );
        } finally {
          await page.close();
        }
      });
    }
  });
}
