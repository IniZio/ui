import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole, KeyStep } from '../../../gates/overlay.ts';

const trigger: ByRole = { role: 'button', name: 'Display' };
const panel: ByRole = { role: 'dialog', name: 'Display' };
const passed: ByRole = { role: 'switch', name: 'Show passed runs' };
const empty: ByRole = { role: 'switch', name: 'Show empty groups' };

const keyboard: readonly KeyStep[] = [
  {
    name: 'opens on Enter',
    do: [{ focus: trigger }, { press: 'Enter' }],
    expect: { shown: panel },
  },
  { name: 'focus moves into the panel', expect: { focused: passed } },
  { name: 'Tab moves to the next control', do: [{ press: 'Tab' }], expect: { focused: empty } },
  { name: 'Escape closes', do: [{ press: 'Escape' }], expect: { hidden: panel } },
  { name: 'focus returns to the trigger', expect: { focused: trigger } },
  { name: 'opens on Space', do: [{ press: ' ' }], expect: { shown: panel } },
  { name: 'focus moves in again', expect: { focused: passed } },
  { name: 'Escape closes again', do: [{ press: 'Escape' }], expect: { hidden: panel } },
  { name: 'focus returns again', expect: { focused: trigger } },
  { name: 'opens before an outside click', do: [{ press: 'Enter' }], expect: { shown: panel } },
  { name: 'outside click closes', do: [{ click: 'outside' }], expect: { hidden: panel } },
];

export default {
  density: [
    {
      name: 'Popover panel',
      selector: '.os-popover-popup',
      width: 320,
      padding: 8,
      border: 0,
      radius: 'sheet',
    },
    {
      name: 'Popover title',
      selector: '.os-popover-title',
      fontSize: 13,
      lineHeight: 18,
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Popover section',
      selector: '.os-popover-section',
      padding: { top: 6, bottom: 6, left: 8, right: 8 },
    },
    {
      name: 'Popover footer',
      selector: '.os-popover-footer',
      padding: { top: 4 },
    },
  ],
  open: { activate: trigger, shows: panel },
  keyboard,
  slots: ['.os-popover-section', '.os-popover-footer'],
} satisfies ComponentGates;
