import type { Behaviour } from './behaviour';
import { settleBar } from './fold';

const BARS = '.os-save-bar, .os-selection-bar, .os-banner';
/** Bars that sit in the flow and close their height as they leave. */
const GLIDES = '.os-banner';

/** True while the last input was a key, so a bar it shows or hides lands at once. */
let keyboard = false;
let watcher: MutationObserver | undefined;
const watched = new WeakSet<Element>();

/** Settles each bar whose hidden changed, once, from the keyboard flag as it stands. */
function settle(records: MutationRecord[]) {
  const was = new Map<HTMLElement, boolean>();
  for (const record of records) {
    const bar = record.target as HTMLElement;
    if (!was.has(bar)) was.set(bar, record.oldValue !== null);
  }
  for (const [bar, hidden] of was) {
    if (hidden !== bar.hidden) settleBar(bar, !keyboard, bar.matches(GLIDES));
  }
}

/** Watches the hidden attribute of every bar in the page not watched yet. */
export function watchBars() {
  for (const bar of document.querySelectorAll(BARS)) {
    if (watched.has(bar)) continue;
    watcher ??= new MutationObserver(settle);
    watcher.observe(bar, { attributeFilter: ['hidden'], attributeOldValue: true });
    watched.add(bar);
  }
}

/**
 * Plain-HTML bars move when the page sets or removes hidden on them, unless a key caused it. A pointer
 * press also watches bars added since the page loaded.
 */
export const bars: Behaviour = {
  pointerdown() {
    keyboard = false;
    watchBars();
  },
  keydown() {
    keyboard = true;
  },
  click(event) {
    if (event.detail === 0) keyboard = true;
  },
};
