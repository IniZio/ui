import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole, KeyStep } from '../../../gates/overlay.ts';

const rerun: ByRole = { role: 'button', name: 'Rerun' };
const rerunTip: ByRole = { role: 'tooltip', name: 'Run again with the same inputs' };
const pauseTip: ByRole = { role: 'tooltip', name: 'Pause after the current step' };

const keyboard: readonly KeyStep[] = [
  { name: 'shows on keyboard focus', do: [{ focus: rerun }], expect: { shown: rerunTip } },
  { name: 'Escape hides', do: [{ press: 'Escape' }], expect: { hidden: rerunTip } },
  { name: 'focus stays on the control', expect: { focused: rerun } },
  {
    name: 'follows focus to the next control',
    do: [{ press: 'Tab' }],
    expect: { shown: pauseTip },
  },
  { name: 'hides the previous tooltip', expect: { hidden: rerunTip } },
  { name: 'hides when focus leaves', do: [{ press: 'Tab' }], expect: { hidden: pauseTip } },
  { name: 'shows on hover', do: [{ hover: rerun }], expect: { shown: rerunTip } },
  {
    name: 'hides when the pointer leaves',
    do: [{ hover: 'outside' }],
    expect: { hidden: rerunTip },
  },
];

const pause: ByRole = { role: 'button', name: 'Pause' };

/** A finger has no hover: under a coarse pointer the label shows on keyboard focus only. */
const phoneKeyboard: readonly KeyStep[] = [
  { name: 'shows on keyboard focus', do: [{ focus: rerun }], expect: { shown: rerunTip } },
  { name: 'Escape hides', do: [{ press: 'Escape' }], expect: { hidden: rerunTip } },
  {
    name: 'hover shows nothing under a finger',
    do: [{ hover: 'outside' }, { hover: pause }, { wait: 900 }],
    expect: { hidden: pauseTip },
  },
];

export default {
  density: [
    {
      name: 'Tooltip popup',
      selector: '.os-tooltip-popup',
      padding: { top: 4, bottom: 4 },
      border: 0,
      radius: 'control',
      fontSize: 12,
      lineHeight: 16,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
  ],
  open: { activate: rerun, shows: rerunTip, focus: true },
  keyboard,
  phoneKeyboard,
} satisfies ComponentGates;
