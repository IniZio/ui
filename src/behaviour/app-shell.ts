import type { Behaviour } from './behaviour';
import { tabbables, wrapTab } from './dialog';

/** The width below which the sidebar is a drawer, as in the React AppShell. */
const DRAWER = '(width < 1024px)';

const openShell = () => document.querySelector<HTMLElement>('.os-app-shell[data-drawer]');
const sideOf = (shell: Element) =>
  shell.querySelector<HTMLElement>(':scope > .os-app-shell-body > .os-app-shell-side');
/** The toggle names the sidebar region it opens with aria-controls. */
const toggleOf = (shell: Element) => {
  const id = sideOf(shell)?.id;
  return id ? shell.querySelector<HTMLElement>(`[aria-controls="${CSS.escape(id)}"]`) : null;
};

/** A click from the keyboard has no detail, and in Firefox one on a link has a detail of 1 but an empty pointer type. */
const byKey = (event: MouseEvent) =>
  event.detail === 0 || (event as PointerEvent).pointerType === '';

/** Controls that open the navigation, and state whether it is open when they carry aria-expanded. */
const OPENERS = '[data-nav-open]';

/** The width below which a shell with data-phone-nav="bar" has a tab bar, not a drawer. os.js reads the same query as React. */
const NARROW = '(width < 640px)';

/** The shell's sidebar is a tab bar here, so there is no drawer to open. */
const barOnPhone = (shell: Element) =>
  shell.getAttribute('data-phone-nav') === 'bar' && matchMedia(NARROW).matches;

/** The item the person is on: one marked current, or a tree's selected row, which is its tab stop. */
const CURRENT =
  '[aria-current]:not([aria-current="false"]), [role="treeitem"][aria-selected="true"]';

/** Focuses the current item in the opened navigation, scrolled into view, or else its first item. */
function focusCurrent(side: HTMLElement) {
  const current = [...side.querySelectorAll<HTMLElement>(CURRENT)].find((el) =>
    el.checkVisibility(),
  );
  (current ?? tabbables(side)[0])?.focus();
}

/** The window crossing 1024px clears the shell's motion mark, so the sidebar takes the new width's form at once. Crossing 640px ends a drawer exit too. */
let watching = false;
function watchWidth() {
  if (watching) return;
  watching = true;
  matchMedia(DRAWER).addEventListener('change', () => {
    for (const shell of document.querySelectorAll<HTMLElement>('.os-app-shell')) {
      shell.removeAttribute('data-moves');
      stopDrawerExit(shell);
    }
  });
  matchMedia(NARROW).addEventListener('change', () => {
    for (const shell of document.querySelectorAll<HTMLElement>('.os-app-shell')) {
      stopDrawerExit(shell);
    }
  });
}

/** Names the drawer's exit, so the next change finds it. */
const EXIT = 'os-drawer-exit';
/** A pointer close on a tablet slides the drawer out. Reduced motion keeps it still. */
const SLIDES = '(640px <= width < 1024px) and (prefers-reduced-motion: no-preference)';
const ms = (time: string) => parseFloat(time) * (time.trim().endsWith('ms') ? 1 : 1000) || 0;

/** Ends a drawer exit still running on the shell, so the drawer shows as its state has it. */
export function stopDrawerExit(shell: HTMLElement): void {
  for (const run of shell.getAnimations({ subtree: true })) if (run.id === EXIT) run.cancel();
}

/**
 * Slides the drawer out after its state closed, over --os-dur-modal-exit on --os-ease-out. The shell
 * holds --os-drawer-held through it, which the shell's and the Sidebar's CSS read to keep the drawer's
 * open form while it moves. The rail then fades in over --os-dur-rail-label on --os-ease, through
 * --os-rail-in, which the Sidebar's rail form reads as its opacity. Nothing waits on either, and
 * neither leaves a style behind.
 */
export function slideDrawerOut(shell: HTMLElement, side: HTMLElement): void {
  stopDrawerExit(shell);
  if (!matchMedia(SLIDES).matches) return;
  const style = getComputedStyle(shell);
  const duration = ms(style.getPropertyValue('--os-dur-modal-exit'));
  const easing = style.getPropertyValue('--os-ease-out').trim() || 'ease-out';
  const off = getComputedStyle(side).direction === 'rtl' ? 'translateX(100%)' : 'translateX(-100%)';
  shell.animate([{ '--os-drawer-held': ' ' }, { '--os-drawer-held': ' ' }], { id: EXIT, duration });
  side.animate([{ transform: 'none' }, { transform: off }], { id: EXIT, duration, easing });
  const fade = {
    id: EXIT,
    delay: duration,
    duration: ms(style.getPropertyValue('--os-dur-rail-label')),
    easing: style.getPropertyValue('--os-ease').trim() || 'ease',
  };
  shell.animate([{ '--os-rail-in': 0 }, { '--os-rail-in': 1 }], fade);
}

/** Opens or closes the drawer. The top bar and the pane are inert while it is open. */
function setDrawer(shell: HTMLElement, open: boolean, instant: boolean) {
  stopDrawerExit(shell);
  shell.toggleAttribute('data-instant', instant);
  shell.toggleAttribute('data-drawer', open);
  const regions = shell.querySelectorAll<HTMLElement>(
    ':scope > .os-app-shell-top, :scope > .os-app-shell-body > .os-app-shell-main',
  );
  for (const region of regions) region.inert = open;
  toggleOf(shell)?.setAttribute('aria-expanded', String(open));
  stateOpeners(shell, open);
  const side = sideOf(shell);
  if (open && side) focusCurrent(side);
  if (!open && !instant && side) slideDrawerOut(shell, side);
}

function stateOpeners(shell: HTMLElement, open: boolean) {
  for (const opener of shell.querySelectorAll(`${OPENERS}[aria-expanded]`)) {
    opener.setAttribute('aria-expanded', String(open));
  }
}

/**
 * Opens the navigation: below 1024px wide the drawer, wider the sidebar unfolded from the rail. A
 * toggle that states it is pressed says so too.
 */
function openNav(shell: HTMLElement, instant: boolean) {
  if (barOnPhone(shell)) return;
  if (matchMedia(DRAWER).matches) {
    if (!shell.hasAttribute('data-drawer')) setDrawer(shell, true, instant);
    return;
  }
  sideOf(shell)?.querySelector(':scope > .os-sidebar')?.removeAttribute('data-rail');
  const toggle = toggleOf(shell);
  if (toggle?.hasAttribute('aria-pressed')) toggle.setAttribute('aria-pressed', 'true');
  stateOpeners(shell, true);
}

function close(shell: HTMLElement, instant: boolean) {
  setDrawer(shell, false, instant);
  toggleOf(shell)?.focus();
}

/** A drawer left open when the window grew past the drawer width closes without moving focus. */
function outgrown(shell: HTMLElement | null) {
  if (!shell || matchMedia(DRAWER).matches) return false;
  setDrawer(shell, false, true);
  return true;
}

/**
 * The application frame below 1024px wide. The header's sidebar toggle opens the sidebar as a drawer
 * over a scrim, and focus moves to the current link. Tab stays in the drawer. Escape, a tap on the
 * scrim and a link in the drawer close it, and focus returns to the toggle. Wider, the toggle is the
 * product's own. Any element with data-nav-open opens the navigation: the drawer when narrower, the
 * sidebar unfolded from the rail when wider.
 */
export const appShell: Behaviour = {
  pointerdown(event) {
    watchWidth();
    const shell =
      event.target instanceof Element ? event.target.closest<HTMLElement>('.os-app-shell') : null;
    // Only a press on the shell's own toggle moves the sidebar.
    if (shell && !toggleOf(shell)?.contains(event.target as Node)) {
      shell.removeAttribute('data-moves');
    }
  },
  click(event) {
    if (!(event.target instanceof Element)) return;
    const shell = openShell();
    if (outgrown(shell)) return;
    const opener = event.target
      .closest<HTMLElement>(OPENERS)
      ?.closest<HTMLElement>('.os-app-shell');
    if (opener) return openNav(opener, byKey(event));
    const toggle = event.target.closest<HTMLElement>('[aria-controls]');
    const owner = toggle?.closest<HTMLElement>('.os-app-shell');
    if (toggle && owner && toggleOf(owner) === toggle) {
      if (matchMedia(DRAWER).matches && !barOnPhone(owner)) {
        setDrawer(owner, !owner.hasAttribute('data-drawer'), byKey(event));
      }
      return;
    }
    if (!shell || !shell.contains(event.target)) return;
    const inside = sideOf(shell)?.contains(event.target) ?? false;
    if (!inside || event.target.closest('a[href]')) close(shell, byKey(event));
  },
  keydown(event) {
    const shell = openShell();
    if (outgrown(shell) || !shell) return;
    const side = sideOf(shell);
    const target = event.target;
    if (!side || !(target instanceof Element) || !side.contains(target)) return;
    if (event.key !== 'Escape') return wrapTab(event, side);
    if (event.defaultPrevented || target.closest('[popover]')) return;
    event.preventDefault();
    close(shell, true);
  },
};
