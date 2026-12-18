import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { withStyles } from './support/styled-html.mjs';

// A Section takes a status Banner between its head and its card. The banner has the card's width and
// corner, and a section with no rows draws no card. A Section without status keeps the box it had.

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const SOURCE = `import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { Banner, Section, SettingRow, Switch } from ${JSON.stringify(entry)};
const banner = h(Banner, { tone: 'bad' }, 'Webhooks did not load.');
const rows = [
  h(SettingRow, { key: 'a', label: 'Weekly' }, h(Switch, {})),
  h(SettingRow, { key: 'b', label: 'Daily' }, h(Switch, {})),
];
const box = (id, children) => h('div', { id, className: 'box' }, children);
createRoot(document.getElementById('root')).render(
  h('div', null,
    box('plain', h(Section, { title: 'Plain' }, rows)),
    box('status-only', h(Section, { title: 'Only status', status: banner })),
    box('status-false', h(Section, { title: 'False rows', status: banner }, false)),
    box('both', h(Section, { title: 'Both', status: banner }, rows)),
    box('danger', h(Section, { title: 'Danger', tone: 'danger', status: banner }, rows)),
    box('standalone', h(Banner, { tone: 'bad' }, 'Standalone')),
  ),
);`;

const bundle = async () => {
  const virtual = '\0status-entry';
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'status-entry',
        resolveId: (source) => (source.endsWith('status-entry') ? virtual : null),
        load: (source) => (source === virtual ? SOURCE : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'status-entry', formats: ['iife'], name: 'Status', fileName: 'status' },
    },
  });
  return [out].flat()[0].output[0].code;
};

let browser;
let page;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.setContent(
    withStyles(
      '<html><head><style>.box{width:520px}</style></head><body><div id="root"></div></body></html>',
      css,
    ),
  );
  await page.addScriptTag({ content: await bundle() });
  await page.locator('#both section').waitFor();
});
after(() => browser?.close());

// The geometry of a box's section, its head, its banner and its card, read in the page.
const read = (id) =>
  page.locator('#' + id).evaluate((box) => {
    const win = box.ownerDocument.defaultView;
    const rect = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        left: r.left,
        right: r.right,
        top: r.top,
        bottom: r.bottom,
        height: r.height,
        width: r.width,
      };
    };
    const section = box.querySelector('section');
    const banner = box.querySelector('[role="alert"]');
    const last = section?.lastElementChild;
    const card =
      last && !last.querySelector('[role="alert"]') && last.tagName === 'DIV' ? last : null;
    return {
      section: rect(section),
      head: rect(section?.querySelector('header')),
      banner: rect(banner),
      card: rect(card),
      bannerRadius: banner ? win.getComputedStyle(banner).borderTopLeftRadius : null,
      cardRadius: card ? win.getComputedStyle(card).borderTopLeftRadius : null,
      frameRadius: section ? win.getComputedStyle(section).borderTopLeftRadius : null,
      framePadding: section ? win.getComputedStyle(section).paddingTop : null,
    };
  });

test('a section with only a status has no card and no gap below the banner', async () => {
  for (const id of ['status-only', 'status-false']) {
    const g = await read(id);
    assert.equal(g.card, null, id + ' draws a card');
    const pad = parseFloat(g.framePadding);
    assert.equal(g.section.height, pad + g.head.height + g.banner.height + pad, id);
    assert.equal(g.banner.top, g.head.bottom, id + ' has a gap above the banner');
  }
});

test('the banner has the left and right edges of the card, and a frame step above it', async () => {
  for (const id of ['both', 'danger']) {
    const g = await read(id);
    assert.equal(g.banner.left, g.card.left, id);
    assert.equal(g.banner.right, g.card.right, id);
    assert.ok(g.banner.bottom <= g.card.top, id + ' banner overlaps the card');
    assert.equal(g.card.top - g.banner.bottom, parseFloat(g.framePadding), id);
  }
});

test('the banner has the corner of the card, which is the frame corner less its padding', async () => {
  for (const id of ['both', 'danger', 'status-only']) {
    const g = await read(id);
    const inner = parseFloat(g.frameRadius) - parseFloat(g.framePadding);
    assert.equal(parseFloat(g.bannerRadius), inner, id);
  }
  const both = await read('both');
  assert.equal(both.bannerRadius, both.cardRadius);
});

test('a section without a status keeps its box', async () => {
  const g = await read('plain');
  assert.equal(g.section.width, 520);
  assert.equal(g.section.height, 140);
  assert.equal(g.card.height, 104);
});

test('a banner outside a section keeps its radius', async () => {
  const radius = await page
    .locator('#standalone [role="alert"]')
    .evaluate((el) => el.ownerDocument.defaultView.getComputedStyle(el).borderTopLeftRadius);
  assert.equal(radius, '8px');
});
