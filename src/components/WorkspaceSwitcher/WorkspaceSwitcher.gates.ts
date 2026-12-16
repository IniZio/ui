import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'WorkspaceSwitcher row',
      selector: '.os-workspace-switcher[data-variant="default"][data-state="rest"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 480,
      border: 0,
      radius: 'control',
      coarse: { height: 36, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'WorkspaceSwitcher mark',
      selector: '.os-workspace-switcher-mark',
      height: 20,
      width: 20,
      fontSize: 11,
      coarse: { height: 24, width: 24, fontSize: 12 },
    },
    {
      name: 'WorkspaceSwitcher quiet',
      selector: '.os-workspace-switcher[data-variant="quiet"][data-state="rest"]',
      height: 22,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 400,
      border: 0,
      padding: { left: 6, right: 4 },
      radius: 'control',
      color: 'muted',
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'WorkspaceSwitcher quiet glyph',
      selector: '.os-workspace-switcher[data-variant="quiet"] > svg',
      height: 12,
      width: 12,
    },
  ],
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;
