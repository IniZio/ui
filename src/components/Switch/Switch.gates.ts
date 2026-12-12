import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Switch row',
      selector: 'label.os-switch:not([data-description]):has([data-state="rest"])',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      coarse: { height: 36, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Switch row with the track at the end',
      selector: 'label.os-switch[data-track="end"]:has([data-state="rest"])',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      coarse: { height: 36, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Switch row with a description',
      selector: 'label.os-switch[data-description]:has([data-state="rest"])',
      height: 36,
      padding: { top: 0, bottom: 0 },
      coarse: { height: 40 },
    },
    {
      name: 'Switch description',
      selector: '.os-switch-description',
      fontSize: 12,
      lineHeight: 16,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'Switch track',
      selector: 'input.os-switch-input[data-state="rest"]',
      height: 16,
      border: 0,
      width: 28,
      coarse: { height: 20, width: 36 },
    },
    {
      name: 'Switch disabled label',
      selector: 'label.os-switch:has([data-state="disabled"])',
      color: 'disabled',
    },
    {
      name: 'Switch disabled description',
      selector: 'label.os-switch:has([data-state="disabled"]) .os-switch-description',
      color: 'disabled',
    },
  ],
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;
