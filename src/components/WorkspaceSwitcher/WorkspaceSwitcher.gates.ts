import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'WorkspaceSwitcher row',
      selector: '.os-workspace-switcher[data-state="rest"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 510,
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
