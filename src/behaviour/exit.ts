import type { Behaviour } from './behaviour';
import { ms } from './fold';
import { isNarrow } from './sheet';

const POP =
  ':is(.os-menu-popup, .os-popover-popup, .os-search-select-popup, .os-tooltip-popup)[popover]';
const TIP = '.os-tooltip-popup';
const MODAL = 'dialog:is(.os-dialog-popup, .os-sheet-popup)';
const EXIT = 'os-exit';
const ENTER = 'os-enter';

/** Where each open popup rests, read at a pointer press: WebKit has dropped a popover's anchor by beforetoggle. */
let pressed = new Map<HTMLElement, DOMRect>();
/** Forgets the press once its task ends, so a later close by product code leaves at once. */
let forget: ReturnType<typeof setTimeout> | undefined;

/** The layout box, without the transform an entrance still runs. */
function restingBox(el: HTMLElement) {
  const box = el.getBoundingClientRect();
  const style = getComputedStyle(el);
  if (style.transform === 'none') return box;
  const m = new DOMMatrix(style.transform);
  const [ox = 0, oy = 0] = style.transformOrigin.split(' ').map(parseFloat);
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  return new DOMRect(box.left - ox + m.a * ox - m.e, box.top - oy + m.d * oy - m.f, w, h);
}

/** A closed popup lays out against its containing block, which any of these on an ancestor makes other than the window. */
const capturesFixed = (s: CSSStyleDeclaration) =>
  s.transform !== 'none' ||
  s.translate !== 'none' ||
  s.scale !== 'none' ||
  s.rotate !== 'none' ||
  s.perspective !== 'none' ||
  s.filter !== 'none' ||
  (s.backdropFilter || 'none') !== 'none' ||
  /paint|layout|strict|content/.test(s.contain) ||
  /transform|filter|perspective/.test(s.willChange) ||
  s.containerType !== 'normal';

const readClosedStyle = (el: HTMLElement) => el.getBoundingClientRect();

const homeIsWindow = (el: HTMLElement) => {
  for (let at = el.parentElement; at; at = at.parentElement) {
    if (capturesFixed(getComputedStyle(at))) return false;
  }
  return true;
};

/** Holds --os-fold, which the closed rule's display reads, and a popover's box, lost with its anchor. */
function holdOf(style: CSSStyleDeclaration, box: DOMRect | undefined) {
  const hold = { '--os-fold': style.display };
  if (!box) return hold;
  return {
    ...hold,
    position: 'fixed',
    inset: 'auto',
    top: `${box.top}px`,
    left: `${box.left}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
    margin: '0px',
    boxSizing: 'border-box',
  };
}

/** A dialog's or a phone sheet's ::backdrop goes as it closes, so the popup draws the scrim as a spread shadow and fades that. */
function scrimOf(style: CSSStyleDeclaration, tint: string) {
  const own = style.boxShadow === 'none' ? '' : `${style.boxShadow}, `;
  return { boxShadow: `${own}0 0 0 100vmax ${tint}` };
}

/** Fades a popup a pointer press closed to its closed pose, where it sat, under reduced motion too. Anything else closes at once. */
function leave(el: HTMLElement) {
  const modal = el.matches(MODAL);
  const box = pressed.get(el);
  pressed.delete(el);
  if (!box || el.hasAttribute('data-instant') || !homeIsWindow(el)) return;
  // A submenu on a phone is a second sheet over the first one's scrim.
  const scrimmed = modal || (isNarrow() && !el.hasAttribute('data-submenu'));
  const style = getComputedStyle(el);
  const hold = holdOf(style, modal ? undefined : box);
  const from = { ...hold, opacity: style.opacity, transform: style.transform };
  const to = {
    ...hold,
    opacity: style.getPropertyValue('--os-exit-opacity').trim() || 0,
    transform: style.getPropertyValue('--os-exit-transform') || 'none',
  };
  const scrim = style.getPropertyValue('--os-scrim');
  const frames = scrimmed
    ? [
        { ...from, ...scrimOf(style, scrim) },
        { ...to, ...scrimOf(style, 'transparent') },
      ]
    : [from, to];
  const token = modal
    ? '--os-dur-modal-exit'
    : el.matches(TIP)
      ? '--os-dur-tip-exit'
      : '--os-dur-pop-exit';
  const duration = ms(style.getPropertyValue(token));
  const easing = style.getPropertyValue('--os-ease-out').trim() || 'ease-out';
  el.animate(
    frames.map((frame) => ({ ...frame, easing })),
    { id: EXIT, duration },
  );
}

/**
 * Fades a popup a pointer opened in from its closed pose, through var() so it follows the side os.js marks. Not
 * @starting-style, which WebKit replays on a position-try popover; a microtask on, as Firefox freezes it inside showPopover.
 */
function enter(el: HTMLElement) {
  if (el.hasAttribute('data-instant')) return;
  const style = getComputedStyle(el);
  const duration = ms(style.getPropertyValue(el.matches(TIP) ? '--os-dur-tip' : '--os-dur-pop'));
  const easing = style.getPropertyValue('--os-ease-out').trim() || 'ease-out';
  el.animate(
    [
      { opacity: 'var(--os-exit-opacity, 0)', transform: 'var(--os-exit-transform, none)' },
      { opacity: '1', transform: 'none' },
    ],
    { id: ENTER, duration, easing },
  );
}

/** Ends a press: light dismiss, the click and an item's close have run before a timer set at pointerup fires. */
function endPress() {
  document.removeEventListener('pointerup', endPress);
  document.removeEventListener('pointercancel', endPress);
  forget = setTimeout(() => pressed.clear());
}

/** Keeps where an open popup rests for the close a script makes next, as a pointer press does. */
export function closingByPointer(el: HTMLElement) {
  if (el.matches(':popover-open')) pressed.set(el, restingBox(el));
}

export const exit: Behaviour = {
  pointerdown() {
    clearTimeout(forget);
    document.addEventListener('pointerup', endPress);
    document.addEventListener('pointercancel', endPress);
    pressed = new Map(
      [...document.querySelectorAll<HTMLElement>(`${POP}:popover-open, ${MODAL}[open]`)].map(
        (el) => [el, restingBox(el)],
      ),
    );
  },
  keydown() {
    pressed.clear();
  },
  beforetoggle(event) {
    const el = event.target;
    if (!(el instanceof HTMLElement) || !el.matches(`${POP}, ${MODAL}`)) return;
    const running = el.getAnimations().filter((run) => run.id === EXIT);
    for (const run of running) run.cancel();
    if (running.length) readClosedStyle(el);
    if (event.newState === 'open') {
      if (el.matches(POP)) queueMicrotask(() => enter(el));
      return;
    }
    leave(el);
    for (const run of el.getAnimations()) if (run.id === ENTER) run.cancel();
  },
};
