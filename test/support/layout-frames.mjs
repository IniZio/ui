// Records one layout measure of a part on every painted frame, as popup-frames does for overlays, and
// checks it against the motion rules for layout: a pointer press moves it through steps to rest, a key
// and reduced motion land it at once, and its state is final on the first frame after the input.

import { chromium, firefox, webkit } from '@playwright/test';
import { slowMotion } from './popup-frames.mjs';

/** The engines a layout check runs in. chrome is the system Chrome the other tests use. */
const ENGINES = {
  chrome: () => chromium.launch({ channel: 'chrome', headless: true }),
  chromium: () => chromium.launch({ headless: true }),
  firefox: () => firefox.launch({ headless: true }),
  webkit: () => webkit.launch({ headless: true }),
};

/** Launches the named engine, the system Chrome unless told otherwise. */
export function launchEngine(engine = 'chrome') {
  if (!ENGINES[engine]) throw new Error(`no engine ${engine}: one of ${Object.keys(ENGINES)}`);
  return ENGINES[engine]();
}

/**
 * Slows the page's transitions to rate where the engine allows it, which a Chromium engine does through
 * CDP. Returns the rate the page runs at: 1 in Firefox and WebKit, so a span is read at full speed there.
 */
export async function slowLayout(page, rate = 0.2) {
  if (page.context().browser()?.browserType().name() !== 'chromium') return 1;
  await slowMotion(page, rate);
  return rate;
}

const INPUTS = ['pointerdown', 'pointerup', 'click', 'keydown', 'keyup'];

/**
 * Runs act while sampling every painted frame. On each frame read(el) gives a number or an array of
 * numbers for the first element the selector matches, and state(el) a string, both run in the page.
 * A frame with no element, or where read returns null, has value null. Returns the frames, oldest
 * first, and the time of the last input event act sent (0 when it sent none, as for a first paint).
 */
export async function layoutFrames(
  page,
  { selector, read, state = () => '', act, settleMs = 1500 },
) {
  await page.evaluate(
    ([sel, readSource, stateSource, inputs]) => {
      const readOf = new Function(`return (${readSource})`)();
      const stateOf = new Function(`return (${stateSource})`)();
      const run = { frames: [], inputAt: 0, stop: false };
      globalThis.__layoutFrames = run;
      for (const type of inputs) {
        globalThis.addEventListener(type, () => (run.inputAt = globalThis.performance.now()), true);
      }
      const channel = new globalThis.MessageChannel();
      channel.port1.onmessage = () => {
        const el = globalThis.document.querySelector(sel);
        const value = el ? readOf(el) : null;
        run.frames.push({
          t: globalThis.performance.now(),
          value: value === null || value === undefined ? null : [value].flat(),
          state: el ? String(stateOf(el)) : '',
        });
      };
      const loop = () => {
        if (run.stop) return;
        channel.port2.postMessage(0);
        globalThis.requestAnimationFrame(loop);
      };
      globalThis.requestAnimationFrame(loop);
    },
    [selector, read.toString(), state.toString(), INPUTS],
  );
  await page.evaluate(
    () =>
      new Promise((done) =>
        globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(done)),
      ),
  );
  await act();
  await page.waitForTimeout(settleMs);
  return page.evaluate(() => {
    const run = globalThis.__layoutFrames;
    run.stop = true;
    return { frames: run.frames.filter((f) => f.value), inputAt: run.inputAt };
  });
}

const fmt = (value) => value.map((n) => Math.round(n * 100) / 100).join(', ');
const same = (a, b, tolerance) => a.every((n, i) => Math.abs(n - b[i]) <= tolerance);
const after = ({ frames, inputAt }) => frames.filter((f) => f.t > inputAt);

/**
 * A pointer press: the value passes through at least steps values between where it started and where
 * it rests, and the state is final on the first frame after the input.
 */
export function movesProblems(run, { steps = 3, tolerance = 0.01 } = {}) {
  const rest = run.frames.at(-1);
  const before = run.frames.filter((f) => f.t <= run.inputAt).at(-1);
  const later = after(run);
  if (!before || !later.length) return ['no frame was painted before and after the input'];
  const problems = [];
  const between = new Set(
    later
      .filter(
        (f) => !same(f.value, before.value, tolerance) && !same(f.value, rest.value, tolerance),
      )
      .map((f) => fmt(f.value)),
  );
  if (between.size < steps)
    problems.push(
      `it went from ${fmt(before.value)} to ${fmt(rest.value)} through ${between.size} values between, not ${steps}`,
    );
  if (later[0].state !== rest.state)
    problems.push(
      `the first frame after the input shows state ${later[0].state}, not ${rest.state}`,
    );
  return problems;
}

/** A key, or a first paint: every frame after the input equals the rest frame, state included. */
export function atOnceProblems(run, { tolerance = 0.01 } = {}) {
  const rest = run.frames.at(-1);
  const later = after(run);
  const at = later.findIndex(
    (f) => !same(f.value, rest.value, tolerance) || f.state !== rest.state,
  );
  if (!later.length) return ['no frame was painted after the input'];
  if (at < 0) return [];
  const f = later[at];
  return [
    `frame ${at + 1} after the input shows ${fmt(f.value)} and state ${f.state}, the rest frame ${fmt(rest.value)} and ${rest.state}`,
  ];
}

/** Reduced motion: the box and position are final on the first frame after the input. Fades may still run. */
export function firstFrameProblems(run, { tolerance = 0.01 } = {}) {
  const rest = run.frames.at(-1);
  const [first] = after(run);
  if (!first) return ['no frame was painted after the input'];
  return same(first.value, rest.value, tolerance)
    ? []
    : [
        `the first frame after the input shows ${fmt(first.value)}, the rest frame ${fmt(rest.value)}`,
      ];
}

/** How long, in ms of page time, the value kept changing after the input. */
export function motionSpan(run, { tolerance = 0.01 } = {}) {
  const rest = run.frames.at(-1);
  const moving = after(run).filter((f) => !same(f.value, rest.value, tolerance));
  return moving.length ? moving.at(-1).t - run.inputAt : 0;
}
