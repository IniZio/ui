import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Priority bars',
      selector: '.os-priority:not([data-text])',
      height: 14,
      width: 14,
      coarse: { height: 16, width: 16 },
    },
    {
      name: 'Priority bars glyph',
      selector: '.os-priority > svg',
      height: 14,
      width: 14,
      coarse: { height: 16, width: 16 },
    },
    {
      name: 'Priority with text',
      selector: '.os-priority[data-text]',
      height: 18,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      coarse: { fontSize: 15, height: 20, lineHeight: 20 },
    },
    {
      name: 'Priority none',
      selector: '.os-priority:not([data-text])[data-level="none"]',
      color: 'faint',
    },
    {
      name: 'Priority set',
      selector: '.os-priority:not([data-text]):not([data-level="none"])',
      color: 'muted',
    },
    {
      name: 'Priority label',
      selector: '.os-priority[data-text]:not([data-level="none"])',
      color: 'text',
    },
    {
      name: 'Priority label mark',
      selector: '.os-priority[data-text]:not([data-level="none"]) > svg',
      color: 'muted',
    },
    {
      name: 'Priority none label',
      selector: '.os-priority[data-text][data-level="none"]',
      color: 'muted',
    },
    {
      name: 'Priority none label mark',
      selector: '.os-priority[data-text][data-level="none"] > svg',
      color: 'faint',
    },
  ],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;
