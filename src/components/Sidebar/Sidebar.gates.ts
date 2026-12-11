import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Sidebar frame',
      selector: '.os-sidebar',
      padding: { top: 10, right: 8, bottom: 10, left: 10 },
      border: 0,
    },
    {
      name: 'Sidebar group label',
      selector: '.os-sidebar-label',
      height: 34,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 500,
      padding: { top: 14, bottom: 4 },
    },
    {
      name: 'Sidebar link',
      selector: '.os-sidebar-link[data-state="rest"]',
      height: 30,
      fontSize: 13,
      lineHeight: 20,
      fontWeight: 450,
      border: 0,
      radius: 'control',
    },
    {
      name: 'Sidebar current link',
      selector: '.os-sidebar-link[aria-current="page"]',
      height: 30,
      fontSize: 13,
      lineHeight: 20,
      fontWeight: 450,
      radius: 'control',
    },
  ],
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;
