import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Status text',
      selector: '.os-status[data-tone="ok"]',
      height: 18,
      fontSize: 13,
      lineHeight: 18,
      coarse: { height: 20, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Status glyph',
      selector: '.os-status[data-tone="ok"] > svg',
      height: 14,
      coarse: { height: 16 },
    },
    {
      name: 'Status link',
      selector: 'a.os-status[data-state="rest"]',
      height: 28,
      padding: { left: 10, right: 10 },
      radius: 'control',
      coarse: { height: 36 },
    },
    {
      name: 'Status wait mark is muted',
      selector: '.os-status[data-tone="wait"] > svg',
      color: 'muted',
    },
    {
      name: 'Status bad mark on a selected row keeps its tone',
      selector: '[data-selected] .os-status[data-tone="bad"] > svg',
      color: 'bad',
    },
    {
      name: 'Status label on a selected row stays ink',
      selector: '[data-selected] .os-status[data-tone="bad"]',
      color: 'text',
    },
    {
      name: 'Status ok mark',
      selector: '.os-status[data-tone="ok"] > svg',
      color: 'ok',
    },
    {
      name: 'Status bad mark',
      selector: '.os-status[data-tone="bad"] > svg',
      color: 'bad',
    },
    {
      name: 'Status run mark',
      selector: '.os-status[data-tone="run"] > svg',
      color: 'info',
    },
    {
      name: 'Status warn mark',
      selector: '.os-status[data-tone="warn"] > svg',
      color: 'warn',
    },
    {
      name: 'Status attention mark',
      selector: '.os-status[data-tone="attention"] > svg',
      color: 'accent',
    },
    {
      name: 'Status attention mark on a selected row keeps its tone',
      selector: '[data-selected] .os-status[data-tone="attention"] > svg',
      color: 'accent',
    },
    {
      name: 'Status info mark',
      selector: '.os-status[data-tone="info"] > svg',
      color: 'info',
    },
    {
      name: 'Status neutral mark',
      selector: '.os-status[data-tone="neutral"] > svg',
      color: 'icon',
    },
  ],
  states: ['hover', 'pressed', 'focus'],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;
