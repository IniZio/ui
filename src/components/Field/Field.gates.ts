import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Field label',
      selector: '.os-field-label',
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 480,
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Field label beside a one-line control',
      selector: '.os-field:not([data-group], :has(.os-textarea)) .os-field-label',
      height: 32,
      coarse: { height: 44 },
    },
    {
      name: 'Field group label on the line of its first option',
      selector: '.os-field[data-group] > .os-field-label',
      height: 18,
      coarse: { height: 20 },
    },
    {
      name: 'Field help',
      selector: '.os-field-help',
      fontSize: 12,
      lineHeight: 16,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'Field error',
      selector: '.os-field-error',
      fontSize: 12,
      lineHeight: 16,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'Field help',
      selector: '.os-field-help',
      color: 'muted',
    },
    {
      name: 'Field error',
      selector: '.os-field-error',
      color: 'bad',
    },
    {
      name: 'Field disabled label',
      selector: '.os-field[data-disabled] .os-field-label',
      color: 'disabled',
    },
    {
      name: 'Field invalid control edge',
      selector: '.os-field[data-invalid] .os-input[aria-invalid="true"]',
      edge: 'bad',
    },
  ],
  slots: ['.os-field'],
} satisfies ComponentGates;
