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

/** Every stepped sample shows the popup where it sat open, fading from 1 down to 0. */
export function placeProblems(run) {
  const openAt = run.frames[0].value.slice(0, 4);
  const shown = stepped(run).filter((f) => f.value);
  if (shown.length < 10) return ['only ' + shown.length + ' stepped samples show the popup'];
  const off = shown.find((f) => f.value.some((v, i) => i < 4 && Math.abs(v - openAt[i]) > NEAR));
  const fades = shown.map((f) => f.value[4]);
  const rises = fades.some((o, i) => i && o > fades[i - 1] + 0.001);
  return [
    ...(off ? ['a sample sits at ' + fmt(off.value.slice(0, 4)) + ', not ' + fmt(openAt)] : []),
    ...(fades[0] < 0.9 || fades.at(-1) > 0.1 || rises
      ? ['the opacity runs ' + fmt(fades) + ', not from 1 down to 0']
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

/** Problems with an exit: fades on the token, holds its box, flips its state first, leaves nothing. */
export async function exitProblems(page, part, act) {
  const tokens = await tokensOf(page, part.popup, [part.exit, '--os-ease-out']);
  const attributes = await attributesOf(page, part.popup);
  const run = await layoutFrames(page, {
    selector: part.popup,
    read: READ,
    state: STATE,
    act,
    plan: { popup: part.popup },
    step: true,
  });
  const timing = { end: tokens[part.exit], easing: tokens['--os-ease-out'] };
  return [
    ...timingProblems(run.plan, 'popup', 'opacity', timing),
    ...(part.scrim ? scrimProblems(run.plan, timing) : []),
    ...placeProblems(run),
    ...(await restProblems(page, part, attributes, run)),
  ];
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
