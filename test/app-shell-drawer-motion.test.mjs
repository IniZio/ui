import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import {
  COUNTS_FRAMES,
  launchEngine,
  layoutFrames,
  stillProblems,
  timingProblems,
} from './support/layout-frames.mjs';
import { bundle } from './support/react-page.mjs';
import { withStyles } from './support/styled-html.mjs';

// The Modal row of the Motion table in docs/design-language.md, for the drawer below 1024px wide. A pointer
// open slides the drawer in from the start edge on a tablet and on a phone. From the keyboard it shows at
// once. Under reduced motion it does not move and its scrim still fades (law 7). ENGINE=firefox or webkit
// runs it in that engine.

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
  browser = await launchEngine();
});
after(() => browser?.close());

/** On each painted frame: whether the drawer shows, its offset, and the scrim's opacity. */
const read = (shell) => {
  const side = shell.querySelector('[class~="os-app-shell-side"]');
  const cs = globalThis.getComputedStyle(side);
  const m = cs.transform === 'none' ? [1, 0, 0, 1, 0, 0] : cs.transform.match(/-?[\d.e]+/g);
  return [
    cs.position === 'fixed' && cs.visibility === 'visible' ? 1 : 0,
    Number(m[4]),
    Number(globalThis.getComputedStyle(shell, '::after').opacity),
  ];
};

/** The frames the drawer showed on after the toggle, and the plan on the first frame after it. */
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
    const run = await layoutFrames(page, {
      selector: '.os-app-shell, [class~="os-app-shell"]',
      read,
      settleMs: 800,
      step: true,
      plan: { shell: '[class~="os-app-shell"]', side: '[class~="os-app-shell-side"]' },
      act: async () => {
        if (!keyboard) return toggle.click();
        await toggle.focus();
        await page.keyboard.press('Enter');
      },
    });
    const frames = run.frames
      .filter((f) => f.value[0])
      .map((f) => ({ offset: f.value[1], scrim: f.value[2] }));
    return { frames, plan: run.plan };
  } finally {
    await context.close();
  }
}

/** The drawer's or the scrim's motion over --os-dur-modal on --os-ease-out. */
function modalProblems(plan, target, property, pseudo = null) {
  const { tokens } = plan;
  return [
    ...(tokens['--os-dur-modal'] === 260
      ? []
      : [`--os-dur-modal computes to ${tokens['--os-dur-modal']}, not 260ms`]),
    ...timingProblems(plan, target, property, {
      end: tokens['--os-dur-modal'],
      easing: tokens['--os-ease-out'],
      pseudo,
    }),
  ];
}

const offsets = (frames) => frames.map((f) => Math.round(f.offset));

for (const [kind, load] of Object.entries(pages)) {
  describe(kind, () => {
    for (const width of [800, 400]) {
      test(`at ${width}px a pointer open slides the drawer in from the start edge`, async () => {
        const { frames, plan } = await open(load, { width });
        assert.ok(frames.length > 0, 'the drawer never showed');
        assert.equal(frames.at(-1).offset, 0, 'the drawer did not come to rest');
        if (COUNTS_FRAMES)
          assert.ok(
            frames.some((f) => f.offset < -1),
            `the drawer showed at once: offsets ${offsets(frames)}`,
          );
        assert.deepEqual(modalProblems(plan, 'side', 'transform'), []);
        const [slide] = plan.at.side.filter((m) => m.spans.transform);
        assert.equal(
          slide.first.transform,
          'translateX(-100%)',
          'the drawer does not start off its edge',
        );
      });

      test(`at ${width}px a keyboard open shows the drawer at once`, async () => {
        const { frames, plan } = await open(load, { width, keyboard: true });
        assert.ok(frames.length > 0, 'the drawer never showed');
        assert.deepEqual(offsets(frames).filter(Boolean), [], 'the drawer moved');
        assert.deepEqual(stillProblems(plan), []);
      });

      test(`law 7 reduced: at ${width}px the drawer does not move and the scrim fades`, async () => {
        const { frames, plan } = await open(load, { width, reduced: true });
        assert.ok(frames.length > 0, 'the drawer never showed');
        assert.deepEqual(offsets(frames).filter(Boolean), [], 'the drawer moved');
        assert.deepEqual(stillProblems(plan, { fades: true }), []);
        assert.deepEqual(modalProblems(plan, 'shell', 'opacity', '::after'), []);
        if (COUNTS_FRAMES)
          assert.ok(
            frames.some((f) => f.scrim > 0 && f.scrim < 1),
            `the scrim never showed an opacity between 0 and 1: ${frames.map((f) => f.scrim.toFixed(2))}`,
          );
      });
    }
  });
}
