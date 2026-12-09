import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Sidebar frame',
      selector: '.os-sidebar',
      padding: 12,
      border: 0,
    },
    {
      name: 'Sidebar group label',
      selector: '.os-sidebar-label',
      height: 24,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 500,
      padding: { top: 4, bottom: 4 },
    },
    {
      name: 'Sidebar link',
      selector: '.os-sidebar-link[data-state="rest"]',
      height: 32,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: 400,
      border: 0,
      radius: 'control',
    },
    {
      name: 'Sidebar current link',
      selector: '.os-sidebar-link[aria-current="page"]',
      height: 32,
      fontSize: 14,
      lineHeight: 20,
      fontWeight: 550,
      radius: 'control',
    },
  ],
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;
