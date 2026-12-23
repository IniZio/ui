import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';
import {
  atOnceProblems,
  COUNTS_FRAMES,
  firstFrameProblems,
  layoutFrames,
  launchEngine,
  movesProblems,
  slowLayout,
  stillProblems,
  timingProblems,
} from './support/layout-frames.mjs';
import { bundle } from './support/react-page.mjs';
import { open } from './support/styled-page.mjs';

// The rail switch at 1024px and wider, after a pointer press on the AppShell toggle: the sidebar's width
// tweens (180ms to the rail, 200ms back), the labels fade out in the first 90ms and in over the last 120ms,
// a row's glyph keeps its place on its fill, the rows climb the 36px the search field leaves, and the pane
// follows the sidebar's edge on every frame. From the keyboard, under reduced motion, on first paint, on a
// programmatic change and across 1024px it lands at once. React and plain HTML, on the AppShell story's frame
// with a head of a workspace switcher and a search field. ENGINE=firefox or webkit runs it in that engine.
// Times and curves are read from the running transitions, places from painted frames.

const entry = JSON.stringify(fileURLToPath(import.meta.resolve('@iniz/ui')));
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const shellMarkup = await readFile(
  new URL('../src/components/AppShell/AppShell.html', import.meta.url),
  'utf8',
);
const sidebarMarkup = await readFile(
  new URL('../src/components/Sidebar/Sidebar.html', import.meta.url),
  'utf8',
);

const NAV = '<nav class="os-sidebar" aria-label="Sections">';
const headStart = sidebarMarkup.indexOf('<div class="os-sidebar-head">');
const head = sidebarMarkup.slice(headStart, sidebarMarkup.indexOf('</div>\n<div', headStart) + 6);
assert.match(head, /os-workspace-switcher[\s\S]*os-input-group/);
const markup = shellMarkup.replace(NAV, NAV + head);
assert.notEqual(markup, shellMarkup);

/** The product's own fold for plain HTML: the toggle and a "\" shortcut flip data-rail at 1024px and wider. */
const product = `
const shell = document.querySelector('.os-app-shell');
const nav = shell.querySelector('.os-sidebar');
const toggle = shell.querySelector('[aria-controls="os-app-shell-side"]');
const flip = () => {
  if (!matchMedia('(width >= 1024px)').matches) return;
  nav.toggleAttribute('data-rail');
  toggle.setAttribute('aria-pressed', String(!nav.hasAttribute('data-rail')));
};
toggle.addEventListener('click', flip);
document.addEventListener('keydown', (event) => { if (event.key === '\\\\') flip(); });
globalThis.setNav = (open) => { if (open === nav.hasAttribute('data-rail')) flip(); };
if (globalThis.startFolded) flip();
`;

const source = `import { createElement as h, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell, AppShellToggle, Icon, InputGroup, Sidebar, TopBar, WorkspaceSwitcher, useAppShell } from ${entry};
function Product() {
  const { navOpen, setNavOpen } = useAppShell();
  useEffect(() => {
    const key = (event) => { if (event.key === '\\\\') setNavOpen(!navOpen); };
    document.addEventListener('keydown', key);
    globalThis.setNav = setNavOpen;
    return () => document.removeEventListener('keydown', key);
  }, [navOpen, setNavOpen]);
  return null;
}
const sidebar = h(Sidebar, {
  head: [
    h(WorkspaceSwitcher, { key: 'w', name: 'Northwind' }),
    h(InputGroup, { key: 's', type: 'search', 'aria-label': 'Search', placeholder: 'Search', start: h(Icon, { name: 'search' }) }),
  ],
  groups: [
    { links: [
      { label: 'Runs', href: '#runs', icon: 'play', current: true },
      { label: 'Dashboard', href: '#dashboard', icon: 'layout-dashboard' },
    ] },
    { label: 'Workspace', links: [
      { label: 'Members', href: '#members', icon: 'users' },
      { label: 'Settings', href: '#settings', icon: 'settings' },
    ] },
  ],
});
createRoot(document.getElementById('root')).render(
  h(AppShell, { topBar: h(TopBar, { brand: 'example-org' }), sidebar, defaultNavOpen: globalThis.startFolded ? false : undefined },
    h(TopBar, { variant: 'pane', start: h(AppShellToggle) }),
    h(Product),
    h('p', null, 'The page.'),
  ),
);`;

let browser;
let code;
before(async () => {
  browser = await launchEngine();
  code = await bundle(source);
});
after(() => browser?.close());

/** The rate the page runs at: a fifth of full speed in Chromium, full speed where it cannot be slowed. */
let rate = 1;

const FORMS = [
  { name: 'React', react: true, toggle: '[data-nav-toggle]' },
  { name: 'plain HTML', react: false, toggle: '[aria-controls="os-app-shell-side"]' },
];

const load = async (page, form, folded) => {
  if (folded) await page.evaluate(() => (globalThis.startFolded = true));
  if (form.react) return page.addScriptTag({ content: code });
  await page.addScriptTag({ content: script });
  await page.addScriptTag({ content: product });
};

async function pageFor(form, { folded = false, ...options } = {}) {
  const page = await open(browser, form.react ? '<div id="root"></div>' : markup, {
    width: 1440,
    ...options,
  });
  rate = await slowLayout(page);
  await load(page, form, folded);
  await page.locator('.os-sidebar-link[aria-current="page"]').waitFor();
  await page.waitForTimeout(300);
  return page;
}

// What each frame reads, by index into the value.
const W = 0;
const EDGE = 1;
const PANE = 2;
const TOP = 3;
const DX = 4;
const DY = 5;
const LABEL = 6;

/** The sidebar's width and end edge, the pane's start edge, and the current row: its top, its glyph's offset on its fill, and its label's opacity. */
const read = (shell) => {
  const nav = shell.querySelector('.os-sidebar');
  const row = nav.querySelector('.os-sidebar-link[aria-current="page"]');
  const glyph = row.querySelector('svg').getBoundingClientRect();
  const fill = row.getBoundingClientRect();
  const side = nav.getBoundingClientRect();
  const pane = shell.querySelector('.os-app-shell-main').getBoundingClientRect();
  const label = row.querySelector('.os-sidebar-text');
  return [
    side.width,
    side.right,
    pane.left,
    fill.top,
    glyph.left - fill.left,
    glyph.top - fill.top,
    Number(globalThis.getComputedStyle(label).opacity),
  ];
};
const state = (shell) =>
  `${shell.querySelector('.os-sidebar').hasAttribute('data-rail')} ${shell
    .querySelector('[aria-controls="' + shell.querySelector('.os-app-shell-side').id + '"]')
    .getAttribute('aria-pressed')}`;

/** What the plan reads: the sidebar, the current row and its label. */
const PLAN = {
  nav: '.os-sidebar',
  row: '.os-sidebar-link[aria-current="page"]',
  label: '.os-sidebar-link[aria-current="page"] .os-sidebar-text',
};

const frames = (page, act) =>
  layoutFrames(page, { selector: '.os-app-shell', read, state, act, plan: PLAN });

/** The run with each frame's value cut to the measures at the given indexes. */
const pick = (run, ...at) => ({
  ...run,
  frames: run.frames.map((f) => ({ ...f, value: at.map((i) => f.value[i]) })),
});

const press = async (page, selector) => {
  const box = await page.locator(selector).boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
};

/** Each frame after the input with its time since the input, in ms at full speed. */
const timed = (run) =>
  run.frames
    .filter((f) => f.t > run.inputAt)
    .map((f) => ({ ...f, ms: (f.t - run.inputAt) * rate }));

/** The rest frame before the input. */
const start = (run) => run.frames.filter((f) => f.t <= run.inputAt).at(-1);

/** How far along the width is on a frame, from 0 at the start to 1 at rest. */
const progress = (run, f) => {
  const from = start(run).value[W];
  const to = run.frames.at(-1).value[W];
  return (f.value[W] - from) / (to - from);
};

/** Problems with a measure that must sit where the width's progress puts it, on every frame. */
function inStep(run, at, what) {
  const from = start(run).value[at];
  const to = run.frames.at(-1).value[at];
  return timed(run)
    .filter((f) => Math.abs(f.value[at] - (from + progress(run, f) * (to - from))) > 0.5)
    .slice(0, 3)
    .map(
      (f) =>
        `${what} is ${f.value[at].toFixed(2)} at ${Math.round(f.ms)}ms, with the width ${f.value[W].toFixed(2)}`,
    );
}

/** A row moves as one, the pane follows the sidebar's edge and the rows climb or drop 36px. */
function rowProblems(run, climb) {
  const first = start(run).value;
  const rest = run.frames.at(-1).value;
  const problems = [
    ...inStep(run, DX, "the glyph's offset on its fill"),
    ...inStep(run, TOP, "the row's top"),
  ];
  for (const f of timed(run)) {
    if (Math.abs(f.value[DY] - rest[DY]) > 0.5)
      problems.push(`the glyph sits ${f.value[DY]}px down its fill at ${Math.round(f.ms)}ms`);
    const gap = f.value[PANE] - f.value[EDGE];
    if (Math.abs(gap - (first[PANE] - first[EDGE])) > 0.5)
      problems.push(`the pane is ${gap.toFixed(2)}px from the sidebar at ${Math.round(f.ms)}ms`);
  }
  if (Math.abs(rest[TOP] - first[TOP] - climb) > 0.5)
    problems.push(`the row moved ${(rest[TOP] - first[TOP]).toFixed(2)}px, not ${climb}`);
  return problems.slice(0, 6);
}

/** The rail tokens compute to the picked times, so a time read against them is the picked one. */
const tokenProblems = (run) =>
  [
    ['--os-dur-rail', 200],
    ['--os-dur-rail-exit', 180],
    ['--os-dur-rail-label', 120],
    ['--os-dur-rail-label-exit', 90],
  ].flatMap(([token, ms]) =>
    run.plan.tokens[token] === ms
      ? []
      : [`${token} computes to ${run.plan.tokens[token]}, not ${ms}ms`],
  );

/** The width tween: steps, the state final at once, and the width and the row's padding on the token's time. */
function widthProblems(run, token) {
  const { tokens } = run.plan;
  const timing = { end: tokens[token], easing: tokens['--os-ease'] };
  return [
    ...movesProblems(pick(run, W)),
    ...movesProblems(pick(run, TOP)),
    ...tokenProblems(run),
    ...timingProblems(run.plan, 'nav', 'width', timing),
    ...timingProblems(run.plan, 'row', 'paddingLeft', timing),
  ];
}

/** Frames whose width or row top sits between the first frame's and the rest frame's: a jump has none. */
const tweened = (run) => {
  const [from, to] = [run.frames[0].value, run.frames.at(-1).value];
  const off = (f, at) =>
    Math.abs(f.value[at] - from[at]) > 0.01 && Math.abs(f.value[at] - to[at]) > 0.01;
  return run.frames
    .filter((f) => off(f, W) || off(f, TOP))
    .map((f) => `${f.value[W]} wide, row at ${f.value[TOP]}`);
};

const faded = (f) => f.value[LABEL] <= 0.01;
const between = (f) => f.value[LABEL] > 0.05 && f.value[LABEL] < 0.95;

for (const form of FORMS) {
  describe(form.name, () => {
    test('a pointer press folds to the rail over 180ms, the labels gone by 90ms, a row moving as one', async () => {
      const page = await pageFor(form);
      const run = await frames(page, () => press(page, form.toggle));
      assert.equal(
        run.frames.at(-1).state.split(' ')[0],
        'true',
        'the press did not fold the sidebar',
      );
      assert.deepEqual(widthProblems(run, '--os-dur-rail-exit'), []);
      const { tokens } = run.plan;
      assert.deepEqual(
        timingProblems(run.plan, 'label', 'opacity', {
          end: tokens['--os-dur-rail-label-exit'],
          easing: tokens['--os-ease'],
        }),
        [],
      );
      assert.ok(faded(run.frames.at(-1)), 'the label shows at rest');
      if (COUNTS_FRAMES)
        assert.ok(timed(run).some(between), 'the label never showed between shown and gone');
      assert.deepEqual(rowProblems(run, -36), []);
      await page.context().close();
    });

    test('a pointer press unfolds over 200ms, the labels in over the last 120ms, a row moving as one', async () => {
      const page = await pageFor(form, { folded: true });
      const run = await frames(page, () => press(page, form.toggle));
      assert.equal(
        run.frames.at(-1).state.split(' ')[0],
        'false',
        'the press did not unfold the sidebar',
      );
      assert.deepEqual(widthProblems(run, '--os-dur-rail'), []);
      const { tokens } = run.plan;
      assert.deepEqual(
        timingProblems(run.plan, 'label', 'opacity', {
          start: tokens['--os-dur-rail'] - tokens['--os-dur-rail-label'],
          end: tokens['--os-dur-rail'],
          easing: tokens['--os-ease'],
        }),
        [],
      );
      if (COUNTS_FRAMES)
        assert.ok(timed(run).some(between), 'the label never showed between gone and shown');
      assert.equal(run.frames.at(-1).value[LABEL], 1);
      assert.deepEqual(rowProblems(run, 36), []);
      await page.context().close();
    });

    test('Enter on the toggle and a shortcut fold and unfold at once', async () => {
      const page = await pageFor(form);
      await page.locator(form.toggle).focus();
      const fold = await frames(page, () => page.keyboard.press('Enter'));
      assert.equal(
        fold.frames.at(-1).state.split(' ')[0],
        'true',
        'Enter did not fold the sidebar',
      );
      assert.deepEqual(atOnceProblems(fold), []);
      assert.deepEqual(stillProblems(fold.plan), []);
      const unfold = await frames(page, () => page.keyboard.press('\\'));
      assert.equal(
        unfold.frames.at(-1).state.split(' ')[0],
        'false',
        'the shortcut did not unfold',
      );
      assert.deepEqual(atOnceProblems(unfold), []);
      assert.deepEqual(stillProblems(unfold.plan), []);
      await page.context().close();
    });

    test('a pointer press then a key: the next fold from the keyboard lands at once', async () => {
      const page = await pageFor(form);
      await press(page, form.toggle);
      await page.waitForTimeout(1500);
      const run = await frames(page, () => page.keyboard.press('\\'));
      assert.equal(run.frames.at(-1).state.split(' ')[0], 'false');
      assert.deepEqual(atOnceProblems(run), []);
      assert.deepEqual(stillProblems(run.plan), []);
      await page.context().close();
    });

    test('under reduced motion the width and the rows are final on the first frame', async () => {
      const page = await pageFor(form, { reducedMotion: 'reduce' });
      const run = await frames(page, () => press(page, form.toggle));
      assert.equal(run.frames.at(-1).state.split(' ')[0], 'true');
      assert.deepEqual(firstFrameProblems(pick(run, W, EDGE, PANE, TOP, DX, DY)), []);
      assert.deepEqual(stillProblems(run.plan, { fades: true }), []);
      await page.context().close();
    });

    test('a fold restored on first paint shows the rail at once', async () => {
      const page = await open(browser, form.react ? '<div id="root"></div>' : markup, {
        width: 1440,
      });
      rate = await slowLayout(page);
      const run = await frames(page, () => load(page, form, true));
      assert.equal(run.frames.at(-1).state.split(' ')[0], 'true');
      assert.deepEqual(tweened(run), []);
      assert.deepEqual(stillProblems(run.plan), []);
      await page.context().close();
    });

    test('a programmatic fold after a press on the pane lands at once', async () => {
      const page = await pageFor(form);
      await page.mouse.click(900, 600);
      await page.waitForTimeout(300);
      const run = await frames(page, () => page.evaluate(() => globalThis.setNav(false)));
      assert.equal(run.frames.at(-1).state.split(' ')[0], 'true');
      assert.deepEqual(tweened(run), []);
      assert.deepEqual(stillProblems(run.plan), []);
      await page.context().close();
    });

    test('the window crossing 1024px after a pointer press lands at once', async () => {
      const page = await pageFor(form);
      await page.setViewportSize({ width: 900, height: 900 });
      await page.waitForTimeout(300);
      await press(page, form.toggle);
      await page.locator('.os-app-shell[data-drawer]').waitFor();
      await page.waitForTimeout(600);
      const run = await frames(page, () => page.setViewportSize({ width: 1440, height: 900 }));
      const [from, to] = [run.frames[0].value, run.frames.at(-1).value];
      assert.notEqual(to[W], from[W], 'the sidebar kept its width');
      assert.deepEqual(tweened(run), []);
      assert.deepEqual(stillProblems(run.plan), []);
      await page.context().close();
    });
  });
}
