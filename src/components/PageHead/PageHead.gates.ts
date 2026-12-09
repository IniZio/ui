import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'PageHead title',
      selector: '.os-page-head-title',
      height: 32,
      fontSize: 28,
      lineHeight: 32,
      fontWeight: 600,
    },
    {
      name: 'PageHead subtitle',
      selector: '.os-page-head:not([data-example="long"]) .os-page-head-subtitle',
      height: 18,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
    },
    {
      name: 'PageHead long subtitle',
      selector: '.os-page-head[data-example="long"] .os-page-head-subtitle',
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
    },
  ],
  keyboard: [
    {
      name: 'a button holds focus',
      do: [{ focus: { role: 'button', name: 'Export' } }],
      expect: { focused: { role: 'button', name: 'Export' } },
    },
    {
      name: 'focus() on the title takes focus from the button',
      do: [{ focus: { role: 'heading', name: 'Runs' } }],
      expect: { focused: { role: 'heading', name: 'Runs' } },
    },
  ],
  slots: ['.os-page-head-subtitle', '.os-page-head-actions'],
} satisfies ComponentGates;
