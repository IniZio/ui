import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'WorkspaceSwitcher row',
      selector: '.os-workspace-switcher[data-state="rest"]',
      height: 32,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: 500,
      border: 0,
      radius: 'control',
    },
    {
      name: 'WorkspaceSwitcher mark',
      selector: '.os-workspace-switcher-mark',
      height: 20,
      width: 20,
    },
  ],
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;
