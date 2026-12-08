import type { Behaviour } from './behaviour';

const MENU = '[role="menu"][popover]';
const ITEM = '[role="menuitem"]';

const itemsOf = (menu: Element) => [...menu.querySelectorAll<HTMLElement>(ITEM)];

const invokerOf = (menu: HTMLElement) =>
  menu.id ? document.querySelector<HTMLElement>(`[popovertarget="${CSS.escape(menu.id)}"]`) : null;

function menuOf(target: EventTarget | null): HTMLElement | null {
  return target instanceof Element ? target.closest<HTMLElement>(MENU) : null;
}

function close(menu: HTMLElement) {
  menu.hidePopover();
  invokerOf(menu)?.focus();
}

function step(menu: HTMLElement, from: Element, key: string): HTMLElement | undefined {
  const items = itemsOf(menu);
  const last = items.length - 1;
  const at = items.indexOf(from as HTMLElement);
  if (key === 'Home') return items[0];
  if (key === 'End') return items[last];
  if (key === 'ArrowDown') return items[at < 0 || at === last ? 0 : at + 1];
  if (key === 'ArrowUp') return items[at <= 0 ? last : at - 1];
  return undefined;
}

const LANDING = {
  Enter: 'first',
  ' ': 'first',
  ArrowDown: 'first',
  ArrowUp: 'last',
} as const;

function onTrigger(event: KeyboardEvent, trigger: HTMLButtonElement) {
  const menu = trigger.popoverTargetElement;
  const landing = event.key in LANDING ? LANDING[event.key as keyof typeof LANDING] : undefined;
  if (!landing || !(menu instanceof HTMLElement) || !menu.matches(MENU)) return;
  event.preventDefault();
  if (menu.matches(':popover-open')) {
    if (event.key === 'Enter' || event.key === ' ') menu.hidePopover();
    return;
  }
  menu.showPopover({ source: trigger });
  const items = itemsOf(menu);
  (landing === 'first' ? items[0] : items[items.length - 1])?.focus();
}

function onMenu(event: KeyboardEvent, menu: HTMLElement, target: Element) {
  if (event.key === 'Tab') {
    event.preventDefault();
    close(menu);
    return;
  }
  if ((event.key === 'Enter' || event.key === ' ') && target.matches(ITEM)) {
    event.preventDefault();
    (target as HTMLElement).click();
    return;
  }
  const next = step(menu, target, event.key);
  if (!next) return;
  event.preventDefault();
  next.focus();
}

/** A popover with role=menu: arrow keys, Home and End, Enter and Space, Tab, and focus on open and close. */
export const menu: Behaviour = {
  keydown(event) {
    const target = event.target;
    if (event.defaultPrevented || !(target instanceof Element)) return;
    const open = menuOf(target);
    if (open) onMenu(event, open, target);
    else if (target instanceof HTMLButtonElement) onTrigger(event, target);
  },
  toggle(event) {
    const menu = event.target;
    if (!(menu instanceof HTMLElement) || !menu.matches(MENU)) return;
    const opened = (event as ToggleEvent).newState === 'open';
    invokerOf(menu)?.setAttribute('aria-expanded', String(opened));
    if (!opened) return;
    if (!menu.contains(document.activeElement)) menu.focus();
  },
  click(event) {
    const item = event.target instanceof Element ? event.target.closest(ITEM) : null;
    const open = menuOf(item);
    if (!item || !open) return;
    if (item.getAttribute('aria-disabled') === 'true') {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    close(open);
  },
  mouseover(event) {
    const item = event.target instanceof Element ? event.target.closest<HTMLElement>(ITEM) : null;
    if (item && menuOf(item) && document.activeElement !== item) item.focus();
  },
};
