import type { Behaviour } from './behaviour';

const TAB = '[role="tab"]';
/** A label over a radio, the tab of a form's segmented well. */
const RADIO_TAB = '.os-tabs-tab:has(> input[type="radio"])';
const MOVES = new Set(['ArrowLeft', 'ArrowRight', 'Home', 'End']);

const tabOf = (target: EventTarget | null) =>
  target instanceof Element ? target.closest<HTMLElement>(TAB) : null;

const disabled = (tab: Element) => tab.getAttribute('aria-disabled') === 'true';

function tabsOf(tab: HTMLElement): HTMLElement[] {
  const list = tab.closest('[role="tablist"]');
  if (!list) return [];
  return [...list.querySelectorAll<HTMLElement>(TAB)].filter(
    (other) => other.closest('[role="tablist"]') === list,
  );
}

function rove(tab: HTMLElement) {
  for (const other of tabsOf(tab)) other.tabIndex = other === tab ? 0 : -1;
}

/** A CSS time's unit, in ms. */
const UNIT = { ms: 1, s: 1000 };
const TIME = /^([\d.]+)(ms|s)$/;

/** A CSS time such as 150ms, in ms. */
function millis(time: string): number {
  const [, n, unit] = TIME.exec(time.trim()) ?? [];
  return unit ? Number(n) * UNIT[unit as keyof typeof UNIT] : 0;
}

/**
 * Slides the fill the selected tab draws on its ::after from the tab it left to the tab it is on, after a
 * pointer press: when the part is marked data-moves and motion is not reduced. The time and curve are the
 * Tabs tokens. The animation has no fill mode, so nothing stays on the element, and nothing waits for it.
 */
export function slideFill(from: Element | null, to: Element | null) {
  if (!from || !to || from === to || !to.closest('[data-moves]')) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const tokens = getComputedStyle(to);
  const duration = millis(tokens.getPropertyValue('--os-dur-tabs'));
  const easing = tokens.getPropertyValue('--os-ease').trim();
  if (!duration || !easing) return;
  // A tab a press still scales is a stacking context, whose ::after would slide over the labels it passes.
  for (const run of to.getAnimations()) {
    if (run instanceof CSSTransition && run.transitionProperty === 'transform') run.finish();
  }
  const was = from.getBoundingClientRect();
  const now = to.getBoundingClientRect();
  to.animate(
    [
      { left: `${was.left - now.left}px`, right: `${now.right - was.right}px` },
      { left: '0px', right: '0px' },
    ],
    { duration, easing, pseudoElement: '::after' },
  );
}

function select(tab: HTMLElement) {
  const all = tabsOf(tab);
  const was = all.find((other) => other.getAttribute('aria-selected') === 'true') ?? null;
  for (const other of all) {
    const on = other === tab;
    other.setAttribute('aria-selected', String(on));
    other.tabIndex = on ? 0 : -1;
    const panel = document.getElementById(other.getAttribute('aria-controls') ?? '');
    if (panel) panel.hidden = !on;
  }
  slideFill(was, tab);
}

const radioTabOf = (target: EventTarget | null) =>
  target instanceof Element ? target.closest(RADIO_TAB) : null;

/** The label that was checked when a press began, read before the browser moves the check. */
let checked: Element | null = null;

/**
 * Click selects a tab. Arrow keys, Home and End move focus and the tab stop with it. Enter and
 * Space then select. A disabled tab stays reachable by key and cannot be selected.
 */
export const tabs: Behaviour = {
  pointerdown(event) {
    checked =
      radioTabOf(event.target)?.parentElement?.querySelector(
        `:scope > ${RADIO_TAB}:has(> :checked)`,
      ) ?? null;
  },
  click(event) {
    const tab = tabOf(event.target);
    if (tab && !disabled(tab)) select(tab);
    // The first click of a press, on the label or its radio, slides the thumb; the radio's own click follows.
    const label = radioTabOf(event.target);
    if (label && label !== checked) {
      slideFill(checked, label);
      checked = null;
    }
  },
  keydown(event) {
    const tab = tabOf(event.target);
    if (!tab || !MOVES.has(event.key) || event.defaultPrevented) return;
    const all = tabsOf(tab);
    const at = all.indexOf(tab);
    const last = all.length - 1;
    const to = { Home: 0, End: last, ArrowLeft: at - 1, ArrowRight: at + 1 }[event.key] ?? at;
    event.preventDefault();
    const next = all.at(to % all.length);
    if (!next) return;
    next.focus();
    rove(next);
  },
};
