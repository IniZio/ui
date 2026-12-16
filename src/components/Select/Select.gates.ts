import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Select md',
      selector: '.os-select-control[data-size="md"][data-state="rest"]:not([data-variant])',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      border: 0,
      padding: { top: 0, bottom: 0 },
      radius: 'control',
      coarse: { height: 44, fontSize: 16, lineHeight: 20 },
    },
    {
      name: 'Select sm',
      selector: '.os-select-control[data-size="sm"][data-state="rest"]:not([data-variant])',
      height: 24,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      border: 0,
      padding: { top: 0, bottom: 0 },
      radius: 'control',
      coarse: { height: 44, fontSize: 16, lineHeight: 20 },
    },
    {
      name: 'Select quiet',
      selector: '.os-select-control[data-variant="quiet"][data-state="rest"]',
      height: 28,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 480,
      border: 0,
      padding: { top: 0, bottom: 0 },
      radius: 'control',
      color: 'text',
      coarse: { height: 44, fontSize: 16, lineHeight: 20 },
    },
    {
      name: 'Select glyph',
      selector: '.os-select-glyph > svg',
      height: 14,
      coarse: { height: 16 },
    },
    {
      name: 'Select disabled',
      selector: '.os-select-control[data-state="disabled"]',
      color: 'disabled',
    },
    {
      name: 'Select disabled glyph',
      selector: '.os-select:has(.os-select-control[data-state="disabled"]) .os-select-glyph',
      color: 'disabled',
    },
    {
      name: 'Select invalid edge',
      selector: '.os-select-control[data-invalid][data-state="rest"]',
      edge: 'bad',
    },
  ],
  align: [
    {
      name: 'Select chevron centred on the field',
      check: 'centred',
      control: '.os-select',
      axis: 'y',
    },
    { name: 'Select chevron centred in its slot', check: 'centred', control: '.os-select-glyph' },
  ],
  states: ['hover', 'focus'],
  guestExceptions: [
    {
      selector: '.os-select-control option',
      props: ['box-sizing'],
      reason:
        "Options are the product's children and the package sets nothing on them. Only base.css on the fixture page makes them border-box; Chrome draws the open list natively either way.",
    },
  ],
} satisfies ComponentGates;
