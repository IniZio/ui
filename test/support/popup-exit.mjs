import { readFile } from 'node:fs/promises';
import { URL } from 'node:url';
import { layoutFrames, stillProblems, timingProblems } from './layout-frames.mjs';
import { open } from './styled-page.mjs';

// What the popup exit rows share: a page with a part's plain HTML and os.js, the pointer presses, and the
// problems an exit or a close at once can have, each read by time from paused animations.

const script = await readFile(new URL(import.meta.resolve('@iniz/ui/os.js')), 'utf8');
const fixture = (name) =>
  readFile(new URL('../../src/components/' + name + '/' + name + '.html', import.meta.url), 'utf8');

export const OUTSIDE = [1200, 860];
const NEAR = 0.5;

/** The layout box, taken back through the popup's transform, and its opacity; null while it is not shown. */
export const READ = (el) => {
  const cs = globalThis.getComputedStyle(el);
  if (cs.display === 'none') return null;
  const r = el.getBoundingClientRect();
  const m = new globalThis.DOMMatrix(cs.transform === 'none' ? undefined : cs.transform);
  const [ox, oy] = cs.transformOrigin.split(' ').map(parseFloat);
  return [
    r.left - ox + m.a * ox - m.e,
    r.top - oy + m.d * oy - m.f,
    el.offsetWidth,
    el.offsetHeight,
    Number(cs.opacity),
  ];
};

export const STATE = (el) => {
  const shown = el.matches(':popover-open') || el.open === true;
  const id = globalThis.CSS.escape(el.id);
  const trigger = globalThis.document.querySelector('[popovertarget="' + id + '"]');
  return (shown ? 'open' : 'closed') + ' ' + (trigger?.getAttribute('aria-expanded') ?? '');
};

export async function pageWith(
  browser,
  names,
  { reducedMotion = 'no-preference', places = {}, width } = {},
) {
  const html = (await Promise.all(names.map(fixture))).join('');
  const page = await open(browser, html, { reducedMotion, ...(width && { width }) });
  await page.addScriptTag({ content: script });
  for (const [selector, spot] of Object.entries(places)) {
    await page.locator(selector).evaluate((el, at) => {
      el.style.setProperty('position', 'fixed');
      for (const [k, v] of Object.entries(at)) el.style.setProperty(k, v);
    }, spot);
  }
  return page;
}

export const press = (page, selector) => async () => {
  const box = await page.locator(selector).first().boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
};
export const pressAt =
  (page, [x, y]) =>
  () =>
    page.mouse.click(x, y);

/** Opens the part with a press and lets its entrance finish, read from its own clock. */
export async function opened(page, part) {
  await press(page, part.trigger)();
  await page.locator(part.popup).waitFor();
  await page.waitForFunction(
    (sel) => globalThis.document.querySelector(sel).getAnimations({ subtree: true }).length === 0,
    part.popup,
  );
}

export const tokensOf = (page, sel, names) =>
  page.locator(sel).evaluate(
    (el, list) =>
      Object.fromEntries(
        list.map((n) => {
          const v = globalThis.getComputedStyle(el).getPropertyValue(n).trim();
          return [n, /m?s$/.test(v) ? parseFloat(v) * (v.endsWith('ms') ? 1 : 1000) : v];
        }),
      ),
    names,
  );

export const restOf = (page, sel) =>
  page.locator(sel).evaluate((el) => ({
    style: el.getAttribute('style'),
    animations: el.getAnimations({ subtree: true }).length,
    attributes: [...el.attributes].map((a) => a.name + '=' + a.value).sort(),
  }));

export const attributesOf = (page, sel) =>
  page.locator(sel).evaluate((el) => [...el.attributes].map((a) => a.name + '=' + a.value).sort());

export const stepped = (run) => run.frames.filter((f) => f.t > run.inputAt);
export const fmt = (v) => v.map((n) => Math.round(n * 100) / 100).join(', ');

/** The scrim fades with the dialog: its ::backdrop, or a stand-in the dialog draws. */
export function scrimProblems(plan, timing) {
  const backdrop = timingProblems(plan, 'popup', 'opacity', { ...timing, pseudo: '::backdrop' });
  const standIn = timingProblems(plan, 'popup', 'boxShadow', timing);
  return backdrop.length && standIn.length
    ? ['the scrim does not fade: ' + backdrop.join('; ')]
    : [];
}

/** Every stepped sample shows the popup where it sat open, fading from 1 down to 0, or holding 1 when it only slides. */
export function placeProblems(run, { fades = true } = {}) {
  const openAt = run.frames[0].value.slice(0, 4);
  const shown = stepped(run).filter((f) => f.value);
  if (shown.length < 10) return ['only ' + shown.length + ' stepped samples show the popup'];
  const off = shown.find((f) => f.value.some((v, i) => i < 4 && Math.abs(v - openAt[i]) > NEAR));
  const opacities = shown.map((f) => f.value[4]);
  const rises = opacities.some((o, i) => i && o > opacities[i - 1] + 0.001);
  return [
    ...(off ? ['a sample sits at ' + fmt(off.value.slice(0, 4)) + ', not ' + fmt(openAt)] : []),
    ...(fades
      ? opacities[0] < 0.9 || opacities.at(-1) > 0.1 || rises
        ? ['the opacity runs ' + fmt(opacities) + ', not from 1 down to 0']
        : []
      : opacities.some((o) => o < 0.99)
        ? ['the opacity runs ' + fmt(opacities) + ', not held at 1 while it slides']
        : []),
  ];
}

/** The state is closed on every sample after the input, and at rest it keeps no style, motion or attribute it did not have open. */
export async function restProblems(page, part, attributes, run) {
  const closed = await page.locator(part.popup).evaluate(STATE);
  const flipped = [...(run.painted ?? []), ...stepped(run).map((f) => f.state)];
  const other = flipped.find((s) => s !== closed);
  const rest = await restOf(page, part.popup);
  const kept = rest.attributes.filter((a) => !attributes.includes(a));
  const style = attributes.find((a) => a.startsWith('style='))?.slice(6) ?? null;
  return [
    ...(closed.startsWith('closed') ? [] : ['it rests in state ' + closed]),
    ...(other ? ['a sample after the input shows state ' + other] : []),
    ...(rest.style === style ? [] : ['it keeps style="' + rest.style + '"']),
    ...(rest.animations ? [rest.animations + ' animations still run'] : []),
    ...(kept.length ? ['it keeps ' + kept.join(' ')] : []),
  ];
}

/**
 * Problems with an exit: fades on the token, holds its box, flips its state first, leaves nothing. Under
 * reduced motion every part fades and nothing moves. inputs names more events that count as the input.
 */
export async function exitProblems(page, part, act, { inputs, reduced = false } = {}) {
  if (reduced) part = { ...part, fades: true };
  const tokens = await tokensOf(page, part.popup, [part.exit, '--os-ease-out']);
  const attributes = await attributesOf(page, part.popup);
  const run = await layoutFrames(page, {
    selector: part.popup,
    read: READ,
    state: STATE,
    act,
    plan: { popup: part.popup },
    step: true,
    inputs,
  });
  const timing = { end: tokens[part.exit], easing: tokens['--os-ease-out'] };
  return [
    ...(reduced ? stillProblems(run.plan, { fades: true }) : []),
    ...timingProblems(run.plan, 'popup', part.fades === false ? 'transform' : 'opacity', timing),
    ...(part.scrim ? scrimProblems(run.plan, timing) : []),
    ...placeProblems(run, part),
    ...(await restProblems(page, part, attributes, run)),
  ];
}

/**
 * What a part's CSS exit ended at in Chrome before os.js ran it: opacity, then the transform's x scale, y
 * scale, x shift and y shift. A side sheet only slides; a card, a tooltip and a menu fade as well.
 */
const before = (el, kind) => {
  const cs = globalThis.getComputedStyle(el);
  const token = (name) => parseFloat(cs.getPropertyValue(name));
  const dir = cs.direction === 'rtl' ? -1 : 1;
  return {
    'slides off its edge': [1, 1, 1, dir * el.offsetWidth, 0],
    'shrinks to 0.96': [0, 0.96, 0.96, 0, 0],
    'shrinks to 0.97': [0, 0.97, 0.97, 0, 0],
    'slides 4px off its trigger': [0, 1, 1, token('--os-slide-x'), token('--os-slide-y')],
    'rises the sheet distance': [0, 1, 1, 0, token('--os-sheet-rise')],
  }[kind];
};

/** Problems with the pose an exit ends at, read from the exit animation set to its last instant. */
export async function poseProblems(page, part, act) {
  // The exit is paused as it starts: read later, a 120ms exit can have ended and gone.
  await page.locator(part.popup).evaluate((el) => {
    el.addEventListener('beforetoggle', (event) => {
      if (event.newState !== 'closed') return;
      for (const run of el.getAnimations()) if (run.id === 'os-exit') run.pause();
    });
  });
  await act();
  const read = await page.locator(part.popup).evaluate(
    (el, [kind, source]) => {
      const run = el.getAnimations().find((r) => r.id === 'os-exit');
      if (!run) return null;
      run.pause();
      run.currentTime = run.effect.getComputedTiming().duration - 0.001;
      const cs = globalThis.getComputedStyle(el);
      const m = new globalThis.DOMMatrix(cs.transform === 'none' ? undefined : cs.transform);
      const want = (0, eval)('(' + source + ')')(el, kind);
      return { got: [Number(cs.opacity), m.a, m.d, m.e, m.f], want };
    },
    [part.pose, before.toString()],
  );
  if (!read) return ['no exit runs after the input'];
  const off = read.got.some((v, i) => Math.abs(v - read.want[i]) > (i < 3 ? 0.01 : 0.5));
  return off
    ? [
        'it ends at opacity ' +
          fmt(read.got.slice(0, 1)) +
          ' and scale x, y, shift x, y ' +
          fmt(read.got.slice(1)) +
          '; before, it ' +
          part.pose +
          ': ' +
          fmt(read.want),
      ]
    : [];
}

/** Problems with a close that must land at once: no sample shows it, nothing runs on it. */
export async function atOnceProblems(page, part, act) {
  const run = await layoutFrames(page, {
    selector: part.popup,
    read: READ,
    state: STATE,
    act,
    plan: { popup: part.popup },
    step: true,
  });
  const problems = stillProblems(run.plan, { fades: false });
  const shown = run.frames.filter((f) => f.state.startsWith('closed'));
  if (shown.length)
    problems.push(
      shown.length + ' samples after the input still show it, at ' + fmt(shown[0].value),
    );
  return problems;
}
