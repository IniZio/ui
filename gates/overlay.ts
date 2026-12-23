import { expect, test, type Locator, type Page } from '@playwright/test';

/** An element found by its ARIA role and accessible name, so one query fits both renderings. */
export type ByRole = {
  role: Parameters<Page['getByRole']>[0];
  name?: string;
  /** Only an element whose aria-expanded is this, such as a toggle that states it is open. */
  expanded?: boolean;
  /** Only an element whose aria-selected is this, such as a grid cell. */
  selected?: boolean;
};

/** How the gates open an overlay before parity, axe and density measure it. */
export type OpenStep = {
  activate: ByRole;
  shows: ByRole;
  /** Opens it by keyboard focus instead of a click, as a tooltip shows under a finger. */
  focus?: true;
};

export type Action =
  | { focus: ByRole }
  | { press: string }
  /** Types text into the focused element. A newline presses Enter. */
  | { type: string }
  /** Rests the pointer on an element, on the page corner, or 24 px in from it, where corner surfaces such as the toast stack appear. */
  | { hover: ByRole | 'outside' | 'corner' }
  /** Waits, in ms, for a timer in the page. */
  | { wait: number }
  /** A click on the page corner, outside any centred popup, or in the middle of an element. */
  | { click: 'outside' | ByRole }
  /** A finger tap at the top of the page, on the scrim above a bottom sheet. Needs a viewport with touch. */
  | { tap: 'scrim' }
  /** Scrolls the page until the element sits at the top of the window. */
  | { scrollTo: ByRole };

export type Expectation =
  | { focused: ByRole }
  /**
   * The overlay holding this button hid by its own timer. The page measures it: from the click that
   * opened it to the moment it hid, at least `after` ms plus the time the pointer or focus was
   * inside it. A runner that reaches the overlay late makes the row slower, never red.
   */
  | { timedOut: ByRole & { name: string }; after: number }
  /** Focus is on the element or inside it. */
  | { focusIn: ByRole }
  | { shown: ByRole }
  | { hidden: ByRole }
  /** The accessibility tree holds this many elements with the role, as a screen reader finds them. One under visibility: hidden is not among them. */
  | { exposed: ByRole; count: number }
  /** The element's height in px is at least min and at most max. */
  | { height: { of: ByRole; min?: number; max?: number } }
  /** The focus ring of the element, its outline and its outer box-shadow, lies whole inside the box of the nearest ancestor that clips it. */
  | { ringInside: ByRole }
  /** The page has seen this many submit events since the table began. The runner stops them from navigating. */
  | { submits: number }
  /** The element's top edge, in px from the top of the window, is at least min and at most max. */
  | { top: { of: ByRole; min?: number; max?: number } }
  /** The element's content is wider than the element and a finger can scroll it sideways. */
  | { scrollsX: ByRole }
  /** The page has seen this many clicks from a finger or a mouse reach the window since the table began. A click a scrim takes does not reach it. */
  | { pointerClicks: number }
  /** The page address carries this fragment, including the #. */
  | { hash: string };

/** One row of a keyboard table: actions in order, then one expected state. */
export type KeyStep = { name: string; do?: readonly Action[]; expect: Expectation };

export const find = (page: Page, q: ByRole): Locator => {
  const options: Parameters<Page['getByRole']>[1] = {};
  if (q.name !== undefined) Object.assign(options, { name: q.name, exact: true });
  if (q.expanded !== undefined) options.expanded = q.expanded;
  if (q.selected !== undefined) options.selected = q.selected;
  return page.getByRole(q.role, options);
};

/** Clicks the trigger, waits for the overlay, and parks the pointer so no hover state remains. */
export async function openOverlay(page: Page, step: OpenStep) {
  if (step.focus) await find(page, step.activate).focus();
  else await find(page, step.activate).click();
  await expect(find(page, step.shows)).toBeVisible();
  await page.mouse.move(0, 0);
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
}

/** The page's own viewport, so a corner is the corner at any width. */
function corner(page: Page, inset: number) {
  const size = page.viewportSize();
  if (!size) throw new Error('the page has no fixed viewport');
  return { x: size.width - inset, y: size.height - inset };
}

/** Rests the pointer on an element, on the page corner, or 24 px in from it. */
async function hover(page: Page, target: ByRole | 'outside' | 'corner') {
  if (target === 'outside' || target === 'corner') {
    const { x, y } = corner(page, target === 'outside' ? 4 : 24);
    await page.mouse.move(x, y);
  } else await find(page, target).hover();
}

async function act(page: Page, action: Action) {
  if ('focus' in action) await find(page, action.focus).focus();
  else if ('press' in action) await page.keyboard.press(action.press);
  else if ('type' in action) await page.keyboard.type(action.type);
  else if ('hover' in action) await hover(page, action.hover);
  else if ('wait' in action) await page.waitForTimeout(action.wait);
  else if ('tap' in action) await page.touchscreen.tap(corner(page, 4).x, 4);
  else if ('click' in action && action.click !== 'outside') await find(page, action.click).click();
  else if ('scrollTo' in action)
    await find(page, action.scrollTo).evaluate((el) =>
      el.scrollIntoView({ block: 'start', behavior: 'instant' }),
    );
  else {
    const { x, y } = corner(page, 4);
    await page.mouse.click(x, y);
  }
}

/** Whether the ring an element draws, as far out as its outline or an outer shadow reaches, stays inside its clipping ancestor. Runs in the page. */
function ringInsideClip(el: Element): boolean {
  const px = (value: string) => Number.parseFloat(value) || 0;
  const style = getComputedStyle(el);
  let reach = style.outlineStyle === 'none' ? 0 : px(style.outlineWidth) + px(style.outlineOffset);
  for (const layer of style.boxShadow.split(/,(?![^(]*\))/)) {
    if (layer.includes('inset')) continue;
    const [x = 0, y = 0, blur = 0, spread = 0] = (layer.match(/-?[\d.]+px/g) ?? []).map(px);
    reach = Math.max(reach, Math.max(Math.abs(x), Math.abs(y)) + blur + spread);
  }
  let clip = el.parentElement;
  while (
    clip &&
    getComputedStyle(clip).overflowX === 'visible' &&
    getComputedStyle(clip).overflowY === 'visible'
  ) {
    clip = clip.parentElement;
  }
  const box = el.getBoundingClientRect();
  const edge = clip
    ? {
        left: clip.getBoundingClientRect().left + clip.clientLeft,
        top: clip.getBoundingClientRect().top + clip.clientTop,
        right: clip.getBoundingClientRect().left + clip.clientLeft + clip.clientWidth,
        bottom: clip.getBoundingClientRect().top + clip.clientTop + clip.clientHeight,
      }
    : { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
  const slack = 0.01;
  return (
    box.left - reach >= edge.left - slack &&
    box.top - reach >= edge.top - slack &&
    box.right + reach <= edge.right + slack &&
    box.bottom + reach <= edge.bottom + slack
  );
}

/** An expectation about how an element sits in the box that clips it. */
export type Clipped = Extract<Expectation, { scrollsX: ByRole } | { ringInside: ByRole }>;
export const isClipped = (want: Expectation): want is Clipped =>
  'scrollsX' in want || 'ringInside' in want;

function checkClipped(page: Page, want: Clipped, label: string) {
  if ('ringInside' in want) {
    const inside = find(page, want.ringInside).evaluate(ringInsideClip);
    return expect.soft(inside, label).resolves.toBe(true);
  }
  const scrolls = find(page, want.scrollsX).evaluate(
    (el) =>
      el.scrollWidth > el.clientWidth &&
      ['auto', 'scroll'].includes(getComputedStyle(el).overflowX),
  );
  return expect.soft(scrolls, label).resolves.toBe(true);
}

/** An expectation that counts the elements a role query finds: none for hidden. */
export type Counted = Extract<Expectation, { hidden: ByRole } | { exposed: ByRole }>;
const isCounted = (want: Expectation): want is Counted => 'hidden' in want || 'exposed' in want;
const countOf = (want: Counted) =>
  'hidden' in want ? { of: want.hidden, count: 0 } : { of: want.exposed, count: want.count };

async function check(page: Page, want: Expectation, label: string) {
  if ('timedOut' in want) return checkTimer(page, want.timedOut.name, want.after, label);
  if ('focused' in want) return expect.soft(find(page, want.focused), label).toBeFocused();
  if ('shown' in want) return expect.soft(find(page, want.shown), label).toBeVisible();
  if (isCounted(want)) {
    const { of, count } = countOf(want);
    return expect.soft(find(page, of), label).toHaveCount(count);
  }
  if ('height' in want) {
    const { of, min = 0, max = 1e9 } = want.height;
    const fits = find(page, of).evaluate(
      (el, [lo, hi]) => {
        const height = el.getBoundingClientRect().height;
        return height >= (lo ?? 0) && height <= (hi ?? 1e9);
      },
      [min, max],
    );
    return expect.soft(fits, label).resolves.toBe(true);
  }
  if ('top' in want) {
    const { of, min = -1e9, max = 1e9 } = want.top;
    const fits = find(page, of).evaluate(
      (el, [lo, hi]) => {
        const top = el.getBoundingClientRect().top;
        return top >= (lo ?? -1e9) && top <= (hi ?? 1e9);
      },
      [min, max],
    );
    return expect.soft(fits, label).resolves.toBe(true);
  }
  if (isClipped(want)) return checkClipped(page, want, label);
  if ('pointerClicks' in want) {
    const count = () => page.evaluate(() => (window as ClickCount).__osPointerClicks ?? 0);
    return expect.soft.poll(count, { message: label }).toBe(want.pointerClicks);
  }
  if ('submits' in want) {
    const count = () => page.evaluate(() => (window as SubmitCount).__osSubmits ?? 0);
    return expect.soft.poll(count, { message: label }).toBe(want.submits);
  }
  if ('hash' in want) {
    return expect.soft
      .poll(() => page.evaluate(() => location.hash), { message: label })
      .toBe(want.hash);
  }
  const within = find(page, want.focusIn);
  await expect.soft
    .poll(() => within.evaluate((el) => el.contains(document.activeElement)), { message: label })
    .toBe(true);
}

/** GATES_STEP_DELAY=1500 holds the runner that many ms before each step, as a starved host does. */
const STEP_DELAY = Number(process.env.GATES_STEP_DELAY) || 0;

/** GATES_CHECK_DELAY=5200 holds the runner that many ms between a row's actions and its check, as a starved runner does while the page keeps running. GATES_CHECK_DELAY_ROW names the one row it holds; without it every row is held. */
const CHECK_DELAY = Number(process.env.GATES_CHECK_DELAY) || 0;
const CHECK_DELAY_ROW = process.env.GATES_CHECK_DELAY_ROW;

/** What the page saw of one timed overlay: when it opened and hid, and how long it was held. */
type TimerRecord = {
  opened?: number;
  hid?: number;
  held: number;
  shown: boolean;
  engaged: boolean;
  since: number;
};

declare global {
  interface Window {
    gatesToggles?: string[];
    gatesTimers?: Record<string, TimerRecord>;
  }
}

/** The page's clock and the timer's own may differ by this much when the hold starts and ends. */
const HOLD_TOLERANCE_MS = 50;

/** Records, in the page, each timed overlay the table names by one of its buttons. */
async function watchTimers(page: Page, names: readonly string[]) {
  if (names.length === 0) return;
  await page.evaluate((names) => {
    const records: Record<string, TimerRecord> = {};
    window.gatesTimers = records;
    let activated = performance.now();
    const named = (name: string) =>
      [...document.querySelectorAll('button')].find(
        (b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === name,
      );
    for (const name of names) records[name] = { held: 0, shown: false, engaged: false, since: 0 };
    let rereadFrame = 0;
    /** Reads one overlay; true while it is closed yet still shown, as it plays its exit. */
    const read = (name: string, now: number) => {
      const r = records[name]!;
      const button = named(name);
      const shown = button?.checkVisibility() ?? false;
      const stack = button?.closest('[popover], [role="region"]');
      const engaged =
        shown && !!stack && (stack.matches(':hover') || stack.contains(document.activeElement));
      if (r.engaged) r.held += now - r.since;
      if (shown && !r.shown) Object.assign(r, { opened: activated, hid: undefined, held: 0 });
      if (!shown && r.shown) r.hid = now;
      Object.assign(r, { shown, engaged, since: now });
      return shown && !!stack?.matches('[popover]:not(:popover-open)');
    };
    const update = () => {
      const now = performance.now();
      const leaving = names.filter((name) => read(name, now));
      if (leaving.length && !rereadFrame)
        rereadFrame = requestAnimationFrame(() => {
          rereadFrame = 0;
          update();
        });
    };
    document.addEventListener('click', () => (activated = performance.now()), true);
    for (const type of ['toggle', 'mouseover', 'mouseout', 'focusin', 'focusout']) {
      document.addEventListener(type, update, true);
    }
    new MutationObserver(update).observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
    });
  }, names);
}

async function checkTimer(page: Page, name: string, after: number, label: string) {
  await expect.soft(page.getByRole('button', { name, exact: true }), label).toHaveCount(0);
  await expect
    .poll(() => page.evaluate((n) => window.gatesTimers?.[n]?.hid, name), { message: label })
    .toBeDefined();
  const r = (await page.evaluate((n) => window.gatesTimers?.[n], name))!;
  const open = Math.round(r.hid! - r.opened!);
  const held = Math.round(r.held);
  expect
    .soft(open, `${label}: open ${open} ms, held ${held} ms, timer ${after} ms`)
    .toBeGreaterThanOrEqual(after + held - HOLD_TOLERANCE_MS);
}

const hold = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** What the page looked like when a row failed: focus, open popovers, toasts and the toggle history. */
async function pageState(page: Page) {
  return page.evaluate(() => {
    const describe = (el: Element | null) =>
      el
        ? `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''} "${el.getAttribute('aria-label') ?? el.textContent?.trim().slice(0, 40)}"`
        : 'none';
    return {
      at: Math.round(performance.now()),
      focus: describe(document.activeElement),
      open: [...document.querySelectorAll('[popover]')].map(
        (p) => `${describe(p)} open=${p.matches(':popover-open')} hover=${p.matches(':hover')}`,
      ),
      toasts: [...document.querySelectorAll('.os-toast, [data-tone]')].map(
        (t) =>
          `${t.textContent?.trim().slice(0, 32)} hidden=${(t as HTMLElement).hidden} visible=${(t as HTMLElement).checkVisibility()}`,
      ),
      toggles: window.gatesToggles ?? [],
      timers: window.gatesTimers ?? {},
    };
  });
}

type SubmitCount = Window & { __osSubmits?: number };
type ClickCount = Window & { __osPointerClicks?: number };

/** Counts clicks from a finger or a mouse (a keyboard click has no detail) that bubble up to the window. */
async function countPointerClicks(page: Page) {
  await page.evaluate(() => {
    const seen = window as ClickCount;
    seen.__osPointerClicks = 0;
    window.addEventListener('click', (event) => {
      if (event.detail > 0) seen.__osPointerClicks = (seen.__osPointerClicks ?? 0) + 1;
    });
  });
}

/** Counts submit events and stops them from navigating, so a form's Ctrl+Enter can be observed on a static page. */
async function countSubmits(page: Page) {
  await page.evaluate(() => {
    const seen = window as SubmitCount;
    seen.__osSubmits = 0;
    document.addEventListener(
      'submit',
      (event) => {
        event.preventDefault();
        seen.__osSubmits = (seen.__osSubmits ?? 0) + 1;
      },
      true,
    );
  });
}

/** Starts the page-side records a table's rows read: submits, popover toggles and timed overlays. */
async function watch(page: Page, steps: readonly KeyStep[]) {
  if (steps.some((step) => 'submits' in step.expect)) await countSubmits(page);
  if (steps.some((step) => 'pointerClicks' in step.expect)) await countPointerClicks(page);
  await page.evaluate(() => {
    const log: string[] = [];
    window.gatesToggles = log;
    document.addEventListener(
      'toggle',
      (e) =>
        log.push(
          `${Math.round(performance.now())} ${(e.target as Element).id} ${e instanceof ToggleEvent ? e.newState : ''} focus=${document.activeElement?.textContent?.trim().slice(0, 20) || document.activeElement?.getAttribute('aria-label')}`,
        ),
      true,
    );
  });
  await watchTimers(
    page,
    steps.flatMap((s) => ('timedOut' in s.expect ? [s.expect.timedOut.name] : [])),
  );
}

/** Runs every step in order, soft-asserting each, so one report names every failing step. */
export async function runKeyboard(page: Page, steps: readonly KeyStep[], rendering: string) {
  await watch(page, steps);
  for (const step of steps) {
    if (STEP_DELAY > 0) await hold(STEP_DELAY);
    for (const action of step.do ?? []) await act(page, action);
    if (CHECK_DELAY > 0 && (!CHECK_DELAY_ROW || CHECK_DELAY_ROW === step.name))
      await hold(CHECK_DELAY);
    const before = test.info().errors.length;
    const marked = await page.evaluate(() => Math.round(performance.now()));
    await check(page, step.expect, `${rendering}: ${step.name}`);
    if (test.info().errors.length > before) {
      const state = await pageState(page);
      console.log(
        `PAGE STATE ${rendering}: ${step.name} (check began at ${marked})\n${JSON.stringify(state, null, 1)}`,
      );
    }
  }
}
