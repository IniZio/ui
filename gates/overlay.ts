import { expect, test, type Locator, type Page } from '@playwright/test';
import { VIEWPORT } from './env.ts';

/** An element found by its ARIA role and accessible name, so one query fits both renderings. */
export type ByRole = { role: Parameters<Page['getByRole']>[0]; name?: string };

/** How the gates open an overlay before parity, axe and density measure it. */
export type OpenStep = { activate: ByRole; shows: ByRole };

export type Action =
  | { focus: ByRole }
  | { press: string }
  /** Rests the pointer on an element, on the page corner, or 24 px in from it, where corner surfaces such as the toast stack appear. */
  | { hover: ByRole | 'outside' | 'corner' }
  /** Waits, in ms, for a timer in the page. */
  | { wait: number }
  /** A click on the page corner, outside any centred popup. */
  | { click: 'outside' };

export type Expectation =
  | { focused: ByRole }
  /** Focus is on the element or inside it. */
  | { focusIn: ByRole }
  | { shown: ByRole }
  | { hidden: ByRole };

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
  else if ('hover' in action) {
    if (action.hover === 'outside') await page.mouse.move(VIEWPORT.width - 4, VIEWPORT.height - 4);
    else if (action.hover === 'corner') await page.mouse.move(VIEWPORT.width - 24, VIEWPORT.height - 24);
    else await find(page, action.hover).hover();
  } else if ('wait' in action) await page.waitForTimeout(action.wait);
  else await page.mouse.click(VIEWPORT.width - 4, VIEWPORT.height - 4);
}

async function check(page: Page, want: Expectation, label: string) {
  if ('focused' in want) return expect.soft(find(page, want.focused), label).toBeFocused();
  if ('shown' in want) return expect.soft(find(page, want.shown), label).toBeVisible();
  if ('hidden' in want) return expect.soft(find(page, want.hidden), label).toHaveCount(0);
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

declare global {
  interface Window {
    gatesToggles?: string[];
  }
}

const hold = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** What the page looked like when a row failed: focus, open popovers, toasts and the toggle history. */
async function pageState(page: Page) {
  return page.evaluate(() => {
    const describe = (el: Element | null) =>
      el ? `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''} "${el.getAttribute('aria-label') ?? el.textContent?.trim().slice(0, 40)}"` : 'none';
    return {
      at: Math.round(performance.now()),
      focus: describe(document.activeElement),
      open: [...document.querySelectorAll('[popover]')].map((p) => `${describe(p)} open=${p.matches(':popover-open')} hover=${p.matches(':hover')}`),
      toasts: [...document.querySelectorAll('.os-toast, [data-tone]')].map((t) => `${t.textContent?.trim().slice(0, 32)} hidden=${(t as HTMLElement).hidden} visible=${(t as HTMLElement).checkVisibility()}`),
      toggles: window.gatesToggles ?? [],
    };
  });
}

/** Runs every step in order, soft-asserting each, so one report names every failing step. */
export async function runKeyboard(page: Page, steps: readonly KeyStep[], rendering: string) {
  await page.evaluate(() => {
    const log: string[] = [];
    window.gatesToggles = log;
    document.addEventListener('toggle', (e) => log.push(`${Math.round(performance.now())} ${(e.target as Element).id} ${e instanceof ToggleEvent ? e.newState : ''} focus=${document.activeElement?.textContent?.trim().slice(0, 20) || document.activeElement?.getAttribute('aria-label')}`), true);
  });
  for (const step of steps) {
    if (STEP_DELAY > 0) await hold(STEP_DELAY);
    for (const action of step.do ?? []) await act(page, action);
    if (CHECK_DELAY > 0 && (!CHECK_DELAY_ROW || CHECK_DELAY_ROW === step.name)) await hold(CHECK_DELAY);
    const before = test.info().errors.length;
    const marked = await page.evaluate(() => Math.round(performance.now()));
    await check(page, step.expect, `${rendering}: ${step.name}`);
    if (test.info().errors.length > before) {
      const state = await pageState(page);
      console.log(`PAGE STATE ${rendering}: ${step.name} (check began at ${marked})\n${JSON.stringify(state, null, 1)}`);
    }
  }
}
