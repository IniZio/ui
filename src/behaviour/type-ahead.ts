import { endsWord, typeAhead, type Word } from '../type-ahead';

/** The word one selection is typing. owner is the element that holds it, where a part keeps one slot for several. */
export type Typed = { word?: Word; owner?: Element };

/** Starts a new word when the slot's word was typed in another selection. */
export function claim(slot: Typed, owner: Element) {
  if (slot.owner !== owner) slot.word = undefined;
  slot.owner = owner;
}

/** What an item is called when a word is typed: data-text-value if it has one, else the text of its title. */
export function titleOf(item: Element, title: string): string {
  return item.getAttribute('data-text-value') ?? item.querySelector(title)?.textContent ?? '';
}

/** Marks that open a menu from the item, or a menu in the page that is open. */
const OPEN = '[data-popup-open], [aria-expanded="true"]';

const menuOpen = (item: Element) =>
  item.matches(OPEN) || document.querySelector('[role="menu"]:popover-open') !== null;

/**
 * A key typed on a focused item: the index of the item to move to, as a step. Undefined when type-ahead
 * has nothing to do with the key, so the caller goes on, and a step with to undefined when the key
 * is type-ahead's but no item matches. Escape, an arrow, Home and End end the word, and so does a menu being open.
 * items are the selectable items in order, item is the one with focus, and title selects an item's title text.
 */
export function typeInto(
  slot: Typed,
  event: KeyboardEvent,
  item: HTMLElement,
  items: () => readonly HTMLElement[],
  title: string,
): { to: number | undefined } | undefined {
  if (endsWord(event.key) || menuOpen(item)) {
    slot.word = undefined;
    return undefined;
  }
  const all = items();
  const step = typeAhead(
    slot.word,
    event,
    event.timeStamp,
    () => all.map((one) => titleOf(one, title)),
    all.indexOf(item),
  );
  if (!step) return undefined;
  slot.word = step.word;
  return { to: step.to };
}

/**
 * Types a key on the focused item and goes to the item it names. shown lists the selectable items in order
 * with the value each goes by, and visit is called with the value of the item to go to, never the focused one.
 * True when the key was type-ahead's, so the caller leaves it alone.
 */
export function typeOnto<T>(
  slot: Typed,
  event: KeyboardEvent,
  item: HTMLElement,
  shown: () => readonly (readonly [T, HTMLElement])[],
  title: string,
  visit: (to: T) => void,
): boolean {
  const found = typeInto(slot, event, item, () => shown().map(([, element]) => element), title);
  if (!found) return false;
  event.preventDefault();
  const to = found.to === undefined ? undefined : shown()[found.to];
  if (to && to[1] !== item) visit(to[0]);
  return true;
}
