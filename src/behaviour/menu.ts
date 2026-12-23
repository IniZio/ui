import type { Behaviour } from './behaviour';
import { closingByPointer } from './exit';
import { isNarrow } from './sheet';

const MENU = '[role="menu"][popover]';
const ITEM = '[role^="menuitem"]';
const SUBMENU_TRIGGER = '[role="menuitem"][aria-haspopup="menu"]';
const CONTEXT_AREA = '[data-context-menu]';
const TYPEAHEAD_RESET = 500;

const itemsOf = (menu: Element) => [...menu.querySelectorAll<HTMLElement>(ITEM)];

/** The button with popovertarget, the item with aria-controls, or the area with data-context-menu, that opens a menu. */
const invokerOf = (menu: HTMLElement) => {
  if (!menu.id) return null;
  const id = CSS.escape(menu.id);
  return document.querySelector<HTMLElement>(
    `[popovertarget="${id}"], ${SUBMENU_TRIGGER}[aria-controls="${id}"], [data-context-menu="${id}"]`,
  );
};

function menuOf(target: EventTarget | null): HTMLElement | null {
  return target instanceof Element ? target.closest<HTMLElement>(MENU) : null;
}

const submenuOf = (trigger: Element) => {
  const sub = document.getElementById(trigger.getAttribute('aria-controls') ?? '');
  return sub?.matches(MENU) ? sub : null;
};

/** Closes one menu and returns focus to what opened it: the button, or the item of the menu beneath. */
function close(menu: HTMLElement) {
  menu.hidePopover();
  invokerOf(menu)?.focus();
}

/** Closes the whole chain, from a submenu up to the menu a button opened, and focuses that button. */
function closeAll(menu: HTMLElement) {
  let root = menu;
  for (let up = menuOf(invokerOf(root)); up; up = menuOf(invokerOf(root))) root = up;
  close(root);
}

function openSubmenu(trigger: HTMLElement, focusFirst: boolean) {
  const sub = submenuOf(trigger);
  if (!sub || sub.matches(':popover-open')) return;
  sub.showPopover({ source: trigger });
  if (focusFirst) itemsOf(sub)[0]?.focus();
}

/** Hides the submenus of this menu's items, except the one item named, as the pointer leaves them. */
function closeSubmenus(menu: HTMLElement, except?: Element) {
  for (const trigger of menu.querySelectorAll<HTMLElement>(SUBMENU_TRIGGER)) {
    const sub = trigger === except ? null : submenuOf(trigger);
    if (!sub) continue;
    closingByPointer(sub);
    sub.hidePopover();
  }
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

let typed = '';
let typedAt = -Infinity;

const isTyping = () => performance.now() - typedAt < TYPEAHEAD_RESET;
const isCharacter = (event: KeyboardEvent) =>
  event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey;

const labelOf = (item: HTMLElement) =>
  (item.querySelector('.os-menu-label') ?? item).textContent?.trim().toLowerCase() ?? '';

/** The next item whose label starts with the letters typed in the last half second. */
function typeahead(menu: HTMLElement, from: Element, key: string): HTMLElement | undefined {
  typed = isTyping() ? typed + key.toLowerCase() : key.toLowerCase();
  typedAt = performance.now();
  const items = itemsOf(menu);
  const at = items.indexOf(from as HTMLElement);
  const from0 = typed.length > 1 ? at : at + 1;
  const ordered = [...items.slice(from0), ...items.slice(0, from0)];
  return ordered.find((item) => labelOf(item).startsWith(typed));
}

/**
 * Keeps a context menu at the pointer inside the window, as Base UI's does: near the bottom edge it sits
 * above the pointer, and near the right edge to its left. It marks the side, so it slides from the pointer.
 */
function keepInWindow(menu: HTMLElement, x: number, y: number) {
  const box = menu.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  const above = y + box.height > clientHeight && y >= box.height;
  const before = x + box.width > clientWidth && x >= box.width;
  menu.style.top = `${above ? y - box.height : y}px`;
  menu.style.left = `${before ? x - box.width : x}px`;
  menu.dataset.side = above ? 'top' : 'bottom';
}

/** A checkbox item flips; a radio item selects itself and clears the others in its group. */
function choose(item: HTMLElement, menu: HTMLElement) {
  if (item.getAttribute('role') === 'menuitemcheckbox') {
    item.setAttribute('aria-checked', String(item.getAttribute('aria-checked') !== 'true'));
    return;
  }
  const group = item.closest('[role="group"]') ?? menu;
  for (const radio of group.querySelectorAll('[role="menuitemradio"]')) {
    radio.setAttribute('aria-checked', String(radio === item));
  }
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

/** ArrowRight, Enter and Space on a submenu item open it; ArrowLeft in a submenu closes it. */
function onSubmenuKey(event: KeyboardEvent, menu: HTMLElement, item: HTMLElement | null) {
  const opens = item?.matches(SUBMENU_TRIGGER) ?? false;
  const isOpenKey = event.key === 'ArrowRight' || event.key === 'Enter' || event.key === ' ';
  if (item && opens && isOpenKey) {
    event.preventDefault();
    openSubmenu(item, true);
    return true;
  }
  if (event.key === 'ArrowLeft' && invokerOf(menu)?.matches(SUBMENU_TRIGGER)) {
    event.preventDefault();
    close(menu);
    return true;
  }
  return false;
}

function onMenu(event: KeyboardEvent, menu: HTMLElement, target: Element) {
  if (event.key === 'Tab') {
    event.preventDefault();
    closeAll(menu);
    return;
  }
  const item = target.closest<HTMLElement>(ITEM);
  const typing = isCharacter(event) && (event.key !== ' ' || isTyping());
  if (!typing && onSubmenuKey(event, menu, item)) return;
  if (typing) {
    const match = typeahead(menu, target, event.key);
    event.preventDefault();
    match?.focus();
    return;
  }
  if ((event.key === 'Enter' || event.key === ' ') && item) {
    event.preventDefault();
    item.click();
    return;
  }
  const next = step(menu, target, event.key);
  if (!next) return;
  event.preventDefault();
  next.focus();
}

/**
 * A popover with role=menu: arrow keys, Home and End, typeahead, Enter and Space, Tab, and focus on
 * open and close. An item with aria-haspopup="menu" and aria-controls opens a second menu popover
 * beside it: ArrowRight, Enter, Space and hover open it, ArrowLeft and Escape close it. Checkbox and
 * radio items keep the menu open. On a phone a submenu is a second sheet, and hover does not open or close it.
 */
export const menu: Behaviour = {
  contextmenu(event) {
    const area = event.target instanceof Element ? event.target.closest(CONTEXT_AREA) : null;
    const open = document.getElementById(area?.getAttribute('data-context-menu') ?? '');
    if (!open?.matches(MENU)) return;
    event.preventDefault();
    if (open.matches(':popover-open')) open.hidePopover();
    const at = isNarrow()
      ? { left: '', top: '' }
      : {
          left: `${event.clientX}px`,
          top: `${event.clientY}px`,
        };
    Object.assign(open.style, at, { margin: isNarrow() ? '' : '0' });
    open.showPopover();
    if (!isNarrow()) keepInWindow(open, event.clientX, event.clientY);
    open.focus();
  },
  keydown(event) {
    const target = event.target;
    if (event.defaultPrevented || !(target instanceof Element)) return;
    const open = menuOf(target);
    if (open) onMenu(event, open, target);
    else if (target instanceof HTMLButtonElement) onTrigger(event, target);
  },
  beforetoggle(event) {
    const menu = event.target;
    if (!(menu instanceof HTMLElement) || !menu.matches(MENU) || event.newState !== 'closed')
      return;
    const invoker = invokerOf(menu);
    if (!invoker?.matches(CONTEXT_AREA)) invoker?.setAttribute('aria-expanded', 'false');
  },
  toggle(event) {
    const menu = event.target;
    if (!(menu instanceof HTMLElement) || !menu.matches(MENU)) return;
    const opened = (event as ToggleEvent).newState === 'open';
    const invoker = invokerOf(menu);
    const context = invoker?.matches(CONTEXT_AREA) ?? false;
    if (!context) invoker?.setAttribute('aria-expanded', String(opened));
    const submenu = menu.hasAttribute('data-submenu');
    if (!opened && (submenu || context)) {
      const active = document.activeElement;
      if (!active || active === document.body || menu.contains(active)) invoker?.focus();
    }
    if (!opened || submenu) return;
    if (menu.matches(':popover-open') && !menuOf(document.activeElement)) menu.focus();
  },
  click(event) {
    const item = event.target instanceof Element ? event.target.closest<HTMLElement>(ITEM) : null;
    const open = menuOf(item);
    if (!item || !open) return;
    if (item.getAttribute('aria-disabled') === 'true') {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    if (item.matches(SUBMENU_TRIGGER)) openSubmenu(item, false);
    else if (item.matches('[role="menuitemcheckbox"], [role="menuitemradio"]')) choose(item, open);
    else closeAll(open);
  },
  mouseover(event) {
    const item = event.target instanceof Element ? event.target.closest<HTMLElement>(ITEM) : null;
    const open = menuOf(item);
    if (!item || !open) return;
    if (document.activeElement !== item) item.focus();
    if (isNarrow()) return;
    closeSubmenus(open, item);
    if (item.matches(SUBMENU_TRIGGER) && item.getAttribute('aria-disabled') !== 'true') {
      openSubmenu(item, false);
    }
  },
};
