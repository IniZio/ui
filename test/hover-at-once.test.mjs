import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '@iniz/ui';
import { controls, framed } from './support/hover-controls.mjs';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// The State row of the Motion table in docs/design-language.md: hover appears at once. On every frame
// after the pointer arrives, a control's fill, shadow and ink are either the rest look or the hover look,
// never a step between them. Button, IconButton and Tabs are written out below. The other parts come from
// support/hover-controls.mjs, each alone on a page, as React and as static markup with the stylesheet.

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

const SUPPORT = fileURLToPath(new URL('./support/hover-controls.mjs', import.meta.url));
const reactParts = await bundle(`import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import * as ui from ${JSON.stringify(entry)};
import { controls, framed } from ${JSON.stringify(SUPPORT)};
globalThis.mountPart = (name) =>
  createRoot(document.getElementById('root')).render(
    framed(h, controls(h, ui).find((control) => control.name === name)));`);
const parts = controls(h, ui);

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
const record = (page, selector) =>
  page.evaluate((selector) => {
    const state = { frames: [], stop: false };
    globalThis.__hover = state;
    const el = globalThis.document.querySelector(selector);
    const loop = () => {
      if (state.stop) return;
      const cs = globalThis.getComputedStyle(el);
      state.frames.push(
        [cs.backgroundColor, cs.boxShadow, cs.color, cs.borderTopColor].join(' | '),
      );
      globalThis.requestAnimationFrame(loop);
    };
    globalThis.requestAnimationFrame(loop);
  }, selector);

async function hoverAtOnce(page, selector) {
  const box = await page.locator(selector).boundingBox();
  await page.mouse.move(0, 0);
  await page.waitForTimeout(300);
  await record(page, selector);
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
}

async function onPage(load, run) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 500 } });
  page.setDefaultTimeout(5000);
  try {
    await load(page);
    await run(page);
  } finally {
    await page.close();
  }
}

const partPages = {
  'plain HTML': (control) => (page) =>
    page.setContent(
      withStyles(
        '<html><body style="margin:0">' +
          renderToStaticMarkup(framed(h, control)) +
          '</body></html>',
        css,
      ),
    ),
  React: (control) => async (page) => {
    await page.setContent(
      withStyles('<html><body style="margin:0"><div id="root"></div></body></html>', css),
    );
    await page.addScriptTag({ content: reactParts });
    await page.evaluate((name) => globalThis.mountPart(name), control.name);
  },
};

for (const [kind, load] of Object.entries(pages)) {
  describe(kind, () => {
    for (const name of CONTROLS) {
      test(`${name}: hover appears at once`, () =>
        onPage(load, (page) => hoverAtOnce(page, `[data-probe="${name}"]`)));
    }
  });
}

for (const [kind, loadFor] of Object.entries(partPages)) {
  describe(kind, () => {
    for (const control of parts) {
      test(`${control.name}: hover appears at once`, () =>
        onPage(loadFor(control), (page) =>
          hoverAtOnce(page, `[data-control="${control.name}"] ${control.probe}`),
        ));
    }
  });
}
