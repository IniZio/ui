import { appShell } from './app-shell';
import { bars, watchBars } from './bar';
import type { Behaviour } from './behaviour';
import { composer } from './composer';
import { dialog } from './dialog';
import { disclosure } from './disclosure';
import { dropOverlay } from './drop-overlay';
import { exit } from './exit';
import { filter } from './filter';
import { groupHeader } from './group-header';
import { menu } from './menu';
import { motion } from './motion';
import { popover } from './popover';
import { searchSelect } from './search-select';
import { selectionBar } from './selection-bar';
import { sheet } from './sheet';
import { sidebar } from './sidebar';
import { splitView } from './split-view';
import { tableSelect } from './table-select';
import { tabs } from './tabs';
import { tileSelect } from './tile-select';
import { toast, watchToasts } from './toast';
import { toggleChip } from './toggle-chip';
import { tooltip } from './tooltip';
import { tree } from './tree';

/** One module per component. */
const BEHAVIOURS: readonly Behaviour[] = [
  motion,
  appShell,
  bars,
  composer,
  dialog,
  disclosure,
  dropOverlay,
  exit,
  filter,
  groupHeader,
  menu,
  popover,
  searchSelect,
  selectionBar,
  sheet,
  sidebar,
  splitView,
  tableSelect,
  tabs,
  tileSelect,
  toast,
  toggleChip,
  tooltip,
  tree,
];

/** Events that do not bubble, so a listener on document sees them only while capturing. */
const CAPTURED = new Set(['beforetoggle', 'toggle']);

for (const behaviour of BEHAVIOURS) {
  for (const [type, listener] of Object.entries(behaviour)) {
    document.addEventListener(type, listener as EventListener, CAPTURED.has(type));
  }
}

watchToasts();
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchBars);
else watchBars();
