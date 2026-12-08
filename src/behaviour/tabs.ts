import type { Behaviour } from './behaviour';

const TAB = '[role="tab"]';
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

function select(tab: HTMLElement) {
  for (const other of tabsOf(tab)) {
    const on = other === tab;
    other.setAttribute('aria-selected', String(on));
    other.tabIndex = on ? 0 : -1;
    const panel = document.getElementById(other.getAttribute('aria-controls') ?? '');
    if (panel) panel.hidden = !on;
  }
}

/**
 * Click selects a tab. Arrow keys, Home and End move focus and the tab stop with it. Enter and
 * Space then select. A disabled tab stays reachable by key and cannot be selected.
 */
export const tabs: Behaviour = {
  click(event) {
    const tab = tabOf(event.target);
    if (tab && !disabled(tab)) select(tab);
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
