import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Checkbox row',
      selector: 'label.os-checkbox:not([data-description]):has([data-state="rest"])',
      height: 18,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      coarse: { height: 20, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Checkbox row with a description',
      selector: 'label.os-checkbox[data-description]:has([data-state="rest"])',
      height: 36,
      padding: { top: 0, bottom: 0 },
      coarse: { height: 40 },
    },
    {
      name: 'Checkbox description',
      selector: '.os-checkbox-description',
      fontSize: 12,
      lineHeight: 16,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'Checkbox tick',
      selector: '.os-checkbox-tick > svg',
      height: 10,
      coarse: { height: 12 },
    },
    {
      name: 'Checkbox box',
      selector: 'input.os-checkbox-input[data-state="rest"]',
      height: 14,
      border: 0,
      radius: 'check',
      coarse: { height: 18 },
    },
    {
      name: 'Checkbox tick on a checked box',
      selector: '.os-checkbox-input[data-state="rest"]:checked ~ .os-checkbox-tick',
      color: 'on-ink',
    },
    {
      name: 'Checkbox dash on a mixed box',
      selector: '.os-checkbox-input[data-state="rest"][data-indeterminate] ~ .os-checkbox-dash',
      color: 'on-ink',
    },
    {
      name: 'Checkbox tick and dash are drawn over the box, under a finger too',
      selector:
        '.os-checkbox-input:checked:not([data-indeterminate]) ~ .os-checkbox-tick, .os-checkbox-input[data-indeterminate] ~ .os-checkbox-dash',
      onTop: true,
    },
    {
      name: 'Checkbox disabled label',
      selector: 'label.os-checkbox:has([data-state="disabled"])',
      color: 'disabled',
    },
    {
      name: 'Checkbox disabled description',
      selector: 'label.os-checkbox:has([data-state="disabled"]) .os-checkbox-description',
      color: 'disabled',
    },
    {
      name: 'Checkbox disabled mark',
      selector:
        '.os-checkbox-input[data-state="disabled"] ~ :is(.os-checkbox-tick, .os-checkbox-dash)',
      color: 'disabled',
    },
    {
      name: 'Checkbox invalid edge',
      selector: '.os-checkbox-input[aria-invalid="true"][data-state="rest"]',
      edge: 'bad',
    },
  ],
  states: ['hover', 'pressed', 'focus'],
} satisfies ComponentGates;
