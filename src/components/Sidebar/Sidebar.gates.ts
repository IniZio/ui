import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Sidebar frame',
      selector: '.os-sidebar',
      padding: 8,
      border: 0,
    },
    {
      name: 'Sidebar group label',
      selector: '.os-sidebar-label',
      height: 28,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 510,
      padding: { top: 6, bottom: 6 },
    },
    {
      name: 'Sidebar link',
      selector: '.os-sidebar-link[data-state="rest"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 450,
      border: 0,
      radius: 'control',
    },
    {
      name: 'Sidebar current link',
      selector: '.os-sidebar-link[aria-current="page"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 450,
      radius: 'control',
    },
  ],
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;
