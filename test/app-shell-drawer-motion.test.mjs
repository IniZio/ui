import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// The Modal row of the Motion table in docs/design-language.md, for the drawer below 1024px wide. A pointer
// open slides the drawer in from the start edge on a tablet and on a phone. From the keyboard it shows at
// once. Under reduced motion it does not move and its scrim still fades (law 7).

const entry = fileURLToPath(import.meta.resolve('@iniz/ui'));
const css = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.css')), 'utf8');
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const fixture = await readFile(
  new URL('../src/components/AppShell/AppShell.html', import.meta.url),
  'utf8',
);
const react = await bundle(`import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell, AppShellToggle, Sidebar, TopBar } from ${JSON.stringify(entry)};
const sidebar = h(Sidebar, { groups: [
  { links: [
    { label: 'Runs', href: '#runs', icon: 'play', current: true },
    { label: 'Dashboard', href: '#dashboard', icon: 'layout-dashboard' },
  ] },
] });
createRoot(document.getElementById('root')).render(
  h(AppShell, { topBar: h(TopBar, { brand: 'example-org' }), sidebar },
    h(TopBar, { variant: 'pane', start: h(AppShellToggle) }),
    h('p', null, 'The page.'),
  ),
);`);

const pages = {
  'plain HTML': async (page) => {
    await page.setContent(
      withStyles('<html><body style="margin:0">' + fixture + '</body></html>', css),
    );
    await page.addScriptTag({ content: script });
  },
  React: async (page) => {
    await page.setContent(
      withStyles('<html><body style="margin:0"><div id="root"></div></body></html>', css),
    );
    await page.addScriptTag({ content: react });
    await page.getByRole('button', { name: 'Toggle sidebar' }).waitFor();
  },
};

let browser;
before(async () => {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
});
after(() => browser?.close());

/** Every painted frame from now on: the drawer's offset when it shows, and the scrim's opacity. */
const record = (page) =>
  page.evaluate(() => {
    const state = { frames: [], stop: false };
    globalThis.__drawer = state;
    const loop = () => {
      if (state.stop) return;
      const shell = globalThis.document.querySelector('.os-app-shell, [class~="os-app-shell"]');
      const side = shell.querySelector('[class~="os-app-shell-side"]');
      const cs = globalThis.getComputedStyle(side);
      const m = cs.transform === 'none' ? [1, 0, 0, 1, 0, 0] : cs.transform.match(/-?[\d.e]+/g);
      state.frames.push({
        fixed: cs.position === 'fixed' && cs.visibility === 'visible',
        offset: Number(m[4]),
        scrim: Number(globalThis.getComputedStyle(shell, '::after').opacity),
      });
      globalThis.requestAnimationFrame(loop);
    };
    globalThis.requestAnimationFrame(loop);
  });
const stop = (page) =>
  page.evaluate(() => {
    globalThis.__drawer.stop = true;
    return globalThis.__drawer.frames;
  });

async function open(load, { width, reduced = false, keyboard = false }) {
  const context = await browser.newContext({
    viewport: { width, height: 700 },
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  try {
    await load(page);
    const toggle = page.getByRole('button', { name: 'Toggle sidebar' });
    await record(page);
    if (keyboard) {
      await toggle.focus();
      await page.keyboard.press('Enter');
    } else await toggle.click();
    await page.waitForTimeout(800);
    const frames = await stop(page);
    return frames.filter((f) => f.fixed);
  } finally {
    await context.close();
  }
}

const offsets = (frames) => frames.map((f) => Math.round(f.offset));

for (const [kind, load] of Object.entries(pages)) {
  describe(kind, () => {
    for (const width of [800, 400]) {
      test(`at ${width}px a pointer open slides the drawer in from the start edge`, async () => {
        const frames = await open(load, { width });
        assert.ok(frames.length > 0, 'the drawer never showed');
        assert.equal(frames.at(-1).offset, 0, 'the drawer did not come to rest');
        assert.ok(
          frames.some((f) => f.offset < -1),
          `the drawer showed at once: offsets ${offsets(frames)}`,
        );
      });

      test(`at ${width}px a keyboard open shows the drawer at once`, async () => {
        const frames = await open(load, { width, keyboard: true });
        assert.ok(frames.length > 0, 'the drawer never showed');
        assert.deepEqual(offsets(frames).filter(Boolean), [], 'the drawer moved');
      });

      test(`law 7 reduced: at ${width}px the drawer does not move and the scrim fades`, async () => {
        const frames = await open(load, { width, reduced: true });
        assert.ok(frames.length > 0, 'the drawer never showed');
        assert.deepEqual(offsets(frames).filter(Boolean), [], 'the drawer moved');
        assert.ok(
          frames.some((f) => f.scrim > 0 && f.scrim < 1),
          `the scrim never showed an opacity between 0 and 1: ${frames.map((f) => f.scrim.toFixed(2))}`,
        );
      });
    }
  });
}
