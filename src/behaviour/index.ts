import type { Behaviour } from './behaviour';
import { dialog } from './dialog';
import { menu } from './menu';
import { tooltip } from './tooltip';

/** One module per component. Add tabs and toast here as they land. */
const BEHAVIOURS: readonly Behaviour[] = [dialog, menu, tooltip];

// Capture, because toggle does not bubble, and so a disabled menu item is blocked before its own handlers.
for (const behaviour of BEHAVIOURS) {
  for (const [type, listener] of Object.entries(behaviour)) {
    document.addEventListener(type, listener as EventListener, true);
  }
}
