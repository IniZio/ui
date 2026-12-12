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

/** Opens or closes the drawer. The top bar and the pane are inert while it is open. */
function setDrawer(shell: HTMLElement, open: boolean, instant: boolean) {
  shell.toggleAttribute('data-instant', instant);
  shell.toggleAttribute('data-drawer', open);
  const regions = shell.querySelectorAll<HTMLElement>(
    ':scope > .os-app-shell-top, :scope > .os-app-shell-body > .os-app-shell-main',
  );
  for (const region of regions) region.inert = open;
  toggleOf(shell)?.setAttribute('aria-expanded', String(open));
  const side = sideOf(shell);
  if (open && side) {
    (side.querySelector<HTMLElement>('[aria-current="page"]') ?? tabbables(side)[0])?.focus();
  }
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
 * product's own.
 */
export const appShell: Behaviour = {
  click(event) {
    if (!(event.target instanceof Element)) return;
    const shell = openShell();
    if (outgrown(shell)) return;
    const toggle = event.target.closest<HTMLElement>('[aria-controls]');
    const owner = toggle?.closest<HTMLElement>('.os-app-shell');
    if (toggle && owner && toggleOf(owner) === toggle) {
      if (matchMedia(DRAWER).matches) {
        setDrawer(owner, !owner.hasAttribute('data-drawer'), event.detail === 0);
      }
      return;
    }
    if (!shell || !shell.contains(event.target)) return;
    const inside = sideOf(shell)?.contains(event.target) ?? false;
    if (!inside || event.target.closest('a[href]')) close(shell, event.detail === 0);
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
