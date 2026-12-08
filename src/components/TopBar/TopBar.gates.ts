import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    { name: 'TopBar bar', selector: '.os-top-bar-inner', height: 40 },
    {
      name: 'TopBar brand',
      selector: '.os-top-bar-brand',
      fontSize: 16,
      lineHeight: 22,
      fontWeight: 600,
    },
    {
      name: 'TopBar link',
      selector: '.os-top-bar-link[data-state="rest"]',
      height: 26,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      border: 0,
      radius: 'control',
    },
    {
      name: 'TopBar current link',
      selector: '.os-top-bar-link[aria-current="page"]',
      height: 26,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 500,
      radius: 'control',
    },
  ],
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;
