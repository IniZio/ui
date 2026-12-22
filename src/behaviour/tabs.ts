import type { Behaviour } from './behaviour';
import { LAYOUT } from './motion';

const TAB = '[role="tab"]';
const INDICATOR = '.os-tabs-indicator';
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

/**
 * Puts a list's fill on its selected tab, as laid out: the tab's press scale is undone about its centre.
 * The fill stays hidden while no tab is selected, and until this runs, so the tab paints its own fill.
 */
function place(list: Element) {
  const fill = list.querySelector<HTMLElement>(`:scope > ${INDICATOR}`);
  const tab = list.querySelector<HTMLElement>(':scope > [aria-selected="true"]');
  if (!fill) return;
  fill.hidden = !tab;
  if (!tab) return;
  const box = tab.getBoundingClientRect();
  const at = list.getBoundingClientRect();
  const width = Number.parseFloat(getComputedStyle(tab).width);
  const height = Number.parseFloat(getComputedStyle(tab).height);
  const x = box.left + box.width / 2 - at.left + list.scrollLeft - list.clientLeft - width / 2;
  const y = box.top + box.height / 2 - at.top + list.scrollTop - list.clientTop - height / 2;
  fill.style.setProperty('--os-tab-left', `${x}px`);
  fill.style.setProperty('--os-tab-top', `${y}px`);
  fill.style.setProperty('--os-tab-width', `${width}px`);
  fill.style.setProperty('--os-tab-height', `${height}px`);
}

/** Places every list's fill now, again when a tab or the list changes size, and when the selection changes. */
export function watchTabs() {
  const fills = document.querySelectorAll(INDICATOR);
  if (!fills.length) return;
  const sizes = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      const list = target.closest('[role="tablist"]');
      list?.closest(LAYOUT)?.removeAttribute('data-moves');
      if (list) place(list);
    }
  });
  const selection = new MutationObserver((records) => {
    for (const list of new Set(
      records.map((r) => (r.target as Element).closest('[role="tablist"]')),
    )) {
      if (list) place(list);
    }
  });
  for (const fill of fills) {
    const list = fill.parentElement;
    if (!list) continue;
    place(list);
    sizes.observe(list);
    for (const tab of list.querySelectorAll(`:scope > ${TAB}`)) sizes.observe(tab);
    selection.observe(list, { subtree: true, attributeFilter: ['aria-selected'] });
  }
}

function select(tab: HTMLElement) {
  for (const other of tabsOf(tab)) {
    const on = other === tab;
    other.setAttribute('aria-selected', String(on));
    other.tabIndex = on ? 0 : -1;
    const panel = document.getElementById(other.getAttribute('aria-controls') ?? '');
    if (panel) panel.hidden = !on;
  }
  const list = tab.closest('[role="tablist"]');
  if (list) place(list);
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
