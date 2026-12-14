import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'IconButton md',
      selector: '.os-icon-button[data-size="md"][data-state="rest"]',
      height: 28,
      border: 0,
      padding: 0,
      radius: 'control',
      coarse: { height: 36 },
    },
    {
      name: 'IconButton sm',
      selector: '.os-icon-button[data-size="sm"][data-state="rest"]',
      height: 24,
      border: 0,
      padding: 0,
      radius: 'control',
      coarse: { height: 36 },
    },
    {
      name: 'IconButton glyph',
      selector: '.os-icon-button[data-size="md"][data-state="rest"] svg',
      height: 14,
      coarse: { height: 16 },
    },
    {
      name: 'IconButton rest',
      selector: '.os-icon-button[data-state="rest"]',
      color: 'muted',
    },
    {
      name: 'IconButton on',
      selector: '.os-icon-button[data-state="on"]',
      color: 'on-selected',
    },
    {
      name: 'IconButton disabled',
      selector: '.os-icon-button[data-state="disabled"]',
      color: 'disabled',
    },
    {
      name: 'IconButton on fill',
      selector: '.os-icon-button[data-state="on"]',
      background: 'selected',
    },
  ],
  align: [{ name: 'IconButton glyph centred', check: 'centred', control: '.os-icon-button' }],
  states: ['hover', 'pressed', 'focus'],
  guestExceptions: [
    {
      selector: '.os-icon-button, .os-icon-button *',
      props: ['color', 'background-color'],
      reason:
        'The button takes the text colour of whatever it sits on (a pane, a selected row, the title bar), so on a bare host page it takes the host colour by design.',
    },
  ],
} satisfies ComponentGates;
