import type { ComponentGates } from '../../../gates/density.ts';
import type { ByRole } from '../../../gates/overlay.ts';

const chip = (name: string): ByRole => ({ role: 'button', name });

export default {
  density: [
    {
      name: 'ToggleChips well',
      selector: '.os-toggle-chips',
      padding: 2,
      border: 0,
      radius: 'sheet',
    },
    {
      name: 'ToggleChips chip',
      selector: '.os-toggle-chips-chip',
      height: 24,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 400,
      border: 0,
      padding: { top: 0, right: 8, bottom: 0, left: 8 },
      radius: 'control',
      coarse: { height: 40, fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'ToggleChips chip that is on has ink text',
      selector: '.os-toggle-chips-chip[aria-pressed="true"]:not([data-state])',
      color: 'on-selected',
    },
    {
      name: 'ToggleChips chip that is off has muted text',
      selector: '.os-toggle-chips-chip[aria-pressed="false"]:not([data-state])',
      color: 'muted',
    },
  ],
  keyboard: [
    {
      name: 'Tab reaches a chip',
      do: [{ focus: chip('Status') }, { press: 'Tab' }],
      expect: { focused: chip('Labels') },
    },
    {
      name: 'Tab moves to the next chip',
      do: [{ press: 'Tab' }],
      expect: { focused: chip('Branch') },
    },
    {
      name: 'Shift+Tab moves back',
      do: [{ press: 'Shift+Tab' }],
      expect: { focused: chip('Labels') },
    },
  ],
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;
