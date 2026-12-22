// Records one layout measure of a part on every painted frame, as popup-frames does for overlays, and
// checks it against the motion rules for layout: a pointer press moves it through steps to rest, a key
// and reduced motion land it at once, and its state is final on the first frame after the input. On the
// first frame after the last input it also reads the motion plan: every animation then running, with its
// exact times and curve, which hold in every engine at any frame rate.

import { chromium, firefox, webkit } from '@playwright/test';
import { env } from 'node:process';
import { slowMotion } from './popup-frames.mjs';

/** The engine the motion tests run in: ENGINE=firefox or webkit, else the system Chrome. */
export const ENGINE = env.ENGINE ?? 'chrome';

// Counting values between start and rest needs a steady frame rate, which only the slowed Chrome gives.
export const COUNTS_FRAMES = ENGINE === 'chrome';

/** The engines a layout check runs in. chrome is the system Chrome the other tests use. */
const ENGINES = {
  chrome: () => chromium.launch({ channel: 'chrome', headless: true }),
  chromium: () => chromium.launch({ headless: true }),
  firefox: () => firefox.launch({ headless: true }),
  webkit: () => webkit.launch({ headless: true }),
};

/** Launches the named engine, the system Chrome unless told otherwise. */
export function launchEngine(engine = ENGINE) {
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

/** The tokens a plan reads, as they compute on the part's root. */
const TOKENS = [
  '--os-dur-fold',
  '--os-dur-fold-exit',
  '--os-dur-rail',
  '--os-dur-rail-exit',
  '--os-dur-rail-label',
  '--os-dur-rail-label-exit',
  '--os-dur-tabs',
  '--os-dur-modal',
  '--os-ease',
  '--os-ease-out',
];

/**
 * Runs in the page. For each named selector, every animation running on the first element it matches
 * or on that element's pseudo-elements: CSS transitions, CSS animations and script animations alike.
 * spans gives, for each property whose keyframes change, when it starts and stops changing in ms from
 * the start, delay included, and curves the easing it changes on.
 */
const readPlan = (root, targets, tokens) => {
  const meta = new Set(['offset', 'computedOffset', 'easing', 'composite']);
  const round = (n) => Math.round(n * 100) / 100;
  const ms = (v) => (/^-?[\d.]+m?s$/.test(v) ? parseFloat(v) * (v.endsWith('ms') ? 1 : 1000) : v);
  const kindOf = (a) =>
    globalThis.CSSTransition && a instanceof globalThis.CSSTransition
      ? 'transition'
      : globalThis.CSSAnimation && a instanceof globalThis.CSSAnimation
        ? 'animation'
        : 'script';
  const css = root ? globalThis.getComputedStyle(root) : null;
  const motions = (el) =>
    el
      .getAnimations({ subtree: true })
      .filter((a) => a.effect?.target === el && ['running', 'paused'].includes(a.playState))
      .map((a) => {
        const timing = a.effect.getComputedTiming();
        const frames = a.effect.getKeyframes();
        const easing = a.effect.getTiming().easing;
        const props = [...new Set(frames.flatMap((f) => Object.keys(f)))]
          .filter((p) => !meta.has(p))
          .sort();
        const motion = {
          kind: kindOf(a),
          pseudo: a.effect.pseudoElement ?? null,
          props,
          duration: round(timing.duration),
          delay: round(timing.delay),
          easing,
          first: {},
          last: {},
          spans: {},
          curves: {},
        };
        for (const p of props) {
          const has = frames.filter((f) => p in f);
          motion.first[p] = String(has[0][p]);
          motion.last[p] = String(has.at(-1)[p]);
          const at = has.flatMap((f, i) =>
            i > 0 && String(f[p]) !== String(has[i - 1][p]) ? [i] : [],
          );
          if (!at.length) continue;
          const from = has[at[0] - 1];
          const offset = (f) => f.computedOffset ?? f.offset;
          motion.spans[p] = [
            round(timing.delay + timing.duration * offset(from)),
            round(timing.delay + timing.duration * offset(has[at.at(-1)])),
          ];
          motion.curves[p] = easing !== 'linear' ? easing : (from.easing ?? 'linear');
        }
        return motion;
      });
  return {
    tokens: Object.fromEntries(tokens.map((t) => [t, ms(css?.getPropertyValue(t).trim() ?? '')])),
    at: Object.fromEntries(
      Object.entries(targets).map(([name, sel]) => {
        const el = globalThis.document.querySelector(sel);
        return [name, el ? motions(el) : null];
      }),
    ),
  };
};

/**
 * Runs act while sampling every painted frame. On each frame read(el) gives a number or an array of
 * numbers for the first element the selector matches, and state(el) a string, both run in the page.
 * A frame with no element, or where read returns null, has value null. Returns the frames, oldest
 * first, the time of the last input event act sent (0 when it sent none, as for a first paint), and the
 * plan: readPlan over plan, a map of names to selectors, on the first frame after that input, or after
 * act when it sent none.
 */
export async function layoutFrames(
  page,
  { selector, read, state = () => '', act, plan = {}, settleMs = 1500 },
) {
  await page.evaluate(
    ([sel, readSource, stateSource, inputs, planSource, targets, tokens]) => {
      const readOf = new Function(`return (${readSource})`)();
      const stateOf = new Function(`return (${stateSource})`)();
      const planOf = new Function(`return (${planSource})`)();
      const run = { frames: [], inputAt: 0, stop: false, plan: null };
      globalThis.__layoutFrames = run;
      run.readPlan = () => planOf(globalThis.document.querySelector(sel), targets, tokens);
      for (const type of inputs) {
        globalThis.addEventListener(
          type,
          () => {
            run.inputAt = globalThis.performance.now();
            globalThis.requestAnimationFrame(() => (run.plan = run.readPlan()));
          },
          true,
        );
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
    [selector, read.toString(), state.toString(), INPUTS, readPlan.toString(), plan, TOKENS],
  );
  await page.evaluate(
    () =>
      new Promise((done) =>
        globalThis.requestAnimationFrame(() => globalThis.requestAnimationFrame(done)),
      ),
  );
  await act();
  await page.evaluate(
    () =>
      globalThis.__layoutFrames.plan ??
      new Promise((done) =>
        globalThis.requestAnimationFrame(() => {
          const run = globalThis.__layoutFrames;
          run.plan ??= run.readPlan();
          done();
        }),
      ),
  );
  await page.waitForTimeout(settleMs);
  return page.evaluate(() => {
    const run = globalThis.__layoutFrames;
    run.stop = true;
    return { frames: run.frames.filter((f) => f.value), inputAt: run.inputAt, plan: run.plan };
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
  if (COUNTS_FRAMES && between.size < steps)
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

const space = (s) => String(s).replace(/\s+/g, '');
/** Properties that move a box: its size, place, margin or padding. */
const MOVES =
  /^(width|height|minHeight|maxHeight|minWidth|maxWidth|left|right|top|bottom|inset|translate|transform|scale|margin|padding)/;
const moving = (p, fades) => MOVES.test(p) || (!fades && p === 'opacity');

/**
 * Problems with one property's motion on a target in the plan: it must run once, from start to end ms
 * (delay included), on easing. A property that does not run is a problem.
 */
export function timingProblems(plan, target, property, { start = 0, end, easing, pseudo = null }) {
  const runs = (plan?.at[target] ?? []).filter((m) => m.pseudo === pseudo && m.spans[property]);
  const what = `${target}${pseudo ?? ''} ${property}`;
  if (runs.length !== 1) return [`${what} runs ${runs.length} times, not once`];
  const [m] = runs;
  const [from, to] = m.spans[property];
  const problems = [];
  if (Math.abs(from - start) > 0.01 || Math.abs(to - end) > 0.01)
    problems.push(`${what} runs ${from} to ${to}ms, not ${start} to ${end}ms`);
  if (easing !== undefined && space(m.curves[property]) !== space(easing))
    problems.push(`${what} runs on ${m.curves[property]}, not ${easing}`);
  return problems;
}

/**
 * Nothing moves: no target in the plan runs a property that moves a box, nor opacity unless fades is
 * true, as reduced motion keeps fades.
 */
export function stillProblems(plan, { fades = false } = {}) {
  if (!plan) return ['no plan was read'];
  return Object.entries(plan.at).flatMap(([target, runs]) =>
    (runs ?? []).flatMap((m) =>
      Object.entries(m.spans)
        .filter(([p, [from, to]]) => to > from && moving(p, fades))
        .map(([p, [from, to]]) => `${target}${m.pseudo ?? ''} moves ${p} from ${from} to ${to}ms`),
    ),
  );
}
