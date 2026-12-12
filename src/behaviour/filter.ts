import type { Behaviour } from './behaviour';

const BAR = '.os-filter-bar';
const CHIP = '.os-filter-chip';
const REMOVE = '.os-filter-chip-remove';
const COUNT = '.os-filter-bar-count';
const SHEET = '.os-filter-bar-sheet';
const STOP =
  'button:not(:disabled), a[href], select:not(:disabled), [tabindex]:not([tabindex="-1"])';
const TYPING = 'input, select, textarea, [contenteditable]';
const MOVES = new Set(['ArrowLeft', 'ArrowRight', 'Home', 'End']);

/** The items of a bar: its children, with the children of its sheet in the sheet's place. */
const itemsOf = (bar: Element) =>
  [...bar.children].flatMap((item) => (item.matches(SHEET) ? [...item.children] : [item]));

/** Whether an element shows at this width. The Filter button and the sheet's head show only on a phone. */
const shown = (el: HTMLElement) => el.checkVisibility();

/** The first element in each item of a bar that takes focus. A chip is one item, as is each slot. */
function stops(bar: Element): HTMLElement[] {
  return itemsOf(bar).flatMap((item) => {
    const stop = item.matches(COUNT) ? null : item.matches(STOP) ? item : item.querySelector(STOP);
    return stop instanceof HTMLElement && shown(stop) ? [stop] : [];
  });
}

function itemOf(bar: Element, target: Element): Element | undefined {
  return itemsOf(bar).find((item) => item === target || item.contains(target));
}

/**
 * Arrow keys move focus between the items of a filter bar: each chip, the add action and the match
 * mode. Home and End go to the first and last. Tab still visits every segment of a chip.
 */
export function moveInBar(event: KeyboardEvent): void {
  const target = event.target;
  if (!(target instanceof Element) || event.defaultPrevented) return;
  if (!MOVES.has(event.key) || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
    return;
  const bar = target.closest(BAR);
  if (!bar || target.closest(TYPING) || target.getAttribute('aria-expanded') === 'true') return;
  const item = itemOf(bar, target);
  const all = stops(bar);
  const at = all.findIndex((stop) => item?.contains(stop));
  if (at < 0) return;
  const to = { Home: 0, End: all.length - 1, ArrowLeft: at - 1, ArrowRight: at + 1 }[event.key];
  event.preventDefault();
  all[Math.min(Math.max(to ?? at, 0), all.length - 1)]?.focus();
}

/** Moves focus to the item beside a chip, or the one before it, so removing the chip leaves focus in the bar. */
export function focusBeside(chip: Element): void {
  const bar = chip.closest(BAR);
  if (!bar) return;
  const all = stops(bar);
  const at = all.findIndex((stop) => chip.contains(stop));
  const beside = all[at + 1] ?? all[at - 1];
  if (beside && !chip.contains(beside)) beside.focus();
}

/** True for the Backspace and Delete keys with no modifier. */
export const isRemoveKey = (event: KeyboardEvent) =>
  (event.key === 'Backspace' || event.key === 'Delete') &&
  !event.altKey &&
  !event.ctrlKey &&
  !event.metaKey &&
  !event.shiftKey;

/**
 * Plain-HTML filter bars. Arrow keys move between chips. Backspace or Delete on a chip presses its remove
 * button. Pressing the remove button moves focus to the next chip and then removes the chip, unless the
 * page's own handler cancels the click.
 */
export const filter: Behaviour = {
  keydown(event) {
    moveInBar(event);
    const chip = event.target instanceof Element ? event.target.closest(CHIP) : null;
    if (!chip || event.defaultPrevented || !isRemoveKey(event)) return;
    const remove = chip.querySelector<HTMLElement>(REMOVE);
    if (!remove) return;
    event.preventDefault();
    remove.click();
  },
  click(event) {
    const remove = event.target instanceof Element ? event.target.closest(REMOVE) : null;
    const chip = remove?.closest(CHIP);
    if (!chip || event.defaultPrevented) return;
    focusBeside(chip);
    chip.remove();
  },
};
