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
 *
 * With step, frames after the input are read by time, not by paint, so they are the same in every engine
 * at any load. From the act on, every animation the page runs is paused the moment it starts: at each
 * input, at each change to the document, and on each frame for one started in a frame callback. An input
 * first plays them on from where they would be by then, so the page acts on the state a person sees, and
 * the frame read just before it is the frame before the input. After act, every paused animation is set
 * to each point in turn, as ms from the last input (or from the first animation when act sent no input):
 * every 2.5 percent of each animation's span (0, 25, 50, 75 and 100 among them), and 1ms before its end,
 * its last moment.
 * An animation not yet started at a point shows its first keyframe. Then all play on, and the last frame
 * is the rest, read once untilRest finds the page at rest. painted holds the states of the frames painted
 * after the input. inputs names events that count as an input for this run beside the presses and keys.
 */
export async function layoutFrames(
  page,
  { selector, read, state = () => '', act, plan = {}, step = false, inputs = [] },
) {
  await page.evaluate(
    ([sel, readSource, stateSource, inputs, planSource, targets, tokens, stepping]) => {
      const readOf = new Function(`return (${readSource})`)();
      const stateOf = new Function(`return (${stateSource})`)();
      const planOf = new Function(`return (${planSource})`)();
      const run = {
        frames: [],
        inputAt: 0,
        stop: false,
        plan: null,
        armed: false,
        paused: new Map(),
        held: [],
      };
      globalThis.__layoutFrames = run;
      run.readPlan = () => planOf(globalThis.document.querySelector(sel), targets, tokens);
      run.frame = (t) => {
        const el = globalThis.document.querySelector(sel);
        const value = el ? readOf(el) : null;
        return {
          t,
          value: value === null || value === undefined ? null : [value].flat(),
          state: el ? String(stateOf(el)) : '',
        };
      };
      const clock = () => globalThis.document.timeline.currentTime;
      // Pauses every animation that runs, noting where it is and so when it started on the document's clock.
      run.pause = () => {
        if (!run.armed) return;
        for (const a of globalThis.document.getAnimations()) {
          if (run.paused.has(a) || a.playState !== 'running') continue;
          // A scroll-driven animation runs on scroll, not on the clock stepping reads.
          if (a.timeline !== globalThis.document.timeline) continue;
          const at = a.currentTime ?? 0;
          run.paused.set(a, { at, born: clock() - at });
          a.pause();
          // Seeking completes the pause at once: a pause left pending is painted at another time in WebKit.
          a.currentTime = at;
        }
      };
      // Plays every paused animation on from where it was paused.
      run.resume = () => {
        for (const [a] of run.paused) if (a.playState === 'paused') a.play();
        run.paused.clear();
      };
      for (const type of inputs) {
        globalThis.addEventListener(
          type,
          () => {
            run.inputAt = globalThis.performance.now();
            // The frame just before the input, read with every animation held where the page has it now.
            if (stepping) {
              run.armed = true;
              run.pause();
              run.frames.push(run.frame(run.inputAt - 0.001));
              run.inputClock = clock();
              run.resume();
            }
            globalThis.requestAnimationFrame(() => (run.plan = run.readPlan()));
          },
          true,
        );
        if (stepping) globalThis.addEventListener(type, run.pause);
      }
      if (stepping)
        new globalThis.MutationObserver(run.pause).observe(globalThis.document, {
          subtree: true,
          childList: true,
          attributes: true,
        });
      const channel = new globalThis.MessageChannel();
      run.channel = channel;
      // While stepping holds the page, a painted frame shows paused motion: only its state is kept.
      channel.port1.onmessage = () => {
        if (run.stepped) return;
        const frame = run.frame(globalThis.performance.now());
        if (stepping && run.holding) run.held.push(frame);
        else run.frames.push(frame);
      };
      const loop = () => {
        if (run.stop) return;
        if (stepping) run.pause();
        channel.port2.postMessage(0);
        globalThis.requestAnimationFrame(loop);
      };
      globalThis.requestAnimationFrame(loop);
    },
    [
      selector,
      read.toString(),
      state.toString(),
      [...INPUTS, ...inputs],
      readPlan.toString(),
      plan,
      TOKENS,
      step,
    ],
  );
  await page.evaluate(
    () =>
      new Promise((done) =>
        globalThis.requestAnimationFrame(() =>
          globalThis.requestAnimationFrame(() => {
            globalThis.__layoutFrames.armed = true;
            globalThis.__layoutFrames.holding = true;
            done();
          }),
        ),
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
  if (step) await page.evaluate(stepThrough, SHARES);
  await untilRest(page, selector);
  return page.evaluate((stepping) => {
    const run = globalThis.__layoutFrames;
    run.stop = true;
    const rest = run.frame(globalThis.performance.now());
    const frames = [...run.frames, rest].filter((f) => f.value);
    if (!stepping) return { frames, inputAt: run.inputAt, plan: run.plan };
    return { frames, inputAt: run.inputAt, plan: run.plan, painted: run.painted };
  }, step);
}

/** How long untilRest waits before it fails: it decides failure only, never what a row reads. */
const REST_BOUND = 20000;

/**
 * Waits until the page rests by its own clock: on two frames in a row no animation with an end runs or
 * waits to start on the first element the selector matches or inside it, and nothing in the document
 * changed between them. Throws when that takes longer than REST_BOUND.
 */
export async function untilRest(page, selector = 'body') {
  const rested = await page.evaluate(
    ([sel, bound]) =>
      new Promise((done) => {
        let changed = true;
        const seen = new globalThis.MutationObserver(() => (changed = true));
        seen.observe(globalThis.document, {
          subtree: true,
          childList: true,
          attributes: true,
          characterData: true,
        });
        const moving = () => {
          const el = globalThis.document.querySelector(sel);
          return globalThis.document.getAnimations().some((a) => {
            const target = a.effect?.target;
            if (!el || !target || !el.contains(target)) return false;
            if (a.timeline !== globalThis.document.timeline) return false;
            if (!Number.isFinite(a.effect.getComputedTiming().endTime)) return false;
            return a.playState === 'running' || a.pending;
          });
        };
        const start = globalThis.performance.now();
        let quiet = 0;
        const check = () => {
          quiet = !changed && !moving() ? quiet + 1 : 0;
          changed = false;
          const over = globalThis.performance.now() - start > bound;
          if (quiet >= 2 || over) {
            seen.disconnect();
            done(quiet >= 2);
          } else globalThis.requestAnimationFrame(check);
        };
        globalThis.requestAnimationFrame(check);
      }),
    [selector, REST_BOUND],
  );
  if (!rested) throw new Error(`the page did not come to rest within ${REST_BOUND}ms`);
}

/** Where in each animation's span a stepped run reads a frame: every 2.5%, so 0, 25, 50, 75 and 100 among them. */
const SHARES = Array.from({ length: 41 }, (_, i) => i / 40);

/**
 * Runs in the page after act: reads a frame at each point of the plan's time, then plays all on. An
 * animation a point is past is finished for real, and the page gets a frame to act on its end, as a part
 * that removes an element once its exit ends does.
 */
async function stepThrough(shares) {
  const run = globalThis.__layoutFrames;
  const clock = () => globalThis.document.timeline.currentTime;
  run.pause();
  run.armed = false;
  const paused = [...run.paused].filter(([a]) => a.playState === 'paused');
  const from = run.inputClock ?? Math.min(clock(), ...paused.map(([, { born }]) => born));
  const endOf = ([a, { born }]) => born - from + a.effect.getComputedTiming().endTime;
  // Each animation's span, from where it starts to where it ends, in ms from the origin.
  const spans = paused.flatMap((entry) => {
    const end = endOf(entry);
    return Number.isFinite(end) ? [[Math.max(0, entry[1].born - from), end]] : [];
  });
  const points = [
    ...new Set(
      spans.flatMap(([start, end]) => [
        ...shares.map((share) => start + share * (end - start)),
        ...(end - start > 1 ? [end - 1] : []),
      ]),
    ),
  ].sort((a, b) => a - b);
  if (!points.length) points.push(0);
  const base = run.inputAt || globalThis.performance.now();
  // A frame at the origin first, for what the page itself reads on its next frame. A message posted after
  // that frame's own arrives after it, so the painted frames are all in by then.
  for (const [a, { born }] of paused) a.currentTime = Math.max(0, from - born);
  await new Promise((done) =>
    globalThis.requestAnimationFrame(() => {
      const { port1, port2 } = run.channel;
      const read = port1.onmessage;
      port1.onmessage = (event) => {
        if (event.data !== 'step') return read(event);
        port1.onmessage = read;
        done();
      };
      port2.postMessage('step');
    }),
  );
  run.painted = run.held.flatMap((f) => (f.t > base ? [f.state] : []));
  run.stepped = [];
  let live = paused;
  for (const at of points) {
    const ended = live.filter((entry) => endOf(entry) <= at);
    live = live.filter((entry) => endOf(entry) > at);
    for (const [a, { born }] of live) a.currentTime = Math.max(0, from + at - born);
    for (const [a] of ended) a.finish();
    if (ended.length)
      await new Promise((done) =>
        globalThis.requestAnimationFrame(() => globalThis.setTimeout(done)),
      );
    run.frames.push(run.frame(base + at + 0.001));
    run.stepped.push(at);
  }
  for (const [a, { at }] of live) {
    a.currentTime = at;
    a.play();
  }
  run.paused.clear();
}

/**
 * Holds the motion the next click starts at its midpoint, however long the checks after it take, so they
 * run while it moves. Every animation running just after the click's own handlers is paused there.
 */
export const holdNextMotion = (page) =>
  page.evaluate(() => {
    const held = [];
    globalThis.__heldMotion = held;
    const hold = () => {
      for (const a of globalThis.document.getAnimations()) {
        if (a.playState !== 'running') continue;
        a.pause();
        a.currentTime = a.effect.getComputedTiming().endTime / 2;
        held.push(a);
      }
    };
    globalThis.addEventListener('click', hold, { once: true });
  });

/** Plays on what holdNextMotion held. */
export const releaseMotion = (page) =>
  page.evaluate(() => {
    for (const a of globalThis.__heldMotion) a.play();
  });

/** With step, plays the page's paused animations on in real time, as between two presses a person makes. */
export const playOn = (page) =>
  page.evaluate(() => {
    const run = globalThis.__layoutFrames;
    run.resume();
    run.armed = false;
  });

const fmt = (value) => value.map((n) => Math.round(n * 100) / 100).join(', ');
const same = (a, b, tolerance) => a.every((n, i) => Math.abs(n - b[i]) <= tolerance);
const after = ({ frames, inputAt }) => frames.filter((f) => f.t > inputAt);

/** Whether a run can count values between: a stepped run can in every engine, a painted one in Chrome only. */
export const counts = (run) => run.painted !== undefined || COUNTS_FRAMES;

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
  if (counts(run) && between.size < steps)
    problems.push(
      `it went from ${fmt(before.value)} to ${fmt(rest.value)} through ${between.size} values between, not ${steps}`,
    );
  const first = run.painted ? run.painted[0] : later[0].state;
  if (first !== rest.state)
    problems.push(`the first frame after the input shows state ${first}, not ${rest.state}`);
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
