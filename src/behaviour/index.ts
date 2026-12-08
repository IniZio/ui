import type { Behaviour } from './behaviour';
import { dialog } from './dialog';
import { tabs } from './tabs';
import { toast } from './toast';

/** One module per component. Add menu and tooltip here as they land. */
const BEHAVIOURS: readonly Behaviour[] = [dialog, tabs, toast];

/** Events that do not bubble, so a listener on document sees them only while capturing. */
const CAPTURED = new Set(['toggle']);

for (const behaviour of BEHAVIOURS) {
  for (const [type, listener] of Object.entries(behaviour)) {
    document.addEventListener(type, listener as EventListener, CAPTURED.has(type));
  }
}
