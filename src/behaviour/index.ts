import type { Behaviour } from './behaviour';
import { dialog } from './dialog';

/** One module per component. Add menu, tabs, tooltip and toast here as they land. */
const BEHAVIOURS: readonly Behaviour[] = [dialog];

for (const behaviour of BEHAVIOURS) {
  for (const [type, listener] of Object.entries(behaviour)) {
    document.addEventListener(type, listener as EventListener);
  }
}
