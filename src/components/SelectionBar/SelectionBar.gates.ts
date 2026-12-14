import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const bar: ByRole = { role: 'toolbar', name: 'Selection' };
const clear: ByRole = { role: 'button', name: 'Clear selection' };
const copy: ByRole = { role: 'button', name: 'Copy links' };
const download: ByRole = { role: 'button', name: 'Download' };
const trash: ByRole = { role: 'button', name: 'Move to Trash' };

export default {
  density: [
    {
      name: 'SelectionBar row: the filter row box',
      selector: '.os-selection-bar',
      height: 40,
      padding: { left: 16, right: 16, top: 8, bottom: 8 },
      border: 0,
      coarse: { height: 52 },
    },
    {
      name: 'SelectionBar count',
      selector: '.os-selection-bar-count',
      fontSize: 13,
      lineHeight: 20,
      fontWeight: 480,
      coarse: { fontSize: 15 },
    },
    {
      name: 'SelectionBar clear button',
      selector: '.os-selection-bar > .os-icon-button',
      height: 24,
      width: 24,
      coarse: { height: 36, width: 36 },
    },
    {
      name: 'SelectionBar action',
      selector: '.os-selection-bar-actions .os-button',
      height: 24,
      coarse: { height: 36 },
    },
    {
      name: 'SelectionBar danger action: danger text, no raised box',
      selector: '.os-selection-bar-actions .os-button[data-variant="danger"]',
      height: 24,
      color: 'bad',
      coarse: { height: 36 },
    },
    {
      name: 'SelectionBar action on a phone: its glyph alone in a control square',
      selector: '.os-selection-bar-actions .os-button',
      at: ['phone'],
      width: 36,
      height: 36,
    },
  ],
  keyboard: [
    { name: 'the bar is a toolbar', expect: { shown: bar } },
    {
      name: 'ArrowRight moves from clear to the first action',
      do: [{ focus: clear }, { press: 'ArrowRight' }],
      expect: { focused: copy },
    },
    {
      name: 'ArrowRight moves to the next action',
      do: [{ press: 'ArrowRight' }],
      expect: { focused: download },
    },
    { name: 'End moves to the last action', do: [{ press: 'End' }], expect: { focused: trash } },
    {
      name: 'ArrowRight stops at the last action',
      do: [{ press: 'ArrowRight' }],
      expect: { focused: trash },
    },
    { name: 'Home moves to clear', do: [{ press: 'Home' }], expect: { focused: clear } },
    {
      name: 'ArrowLeft stops at clear',
      do: [{ press: 'ArrowLeft' }],
      expect: { focused: clear },
    },
  ],
} satisfies ComponentGates;
