import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  counts,
  ENGINE,
  layoutFrames,
  launchEngine,
  playOn,
  slowLayout,
  untilRest,
} from './support/layout-frames.mjs';
import { bundle } from './support/react-page.mjs';
import { open } from './support/styled-page.mjs';

// Law 11 for the toast stack: when a toast leaves a stack of several after a pointer press or its own
// timeout, the toasts that stay glide to their new places over 400ms (--os-dur-toast) instead of jumping.
// The leaving toast plays its own exit where it was: it fades and drops 8px over 200ms, then is gone.
// The state is final on the first frame. From the keyboard and under reduced motion the others land at
// once. A second toast leaving mid-glide still ends with every toast in its place. At rest nothing keeps a
// style of ours. Law 5 for the plain HTML stack: closing it waits on no animation, so a stack whose toast
// holds a turning Status closes at once. Held in React and in plain HTML. ENGINE=firefox or webkit runs it
// in that engine.

const GLIDE = 400;
const EXIT = 200;
const DROP = 8;
/** Firefox lays out in steps of 1/60px, so a toast read while it is paused can sit one step off. */
const LAYOUT_STEP = 0.02;
/** The rate the pages run at: a fifth of full speed in Chromium, full speed where it cannot be slowed. */
let rate = 1;
const entry = JSON.stringify(fileURLToPath(import.meta.resolve('@iniz/ui')));
const script = await readFile(fileURLToPath(import.meta.resolve('@iniz/ui/os.js')), 'utf8');

/** The stack from the top: the oldest toast first, the newest at the bottom, by the corner. */
const NAMES = ['Run queued', 'Settings saved', 'Deploy failed'];
const [TOP, MIDDLE, NEWEST] = [0, 1, 2];

const source = `import { createElement as h, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { ToastProvider, useToast } from ${entry};
function Seed() {
  const { add } = useToast();
  useEffect(() => {
    for (const [text, timeout] of globalThis.scenario.toasts) add({ text, timeout });
  }, []);
  return null;
}
createRoot(globalThis.document.getElementById('root')).render(h(ToastProvider, null, h(Seed)));`;

const toastHtml = (text, inside = '') =>
  `<div class="os-toast" role="status" data-tone="info">${inside}<p class="os-toast-text">${text}</p><button type="button" class="os-toast-close" aria-label="Dismiss ${text}">x</button></div>`;
const stackHtml = (toasts, timeout = 0) =>
  `<section id="stack" class="os-toast-viewport" popover="manual" aria-label="Notifications" data-timeout="${timeout}">${toasts.join('')}</section>`;

const FORMS = [
  { react: true, name: 'React' },
  { react: false, name: 'plain HTML' },
];

/** For each name: whether it is painted, its top and its opacity. */
const READ = (root) => {
  const all = [...root.querySelectorAll('[class~="os-toast"]')];
  return globalThis.NAMES.flatMap((name) => {
    const el = all.find((t) => t.textContent.includes(name));
    const stack = el?.closest('[class~="os-toast-viewport"]');
    if (!el || !el.getClientRects().length || !stack.getClientRects().length) return [0, 0, 0];
    return [1, el.getBoundingClientRect().top, Number(globalThis.getComputedStyle(el).opacity)];
  });
};
/** The toasts that are in the stack: present, not hidden and not leaving. */
const STATE = (root) =>
  [...root.querySelectorAll('[class~="os-toast"]:not([hidden]):not([data-ending-style])')]
    .map((t) => globalThis.NAMES.find((name) => t.textContent.includes(name)))
    .join('|');
const PAINTED = (i) => 3 * i;
const TOPOF = (i) => 3 * i + 1;
const OPACITY = (i) => 3 * i + 2;

let browser;
let code;
before(async () => {
  browser = await launchEngine(ENGINE);
  code = await bundle(source);
});
after(() => browser?.close());

/**
 * Opens a stack of the three toasts, each with its timeout in ms (0 for none), and waits for them to
 * enter. In plain HTML the stack's own data-timeout holds for every toast.
 */
async function pageFor(form, { timeouts = [0, 0, 0], stackTimeout = 0, ...options } = {}) {
  const page = await open(
    browser,
    form.react
      ? '<div id="root"></div>'
      : stackHtml(
          NAMES.map((n) => toastHtml(n)),
          stackTimeout,
        ),
    options,
  );
  await page.addScriptTag({ content: `globalThis.NAMES = ${JSON.stringify(NAMES)};` });
  if (form.react) {
    await page.addScriptTag({
      content: `globalThis.scenario = ${JSON.stringify({ toasts: NAMES.map((n, i) => [n, timeouts[i]]) })};`,
    });
    await page.addScriptTag({ content: code });
  } else {
    await page.addScriptTag({ content: script });
    await page.evaluate(() => globalThis.document.getElementById('stack').showPopover());
  }
  await page.waitForFunction(
    () => globalThis.document.querySelectorAll('[class~="os-toast"]').length === 3,
  );
  await untilRest(page);
  return page;
}

/**
 * Watches the stack from now on, and on the first frame its state changes reads, for each toast, the
 * animations running on it: what each animates, its duration and its curve, with the tokens' values as
 * the page computes them. Read it with timingsOf once the run is over.
 */
const watchTimings = (page) =>
  page.evaluate(
    ([stateSource]) => {
      const stateOf = new Function(`return (${stateSource})`)();
      const probe = globalThis.document.createElement('i');
      globalThis.document.body.append(probe);
      const curve = (easing) => {
        probe.style.transitionTimingFunction = '';
        probe.style.transitionTimingFunction = easing;
        return globalThis.getComputedStyle(probe).transitionTimingFunction;
      };
      const ms = (time) => parseFloat(time) * (time.trim().endsWith('ms') ? 1 : 1000);
      const NOT_PROPS = new Set(['offset', 'computedOffset', 'easing', 'composite']);
      const from = stateOf(globalThis.document.body);
      globalThis.__timings = null;
      const loop = () => {
        if (stateOf(globalThis.document.body) === from) {
          globalThis.requestAnimationFrame(loop);
          return;
        }
        const all = [...globalThis.document.querySelectorAll('[class~="os-toast"]')];
        globalThis.__timings = Object.fromEntries(
          globalThis.NAMES.flatMap((name) => {
            const el = all.find((t) => t.textContent.includes(name));
            if (!el) return [];
            const style = globalThis.getComputedStyle(el);
            const runs = el.getAnimations().flatMap((run) => {
              if (!['running', 'paused'].includes(run.playState)) return [];
              const timing = run.effect.getComputedTiming();
              const frames = run.effect.getKeyframes();
              const keyed = frames[0]?.easing ?? 'linear';
              return [
                {
                  props: [...new Set(frames.flatMap((f) => Object.keys(f)))]
                    .filter((key) => !NOT_PROPS.has(key))
                    .sort(),
                  duration: Number(timing.duration),
                  easing: curve(keyed === 'linear' ? timing.easing : keyed),
                },
              ];
            });
            return [
              [
                name,
                {
                  runs,
                  glide: ms(style.getPropertyValue('--os-dur-toast')),
                  exit: ms(style.getPropertyValue('--os-dur-toast-exit')),
                  ease: curve(style.getPropertyValue('--os-ease-toast').trim()),
                },
              ],
            ];
          }),
        );
      };
      globalThis.requestAnimationFrame(loop);
    },
    [STATE.toString()],
  );
const timingsOf = (page) => page.evaluate(() => globalThis.__timings);

/** Frames read by time, not by paint, so the same in every engine at any load. */
const frames = (page, act) =>
  layoutFrames(page, {
    selector: 'body',
    read: READ,
    state: STATE,
    act,
    step: true,
  });

/** Frames as painted, for what only real time shows: the state on each frame after a key. */
const paintedFrames = (page, act) =>
  layoutFrames(page, { selector: 'body', read: READ, state: STATE, act });

/** The state on the first frame painted after the input. */
const firstState = (run) => {
  assert.ok(run.painted.length, 'no frame was painted after the input');
  return run.painted[0];
};

const pressClose = async (page, i) => {
  const box = await page.getByRole('button', { name: `Dismiss ${NAMES[i]}` }).boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
};

/** The time the change happened: the input, or for a timeout the last frame before the state changed. */
function originOf(run) {
  if (run.inputAt) return run.inputAt;
  const first = run.frames[0].state;
  const at = run.frames.findIndex((f) => f.state !== first);
  return at > 0 ? run.frames[at - 1].t : 0;
}
const later = (run) => run.frames.filter((f) => f.t > originOf(run));
const startOf = (run) => run.frames.filter((f) => f.t <= originOf(run)).at(-1);
const values = (run, i) => later(run).map((f) => f.value[i]);

/** How many values the i-th measure took after the change, other than where it started and rests. */
function stepsOf(run, i, tolerance = 0.01) {
  const rest = run.frames.at(-1).value[i];
  const start = startOf(run).value[i];
  const away = values(run, i).filter(
    (v) => Math.abs(v - rest) > tolerance && Math.abs(v - start) > tolerance,
  );
  return new Set(away.map((v) => v.toFixed(3))).size;
}

/** The first frame after the change where a top moved up, against the way a closing gap moves. */
const turn = (run, i) =>
  values(run, i).findIndex((v, n, list) => n > 0 && v < list[n - 1] - LAYOUT_STEP);

/** A toast that stays glides down to its new place: at least 3 values between, never back. */
function glideProblems(run, i) {
  const name = NAMES[i];
  const start = startOf(run).value[TOPOF(i)];
  const rest = run.frames.at(-1).value[TOPOF(i)];
  if (!(rest > start + 1)) return [`${name} rests at ${rest}, not below where it was, ${start}`];
  const problems = [];
  const steps = stepsOf(run, TOPOF(i));
  if (counts(run) && steps < 3)
    problems.push(
      `${name} went from ${start.toFixed(2)} to ${rest.toFixed(2)} through ${steps} values between, not 3`,
    );
  const back = turn(run, TOPOF(i));
  if (back >= 0) problems.push(`${name} moved up at frame ${back + 1}`);
  return problems;
}

/** A toast that stays and lands at once: every frame after the change shows its rest top. */
function atOnceProblems(run, i) {
  const rest = run.frames.at(-1).value[TOPOF(i)];
  const off = values(run, i * 3 + 1).findIndex((v) => Math.abs(v - rest) > 0.01);
  return off < 0
    ? []
    : [
        `${NAMES[i]} showed top ${values(run, TOPOF(i))[off].toFixed(2)} at frame ${off + 1}, not ${rest.toFixed(2)}`,
      ];
}

/** The leaving toast fades through at least 3 values. */
function fadeProblems(run, i) {
  const fades = new Set(
    later(run)
      .filter((f) => f.value[PAINTED(i)])
      .map((f) => f.value[OPACITY(i)])
      .filter((v) => v > 0.001 && v < 0.999)
      .map((v) => v.toFixed(3)),
  );
  return counts(run) && fades.size < 3
    ? [`${NAMES[i]} faded through ${fades.size} values, not 3`]
    : [];
}

/** The leaving toast stays where it was, dropping 8px, or not at all under reduced motion. */
function dropProblems(run, i, drops) {
  const name = NAMES[i];
  const start = startOf(run).value[TOPOF(i)];
  const offsets = later(run)
    .filter((f) => f.value[PAINTED(i)])
    .map((f) => f.value[TOPOF(i)] - start);
  const lowest = Math.max(0, ...offsets);
  const highest = Math.min(0, ...offsets);
  const problems = [];
  if (highest < -0.5) problems.push(`${name} rose ${(-highest).toFixed(2)}px from where it was`);
  const dropped = lowest > DROP - 0.5 && lowest < DROP + 1;
  if (drops && !dropped) problems.push(`${name} dropped ${lowest.toFixed(2)}px, not ${DROP}px`);
  if (!drops && lowest > 0.5)
    problems.push(`${name} dropped ${lowest.toFixed(2)}px under reduced motion`);
  return problems;
}

/** The leaving toast is gone at rest. */
const goneProblems = (run, i) =>
  run.frames.at(-1).value[PAINTED(i)] ? [`${NAMES[i]} is still painted at rest`] : [];

/** The leaving toast plays its own exit where it was: it fades and drops 8px, then is gone. */
const exitProblems = (run, i, { drops = true } = {}) => [
  ...fadeProblems(run, i),
  ...dropProblems(run, i, drops),
  ...goneProblems(run, i),
];

const runText = ({ props, duration, easing }) =>
  `${props.join(' ')} over ${duration}ms on ${easing}`;

/** On the first frame after the change, the toast that stays glides on translate alone over the toast time. */
function glideTimingProblems(timings, i) {
  const { runs, glide, ease } = timings[NAMES[i]];
  const want = runText({ props: ['translate'], duration: glide, easing: ease });
  const got = runs.map(runText);
  return got.length === 1 && got[0] === want
    ? []
    : [`${NAMES[i]} runs [${got.join('; ')}], not ${want}`];
}

/** What a leaving toast's exit may animate: its fade, its drop, and the hold that keeps it shown in place. */
const EXIT_PROPS = new Set(['opacity', 'transform', 'translate', 'display', '--os-fold']);

/**
 * On the first frame after the change, everything the leaving toast runs lasts the toast exit time and
 * animates only its exit, and its fade runs on the toast curve.
 */
function exitTimingProblems(timings, i) {
  const name = NAMES[i];
  const { runs, exit, ease } = timings[name];
  const problems = runs.flatMap((r) => [
    ...(r.duration === exit ? [] : [`${name} runs ${runText(r)}, not over ${exit}ms`]),
    ...r.props.flatMap((p) => (EXIT_PROPS.has(p) ? [] : [`${name} animates ${p} as it leaves`])),
  ]);
  if (!runs.some((r) => r.props.includes('opacity') && r.easing === ease))
    problems.push(`${name} runs [${runs.map(runText).join('; ')}], no fade on ${ease}`);
  return problems;
}

/** No element in a stack keeps a style attribute. In React Base UI's own --toast-* properties may stay. */
const styleProblems = (page) =>
  page.evaluate(() =>
    [
      ...globalThis.document.querySelectorAll(
        '[class~="os-toast-viewport"], [class~="os-toast-viewport"] *',
      ),
    ].flatMap((el) =>
      el.hasAttribute('style') &&
      (!el.style.length || [...el.style].some((name) => !name.startsWith('--toast-')))
        ? [`${el.className || el.tagName} keeps style="${el.getAttribute('style')}"`]
        : [],
    ),
  );

/** Nothing still runs on a stack's toasts. */
const runningProblems = (page) =>
  page.evaluate(() =>
    [...globalThis.document.querySelectorAll('[class~="os-toast-viewport"]')].flatMap((stack) => {
      const count = stack
        .getAnimations({ subtree: true })
        .reduce((n, a) => n + (a.playState === 'running' ? 1 : 0), 0);
      return count ? [`${count} animations still run in the stack`] : [];
    }),
  );

/** The toasts shown sit 8px apart with the newest on the stack's bottom edge. */
const placeProblems = (page) =>
  page.evaluate(() =>
    [...globalThis.document.querySelectorAll('[class~="os-toast-viewport"]')].flatMap((stack) => {
      const boxes = [...stack.querySelectorAll('[class~="os-toast"]')].flatMap((t) =>
        t.getClientRects().length ? [t.getBoundingClientRect()] : [],
      );
      const edge = stack.getBoundingClientRect().bottom;
      const gaps = boxes.slice(1).map((next, n) => next.top - boxes[n].bottom);
      return [
        ...gaps.flatMap((gap, n) =>
          Math.abs(gap - 8) > 0.5
            ? [`toast ${n + 1} ends ${gap.toFixed(2)}px above the next, not 8px`]
            : [],
        ),
        ...(boxes.length && Math.abs(boxes.at(-1).bottom - edge) > 0.5
          ? [
              `the newest toast ends ${(edge - boxes.at(-1).bottom).toFixed(2)}px above the stack's edge`,
            ]
          : []),
      ];
    }),
  );

/** At rest: no style of ours stays, nothing runs, and every toast shown is in its place. */
const restProblems = async (page) => [
  ...(await styleProblems(page)),
  ...(await runningProblems(page)),
  ...(await placeProblems(page)),
];

/** Runs one leave: sets up, slows the page, records frames, and gives the run with the page. */
async function leave(form, act, options) {
  const page = await pageFor(form, options);
  rate = await slowLayout(page);
  await watchTimings(page);
  const run = await frames(page, () => act(page));
  return { page, run, timings: await timingsOf(page) };
}

for (const form of FORMS) {
  for (const [gone, stay] of [[MIDDLE, [TOP]]]) {
    test(`${form.name}: after a pointer press on its close button, ${NAMES[gone]} leaves and the toasts above glide down over ${GLIDE}ms`, async () => {
      const { page, run, timings } = await leave(form, (p) => pressClose(p, gone));
      const rest = run.frames.at(-1);
      assert.equal(firstState(run), rest.state, 'the state was not final on the first frame');
      assert.ok(!rest.state.includes(NAMES[gone]), `${NAMES[gone]} did not leave`);
      assert.deepEqual(
        stay.flatMap((i) => glideProblems(run, i)),
        [],
      );
      assert.deepEqual(
        stay.flatMap((i) => glideTimingProblems(timings, i)),
        [],
      );
      for (let i = gone + 1; i < NAMES.length; i++)
        assert.deepEqual(atOnceProblems(run, i), [], 'a toast below moved');
      assert.deepEqual(exitProblems(run, gone), []);
      assert.deepEqual(exitTimingProblems(timings, gone), []);
      assert.deepEqual(await restProblems(page), []);
      await page.context().close();
    });
  }

  test(`${form.name}: when the toasts below time out, the toasts above glide down over ${GLIDE}ms`, async () => {
    let page;
    let run;
    let timings;
    let stay;
    let gone;
    if (form.react) {
      [gone, stay] = [[NEWEST], [TOP, MIDDLE]];
      ({ page, run, timings } = await leave(
        form,
        (p) =>
          p.waitForFunction(() => globalThis.document.querySelector('[data-ending-style]'), null, {
            timeout: 5000,
          }),
        { timeouts: [0, 0, 1600] },
      ));
    } else {
      // The stack's time holds for every toast from its arrival, so the top toast arrives late and stays.
      [gone, stay] = [[MIDDLE, NEWEST], [TOP]];
      page = await open(
        browser,
        stackHtml(
          [MIDDLE, NEWEST].map((i) => toastHtml(NAMES[i])),
          6000,
        ),
      );
      await page.addScriptTag({ content: `globalThis.NAMES = ${JSON.stringify(NAMES)};` });
      await page.addScriptTag({ content: script });
      await page.evaluate(() => globalThis.document.getElementById('stack').showPopover());
      await page.waitForTimeout(5000);
      await page.evaluate(
        (html) =>
          globalThis.document.getElementById('stack').insertAdjacentHTML('afterbegin', html),
        toastHtml(NAMES[TOP]),
      );
      await untilRest(page);
      rate = await slowLayout(page);
      await watchTimings(page);
      // Read as painted: stepped, Firefox stops restyling the toast that stays once the two exits end.
      run = await paintedFrames(page, () =>
        page.waitForFunction(
          () => globalThis.document.querySelector('[class~="os-toast"][hidden]'),
          null,
          { timeout: 5000 },
        ),
      );
    }
    const rest = run.frames.at(-1);
    assert.ok(originOf(run) > 0, 'no frame was painted before the timeout');
    for (const i of gone) assert.ok(!rest.state.includes(NAMES[i]), `${NAMES[i]} did not time out`);
    assert.deepEqual(
      stay.flatMap((i) => glideProblems(run, i)),
      [],
    );
    if (!timings) timings = await timingsOf(page);
    assert.deepEqual(
      stay.flatMap((i) => glideTimingProblems(timings, i)),
      [],
    );
    assert.deepEqual(
      gone.flatMap((i) => exitProblems(run, i)),
      [],
    );
    assert.deepEqual(
      gone.flatMap((i) => exitTimingProblems(timings, i)),
      [],
    );
    assert.deepEqual(await restProblems(page), []);
    await page.context().close();
  });

  for (const [gone, stay] of [[[MIDDLE, NEWEST], TOP]]) {
    test(`${form.name}: when ${gone.map((i) => NAMES[i]).join(' and ')} time out on the same frame, ${NAMES[stay]} rests at its place`, async () => {
      let page;
      if (form.react) {
        page = await pageFor(form, {
          timeouts: NAMES.map((_, i) => (gone.includes(i) ? 1600 : 0)),
        });
      } else {
        // The stack's time holds for every toast from its arrival, so the toast that stays arrives late.
        page = await open(
          browser,
          stackHtml(
            gone.map((i) => toastHtml(NAMES[i])),
            4000,
          ),
        );
        await page.addScriptTag({ content: `globalThis.NAMES = ${JSON.stringify(NAMES)};` });
        await page.addScriptTag({ content: script });
        await page.evaluate(() => globalThis.document.getElementById('stack').showPopover());
        await page.waitForTimeout(1500);
        await page.evaluate(
          ([html, at]) => {
            const shown = globalThis.document.querySelectorAll('[class~="os-toast"]');
            if (at < shown.length) shown[at].insertAdjacentHTML('beforebegin', html);
            else shown[at - 1].insertAdjacentHTML('afterend', html);
          },
          [toastHtml(NAMES[stay]), stay],
        );
      }
      // The page reads every toast's place on every frame, as a page that measures layout may.
      rate = 1;
      const run = await paintedFrames(page, () =>
        page.waitForFunction(
          () =>
            globalThis.document.querySelectorAll(
              '[class~="os-toast"]:not([hidden]):not([data-ending-style])',
            ).length === 1,
          null,
          { timeout: 6000 },
        ),
      );
      assert.equal(run.frames.at(-1).state, NAMES[stay], `${NAMES[stay]} did not stay`);
      assert.deepEqual(await restProblems(page), []);
      await page.context().close();
    });
  }

  for (const key of ['Escape']) {
    test(`${form.name}: closed by ${key} from the keyboard, the others land at once`, async () => {
      const page = await pageFor(form);
      rate = await slowLayout(page);
      await page.getByRole('button', { name: `Dismiss ${NAMES[MIDDLE]}` }).focus();
      const run = await paintedFrames(page, () => page.keyboard.press(key));
      const rest = run.frames.at(-1);
      assert.ok(!rest.state.includes(NAMES[MIDDLE]), `${key} did not close the toast`);
      assert.equal(later(run)[0].state, rest.state, 'the state was not final on the first frame');
      assert.ok(
        rest.value[TOPOF(TOP)] > run.frames[0].value[TOPOF(TOP)] + 1,
        'the top toast did not move down',
      );
      assert.deepEqual(
        [TOP, NEWEST].flatMap((i) => atOnceProblems(run, i)),
        [],
      );
      assert.deepEqual(await restProblems(page), []);
      await page.context().close();
    });
  }

  test(`${form.name}: under reduced motion the others land at once and the leaving toast only fades`, async () => {
    const { page, run, timings } = await leave(form, (p) => pressClose(p, NEWEST), {
      reducedMotion: 'reduce',
    });
    assert.ok(
      !run.frames.at(-1).state.includes(NAMES[NEWEST]),
      'the press did not close the toast',
    );
    assert.deepEqual(
      [TOP, MIDDLE].flatMap((i) => atOnceProblems(run, i)),
      [],
    );
    assert.deepEqual(exitProblems(run, NEWEST, { drops: false }), []);
    assert.deepEqual(exitTimingProblems(timings, NEWEST), []);
    assert.deepEqual(await restProblems(page), []);
    await page.context().close();
  });

  test(`${form.name}: a second toast leaving mid-glide still ends with every toast in its place`, async () => {
    const { page, run } = await leave(form, async (p) => {
      await pressClose(p, NEWEST);
      await playOn(p);
      await p.waitForTimeout(GLIDE / 2 / rate);
      await pressClose(p, MIDDLE);
    });
    const rest = run.frames.at(-1);
    assert.equal(rest.state, NAMES[TOP], 'two presses did not leave the top toast alone');
    const tops = run.frames.map((f) => f.value[TOPOF(TOP)]);
    const back = tops.findIndex((v, n) => n > 0 && v < tops[n - 1] - LAYOUT_STEP);
    assert.equal(back, -1, `the top toast went from ${tops[back - 1]} up to ${tops[back]}`);
    // Just before the second press it is where the first glide has it; just after, the next glide starts there.
    const jump = startOf(run).value[TOPOF(TOP)] - later(run)[0].value[TOPOF(TOP)];
    assert.ok(
      Math.abs(jump) < 0.5,
      `the top toast jumped ${jump.toFixed(2)}px as the second toast left`,
    );
    assert.deepEqual(await restProblems(page), []);
    await page.context().close();
  });
}

test('plain HTML: a timed stack whose toast holds a turning Status closes when its time ends, and frees what is under it', async () => {
  const turning =
    '<span class="os-status" data-tone="run"><svg class="os-icon" aria-hidden="true" data-glyph="status-run"></svg>Running</span>';
  const under =
    '<button type="button" id="under" style="position: fixed; right: 40px; bottom: 30px; width: 200px; height: 20px">Under</button>';
  const page = await open(browser, under + stackHtml([toastHtml(NAMES[TOP], turning)], 1000));
  await page.addScriptTag({ content: script });
  await page.evaluate(() => {
    globalThis.document.getElementById('stack').showPopover();
    globalThis.document.getElementById('under').onclick = () =>
      (globalThis.document.body.dataset.hit = 'yes');
  });
  await page.waitForTimeout(1000 + EXIT + 600);
  assert.equal(
    await page.evaluate(() => globalThis.document.getElementById('stack').matches(':popover-open')),
    false,
    'the stack is still open after its time and its exit',
  );
  const box = await page.locator('#under').boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  assert.equal(
    await page.evaluate(() => globalThis.document.body.dataset.hit),
    'yes',
    'the closed stack still takes presses over the page',
  );
  await page.context().close();
});
