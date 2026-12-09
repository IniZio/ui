import { expect, type Locator, type Page } from '@playwright/test';
import { VIEWPORT } from './env.ts';

/** An element found by its ARIA role and accessible name, so one query fits both renderings. */
export type ByRole = { role: Parameters<Page['getByRole']>[0]; name?: string };

/** How the gates open an overlay before parity, axe and density measure it. */
export type OpenStep = { activate: ByRole; shows: ByRole };

export type Action =
  | { focus: ByRole }
  | { press: string }
  /** Types text into the focused element. A newline presses Enter. */
  | { type: string }
  /** Rests the pointer on an element, or moves it to the page corner. */
  | { hover: ByRole | 'outside' }
  /** Waits, in ms, for a timer in the page. */
  | { wait: number }
  /** A click on the page corner, outside any centred popup. */
  | { click: 'outside' };

export type Expectation =
  | { focused: ByRole }
  /** Focus is on the element or inside it. */
  | { focusIn: ByRole }
  | { shown: ByRole }
  | { hidden: ByRole }
  /** The element's height in px is at least min and at most max. */
  | { height: { of: ByRole; min?: number; max?: number } }
  /** The page has seen this many submit events since the table began. The runner stops them from navigating. */
  | { submits: number }
  /** The page address carries this fragment, including the #. */
  | { hash: string };

/** One row of a keyboard table: actions in order, then one expected state. */
export type KeyStep = { name: string; do?: readonly Action[]; expect: Expectation };

const find = (page: Page, q: ByRole): Locator =>
  page.getByRole(q.role, q.name === undefined ? {} : { name: q.name, exact: true });

/** Clicks the trigger, waits for the overlay, and parks the pointer so no hover state remains. */
export async function openOverlay(page: Page, step: OpenStep) {
  await find(page, step.activate).click();
  await expect(find(page, step.shows)).toBeVisible();
  await page.mouse.move(0, 0);
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
}

async function act(page: Page, action: Action) {
  if ('focus' in action) await find(page, action.focus).focus();
  else if ('press' in action) await page.keyboard.press(action.press);
  else if ('type' in action) await page.keyboard.type(action.type);
  else if ('hover' in action) {
    if (action.hover === 'outside') await page.mouse.move(VIEWPORT.width - 4, VIEWPORT.height - 4);
    else await find(page, action.hover).hover();
  } else if ('wait' in action) await page.waitForTimeout(action.wait);
  else await page.mouse.click(VIEWPORT.width - 4, VIEWPORT.height - 4);
}

async function check(page: Page, want: Expectation, label: string) {
  if ('focused' in want) return expect.soft(find(page, want.focused), label).toBeFocused();
  if ('shown' in want) return expect.soft(find(page, want.shown), label).toBeVisible();
  if ('hidden' in want) return expect.soft(find(page, want.hidden), label).toHaveCount(0);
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

type SubmitCount = Window & { __osSubmits?: number };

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

/** Runs every step in order, soft-asserting each, so one report names every failing step. */
export async function runKeyboard(page: Page, steps: readonly KeyStep[], rendering: string) {
  if (steps.some((step) => 'submits' in step.expect)) await countSubmits(page);
  for (const step of steps) {
    if (STEP_DELAY > 0) await new Promise((done) => setTimeout(done, STEP_DELAY));
    for (const action of step.do ?? []) await act(page, action);
    await check(page, step.expect, `${rendering}: ${step.name}`);
  }
}
