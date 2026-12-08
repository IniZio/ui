import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Sidebar frame',
      selector: '.os-sidebar',
      padding: 8,
      border: { top: 0, right: 1, bottom: 0, left: 0 },
    },
    {
      name: 'Sidebar group label',
      selector: '.os-sidebar-label',
      height: 24,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 600,
      padding: { top: 4, bottom: 4 },
    },
    {
      name: 'Sidebar link',
      selector: '.os-sidebar-link[data-state="rest"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      border: 0,
      radius: 'control',
    },
    {
      name: 'Sidebar current link',
      selector: '.os-sidebar-link[aria-current="page"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 500,
      radius: 'control',
    },
  ],
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;
