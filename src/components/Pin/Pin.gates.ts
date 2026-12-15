import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Pin overlay',
      selector: '.os-pin[data-placement="overlay"]',
      height: 24,
      width: 24,
      border: 0,
      padding: 0,
      fontSize: 12,
      fontWeight: 480,
      coarse: { height: 28, width: 28, fontSize: 13 },
    },
    {
      name: 'Pin overlay glyph',
      selector: '.os-pin[data-placement="overlay"] > svg:not([data-glyph="message-square"])',
      height: 14,
      coarse: { height: 16 },
    },
    {
      name: 'Pin message glyph',
      selector: '.os-pin > svg[data-glyph="message-square"]',
      height: 12,
    },
    {
      name: 'Pin overlay open',
      selector: '.os-pin[data-placement="overlay"][data-pin="open"]:not([data-state])',
      color: 'on-accent',
    },
    {
      name: 'Pin overlay selected',
      selector: '.os-pin[data-placement="overlay"][data-pin="selected"]',
      edge: 'accent-fill',
    },
    {
      name: 'Pin overlay resolved',
      selector: '.os-pin[data-placement="overlay"][data-pin="resolved"]',
      background: 'on-accent',
    },
    {
      name: 'Pin inline',
      selector: '.os-pin[data-placement="inline"]',
      height: 20,
      width: 20,
      fontSize: 12,
      fontWeight: 480,
      coarse: { height: 24, width: 24, fontSize: 13 },
    },
    {
      name: 'Pin inline glyph',
      selector: '.os-pin[data-placement="inline"] > svg',
      height: 12,
    },
    {
      name: 'Pin inline open',
      selector: '.os-pin[data-placement="inline"][data-pin="open"]',
      color: 'text',
      background: 'avatar',
    },
    {
      name: 'Pin inline selected',
      selector: '.os-pin[data-placement="inline"][data-pin="selected"]',
      color: 'on-ink',
      background: 'ink',
    },
    {
      name: 'Pin inline resolved',
      selector: '.os-pin[data-placement="inline"][data-pin="resolved"]',
      color: 'muted',
      edge: 'line-strong',
    },
    {
      name: 'Pin inline outdated',
      selector: '.os-pin[data-placement="inline"][data-pin="outdated"]',
      color: 'warn',
      edge: 'warn',
    },
    {
      name: 'Pin inline page-gone',
      selector: '.os-pin[data-placement="inline"][data-pin="page-gone"]',
      color: 'warn',
      edge: 'warn',
    },
  ],
  align: [
    {
      name: 'Pin glyph centred',
      check: 'centred',
      control: '.os-pin:has(> svg)',
    },
    {
      name: 'Pin number centred',
      check: 'centred',
      control: '.os-pin:has(> .os-pin-number)',
      glyph: '.os-pin-number',
    },
  ],
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;
