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

const done: ByRole = { role: 'button', name: 'Done' };

/** At phone width the panel is a bottom sheet over a scrim, so focus stays in it. */
const phoneKeyboard: readonly KeyStep[] = [
  {
    name: 'opens on Enter',
    do: [{ focus: trigger }, { press: 'Enter' }],
    expect: { shown: panel },
  },
  { name: 'focus moves into the panel', expect: { focused: passed } },
  {
    name: 'Shift+Tab wraps to the last control',
    do: [{ press: 'Shift+Tab' }],
    expect: { focused: done },
  },
  { name: 'Tab wraps to the first control', do: [{ press: 'Tab' }], expect: { focused: passed } },
  { name: 'Escape closes', do: [{ press: 'Escape' }], expect: { hidden: panel } },
  { name: 'focus returns to the trigger', expect: { focused: trigger } },
  { name: 'opens before a scrim tap', do: [{ press: 'Enter' }], expect: { shown: panel } },
  { name: 'a scrim tap closes', do: [{ tap: 'scrim' }], expect: { hidden: panel } },
  { name: 'focus returns after the scrim tap', expect: { focused: trigger } },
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
      phone: {
        width: 390,
        padding: { top: 24, right: 16, bottom: 16, left: 16 },
        radius: 'modal',
      },
    },
    {
      name: 'Popover sheet sits on the bottom edge',
      selector: '.os-popover-popup',
      at: ['phone'],
      bottom: 0,
    },
    {
      name: 'Popover sheet grabber',
      selector: '.os-popover-popup',
      at: ['phone'],
      pseudo: '::after',
      width: 36,
      height: 4,
    },
    {
      name: 'Popover sheet footer buttons share the row',
      selector: '.os-popover-footer > .os-button',
      at: ['phone'],
      width: 175,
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
      phone: { padding: { top: 6, bottom: 6, left: 16, right: 16 } },
    },
    {
      name: 'Popover footer',
      selector: '.os-popover-footer',
      padding: { top: 4 },
    },
  ],
  open: { activate: trigger, shows: panel },
  keyboard,
  phoneKeyboard,
  slots: ['.os-popover-section', '.os-popover-footer'],
} satisfies ComponentGates;
