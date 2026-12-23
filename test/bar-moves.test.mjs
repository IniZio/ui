import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  atOnceProblems,
  COUNTS_FRAMES,
  layoutFrames,
  launchEngine,
  slowLayout,
  stillProblems,
  timingProblems,
  untilRest,
} from './support/layout-frames.mjs';
import { bundle } from './support/react-page.mjs';
import { open } from './support/styled-page.mjs';

// Law 11 for bars: a SelectionBar, SaveBar or Banner shown after a pointer press elsewhere fades in and
// rises 8px over 180ms. Hidden after a pointer press it fades out and drops 8px over 120ms, then is gone.
// A Banner sits in the flow: once it has faded its height closes over 120ms and the next block slides up
// with it, touching its bottom on every frame. A SaveBar or SelectionBar moves nothing else: what follows
// takes its place at once. hidden is final on the first frame. Shown again mid-leave it ends shown. From
// the keyboard it lands at once. Under reduced motion only the fade runs. At rest no style attribute
// stays and the bar clips nothing. Held in React and in plain HTML. ENGINE=firefox or webkit runs it in
// that engine. Times and curves are read from the bar's running animation, places from painted frames.

const ENTER = 180;
const EXIT = 120;
/** The rate the pages run at: a fifth of full speed in Chromium, full speed where it cannot be slowed. */
let rate = 1;
const entry = JSON.stringify(fileURLToPath(import.meta.resolve('@iniz/ui')));
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');

const source = `import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Banner, SaveBar, SelectionBar } from ${entry};
const { kind, start } = globalThis.scenario;
function Page() {
  const [shown, setShown] = useState(start === 'shown');
  const bars = {
    savebar: () => h(SaveBar, { id: 'bar', hidden: !shown, message: 'Unsaved changes', actions: h('button', { type: 'button' }, 'Save') }),
    selectionbar: () => h(SelectionBar, { id: 'bar', hidden: !shown, count: 3, onClear: () => setShown(false) }),
    banner: () => h(Banner, { id: 'bar', hidden: !shown, tone: 'warn' }, '2 runs are waiting for approval.'),
  };
  return h('div', { id: 'bar-root' },
    h('div', null, h('label', null, h('input', { type: 'checkbox', id: 'cause', checked: shown, onChange: (e) => setShown(e.target.checked) }), ' Select')),
    h('div', { id: 'before' }, 'Head'),
    bars[kind](),
    h('div', { id: 'next' }, 'After'));
}
createRoot(globalThis.document.getElementById('root')).render(h(Page));`;

const BAR = {
  savebar: (hidden) =>
    `<div id="bar" class="os-save-bar" role="region" aria-label="Unsaved changes"${hidden}><span class="os-save-bar-message">Unsaved changes</span><div class="os-save-bar-actions"><button class="os-button" type="button" data-variant="primary" data-size="md">Save</button></div></div>`,
  selectionbar: (hidden) =>
    `<div id="bar" role="toolbar" aria-label="Selection" aria-orientation="horizontal" class="os-selection-bar" data-variant="row"${hidden}><button class="os-icon-button" type="button" aria-label="Clear selection" data-size="sm"></button><span class="os-text os-selection-bar-count" data-weight="strong" role="status">3 selected</span></div>`,
  banner: (hidden) =>
    `<div id="bar" class="os-banner" role="status" data-tone="warn"${hidden}><span class="os-banner-text">2 runs are waiting for approval.</span></div>`,
};
const markup = (kind, shown) =>
  `<div id="bar-root"><div><label><input type="checkbox" id="cause"${shown ? ' checked' : ''}> Select</label></div><div id="before">Head</div>${BAR[kind](shown ? '' : ' hidden')}<div id="next">After</div></div>`;
const wiring = `document.getElementById('cause').addEventListener('change', (event) => {
  document.getElementById('bar').hidden = !event.target.checked;
});`;

const KINDS = { savebar: 'SaveBar', selectionbar: 'SelectionBar', banner: 'Banner' };
const FORMS = Object.entries(KINDS).flatMap(([kind, part]) => [
  { kind, react: true, name: `React ${part}` },
  { kind, react: false, name: `plain HTML ${part}` },
]);

/**
 * Whether the bar is painted, its opacity, how far it sits below its place in the flow, its height, the
 * next block's top, and the gap between the next block and the bar's place in the flow.
 */
const READ = (root) => {
  const bar = root.querySelector('#bar');
  const shown = bar.getClientRects().length > 0;
  const place = root.querySelector('#before').getBoundingClientRect().bottom;
  const next = root.querySelector('#next').getBoundingClientRect().top;
  const box = bar.getBoundingClientRect();
  const height = shown ? box.height : 0;
  return [
    shown ? 1 : 0,
    shown ? Number(globalThis.getComputedStyle(bar).opacity) : 0,
    shown ? box.top - place : 0,
    height,
    next,
    next - place - height,
  ];
};
const [SHOWN, OPACITY, DROP, HEIGHT, NEXT, GAP] = [0, 1, 2, 3, 4, 5];
const STATE = (root) => String(root.querySelector('#bar').hidden);

let browser;
let code;
before(async () => {
  browser = await launchEngine();
  code = await bundle(source);
});
after(() => browser?.close());

async function pageFor(form, start, options = {}) {
  const page = await open(
    browser,
    form.react ? '<div id="root"></div>' : markup(form.kind, start === 'shown'),
    options,
  );
  rate = await slowLayout(page);
  if (form.react) {
    await page.addScriptTag({
      content: `globalThis.scenario = ${JSON.stringify({ kind: form.kind, start })};`,
    });
    await page.addScriptTag({ content: code });
  } else {
    await page.addScriptTag({ content: script });
    await page.addScriptTag({ content: wiring });
  }
  await page.locator('#bar-root').waitFor();
  await untilRest(page, '#bar-root');
  return page;
}

/** Frames read by time, not by paint, so the same in every engine at any load. */
const frames = (page, act, step = true) =>
  layoutFrames(page, {
    selector: '#bar-root',
    read: READ,
    state: STATE,
    act,
    plan: { bar: '#bar' },
    step,
  });

const press = async (page) => {
  const box = await page.locator('#cause').boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
};
const key = async (page) => {
  await page.locator('#cause').focus();
  await page.keyboard.press('Space');
};

const later = (run) => run.frames.filter((f) => f.t > run.inputAt);
const values = (run, i) => later(run).map((f) => f.value[i]);

/** How many values the i-th measure took after the input, other than where it started and rests. */
function stepsOf(run, i, tolerance = 0.001) {
  const rest = run.frames.at(-1).value[i];
  const start = run.frames.filter((f) => f.t <= run.inputAt).at(-1).value[i];
  const away = values(run, i).filter(
    (v) => Math.abs(v - rest) > tolerance && Math.abs(v - start) > tolerance,
  );
  return new Set(away.map((v) => v.toFixed(3))).size;
}

/** The bar's one running animation in the plan, and how far below its place its keyframes start and end. */
function barMotion(run) {
  const runs = run.plan.at.bar ?? [];
  assert.equal(runs.length, 1, `${runs.length} animations ran on the bar, not 1`);
  const [m] = runs;
  const y = (v) => Number.parseFloat(String(v ?? '0').split(' ')[1] ?? '0');
  const end = Math.max(...Object.values(m.spans).map(([, to]) => to));
  return { ...m, from: y(m.first.translate), to: y(m.last.translate), end };
}

/** The fold tokens compute to the picked times, so a time read against them is the picked one. */
const tokenProblems = (run) =>
  [
    ['--os-dur-fold', ENTER],
    ['--os-dur-fold-exit', EXIT],
  ].flatMap(([token, ms]) =>
    run.plan.tokens[token] === ms
      ? []
      : [`${token} computes to ${run.plan.tokens[token]}, not ${ms}ms`],
  );

/** The first frame that turns the wrong way: a measure that should only rise falls, or the reverse. */
function turn(run, i, rising) {
  const list = values(run, i);
  return list.findIndex(
    (v, n) => n > 0 && (rising ? v < list[n - 1] - 0.001 : v > list[n - 1] + 0.001),
  );
}

const gapProblems = (run) =>
  run.frames
    .flatMap((f) =>
      Math.abs(f.value[GAP]) > 0.5
        ? [`at ${Math.round(f.t)}ms the next block is ${f.value[GAP].toFixed(2)}px from the banner`]
        : [],
    )
    .slice(0, 3);

/** At rest: no style attribute under the root, no animation left on the bar, and the bar clips nothing. */
const restProblems = (page) =>
  page.locator('#bar-root').evaluate((root) => {
    const bar = root.querySelector('#bar');
    const problems = [root, ...root.querySelectorAll('*')].flatMap((el) =>
      el.hasAttribute('style') ? [`${el.tagName} keeps style="${el.getAttribute('style')}"`] : [],
    );
    if (bar.getAnimations().length) problems.push('the bar still runs an animation');
    const overflow = globalThis.getComputedStyle(bar).overflow;
    if (overflow !== 'visible') problems.push(`the bar has overflow ${overflow}`);
    return problems;
  });

for (const form of FORMS) {
  const banner = form.kind === 'banner';

  test(`${form.name}: shown after a pointer press elsewhere, it fades in and rises 8px over ${ENTER}ms`, async () => {
    const page = await pageFor(form, 'hidden');
    const run = await frames(page, () => press(page));
    const rest = run.frames.at(-1);
    assert.equal(run.frames[0].value[SHOWN], 0, 'the bar showed before the press');
    assert.equal(rest.state, 'false', 'the press did not show the bar');
    const [first] = later(run);
    assert.equal(first.state, 'false', 'hidden was not removed on the first frame');
    assert.equal(first.value[SHOWN], 1, 'the bar was not painted on the first frame');
    assert.equal(
      first.value[NEXT],
      rest.value[NEXT],
      'the next block was not in place on the first frame',
    );
    if (COUNTS_FRAMES)
      assert.ok(
        stepsOf(run, OPACITY) >= 3,
        `the opacity took ${stepsOf(run, OPACITY)} values between, not 3`,
      );
    assert.equal(turn(run, OPACITY, true), -1, 'the opacity fell');
    const drops = values(run, DROP);
    assert.ok(
      Math.max(...drops) <= 8.01,
      `it sat ${Math.max(...drops).toFixed(2)}px low, past 8px`,
    );
    assert.equal(turn(run, DROP, false), -1, 'it sank again as it rose');
    assert.ok(Math.abs(rest.value[DROP]) <= 0.01, `it rests ${rest.value[DROP]}px from its place`);
    assert.equal(rest.value[OPACITY], 1);
    assert.deepEqual(tokenProblems(run), []);
    const { tokens } = run.plan;
    const motion = barMotion(run);
    assert.deepEqual(
      [motion.first.opacity, motion.last.opacity, motion.from, motion.to],
      ['0', '1', 8, 0],
      'it does not fade from 0 to 1 and rise from 8px low',
    );
    const timing = { end: tokens['--os-dur-fold'], easing: tokens['--os-ease-out'] };
    assert.deepEqual(
      [
        ...timingProblems(run.plan, 'bar', 'opacity', timing),
        ...timingProblems(run.plan, 'bar', 'translate', timing),
      ],
      [],
    );
    assert.deepEqual(await restProblems(page), []);
    await page.context().close();
  });

  const gone = banner ? 2 * EXIT : EXIT;
  test(`${form.name}: hidden after a pointer press, it fades out and drops 8px over ${EXIT}ms${banner ? ', then its height closes and the next block slides up' : ' and what follows takes its place at once'}`, async () => {
    const page = await pageFor(form, 'shown');
    const run = await frames(page, () => press(page));
    const rest = run.frames.at(-1);
    assert.equal(run.frames[0].value[SHOWN], 1, 'the bar was not shown before the press');
    assert.equal(rest.state, 'true', 'the press did not hide the bar');
    assert.equal(later(run)[0].state, 'true', 'hidden was not set on the first frame');
    assert.equal(rest.value[SHOWN], 0, 'the bar is still painted at rest');
    if (COUNTS_FRAMES)
      assert.ok(
        stepsOf(run, OPACITY) >= 3,
        `the opacity took ${stepsOf(run, OPACITY)} values between, not 3`,
      );
    assert.equal(turn(run, OPACITY, false), -1, 'the opacity rose');
    const painted = later(run).filter((f) => f.value[SHOWN]);
    const drops = painted.map((f) => f.value[DROP]);
    assert.ok(
      Math.max(...drops) <= 8.01,
      `it dropped ${Math.max(...drops).toFixed(2)}px, past 8px`,
    );
    assert.deepEqual(tokenProblems(run), []);
    const { tokens } = run.plan;
    const motion = barMotion(run);
    assert.deepEqual(
      [motion.first.opacity, motion.last.opacity, motion.from, motion.to],
      ['1', '0', 0, 8],
      'it does not fade from 1 to 0 and drop 8px',
    );
    const exit = tokens['--os-dur-fold-exit'];
    const timing = { end: exit, easing: tokens['--os-ease-out'] };
    assert.deepEqual(
      [
        ...timingProblems(run.plan, 'bar', 'opacity', timing),
        ...timingProblems(run.plan, 'bar', 'translate', timing),
        ...(banner
          ? timingProblems(run.plan, 'bar', 'height', { ...timing, start: exit, end: 2 * exit })
          : []),
      ],
      [],
    );
    assert.equal(motion.end, gone, `it is gone after ${motion.end}ms, not ${gone}ms`);
    if (banner) {
      if (COUNTS_FRAMES)
        assert.ok(
          stepsOf(run, NEXT) >= 3,
          `the next top took ${stepsOf(run, NEXT)} values between, not 3`,
        );
      assert.equal(turn(run, NEXT, false), -1, 'the next block moved down');
      assert.deepEqual(gapProblems(run), []);
    } else {
      const off = values(run, NEXT).findIndex((v) => Math.abs(v - rest.value[NEXT]) > 0.01);
      assert.equal(off, -1, `the next block was not in place at frame ${off + 1}`);
    }
    assert.deepEqual(await restProblems(page), []);
    await page.context().close();
  });

  test(`${form.name}: shown again while it leaves, it ends shown`, async () => {
    const page = await pageFor(form, 'shown');
    const run = await frames(
      page,
      async () => {
        await press(page);
        await page.waitForTimeout(EXIT / 2 / rate);
        await press(page);
      },
      false,
    );
    const [first, rest] = [run.frames[0], run.frames.at(-1)];
    assert.equal(rest.state, 'false', 'two presses did not end shown');
    assert.deepEqual(rest.value, first.value);
    if (banner) assert.deepEqual(gapProblems(run), []);
    assert.deepEqual(await restProblems(page), []);
    await page.context().close();
  });

  for (const start of ['hidden', 'shown']) {
    test(`${form.name}: ${start === 'hidden' ? 'shown' : 'hidden'} from the keyboard, it lands at once`, async () => {
      const page = await pageFor(form, start);
      await press(page);
      await press(page);
      await untilRest(page, '#bar-root');
      const run = await frames(page, () => key(page));
      assert.notEqual(run.frames.at(-1).state, run.frames[0].state, 'the key did not change it');
      assert.deepEqual(atOnceProblems(run), []);
      assert.deepEqual(stillProblems(run.plan), []);
      assert.deepEqual(await restProblems(page), []);
      await page.context().close();
    });
  }

  test(`${form.name}: under reduced motion it only fades: no rise, no drop, no height change`, async () => {
    for (const start of ['hidden', 'shown']) {
      const page = await pageFor(form, start, { reducedMotion: 'reduce' });
      const run = await frames(page, () => press(page));
      assert.notEqual(run.frames.at(-1).state, run.frames[0].state, 'the press did not change it');
      const painted = run.frames.filter((f) => f.value[SHOWN]);
      const height = Math.max(...painted.map((f) => f.value[HEIGHT]));
      const moved = painted.find(
        (f) => Math.abs(f.value[DROP]) > 0.01 || Math.abs(f.value[HEIGHT] - height) > 0.01,
      );
      assert.equal(
        moved,
        undefined,
        `${start}: a frame sat ${moved?.value[DROP]}px low at height ${moved?.value[HEIGHT]}, not ${height}`,
      );
      if (COUNTS_FRAMES)
        assert.ok(
          stepsOf(run, OPACITY) >= 3,
          `${start}: the opacity took ${stepsOf(run, OPACITY)} values between, not 3`,
        );
      assert.deepEqual(stillProblems(run.plan, { fades: true }), [], start);
      const { tokens } = run.plan;
      assert.deepEqual(
        timingProblems(run.plan, 'bar', 'opacity', {
          end: tokens[start === 'hidden' ? '--os-dur-fold' : '--os-dur-fold-exit'],
          easing: tokens['--os-ease-out'],
        }),
        [],
        start,
      );
      assert.deepEqual(await restProblems(page), []);
      await page.context().close();
    }
  });
}
