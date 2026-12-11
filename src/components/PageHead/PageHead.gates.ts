import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'PageHead title',
      selector: '.os-page-head-title',
      height: 28,
      fontSize: 20,
      lineHeight: 28,
      fontWeight: 600,
      themes: { moor: { fontSize: 24, lineHeight: 28, fontWeight: 500 } },
    },
    {
      name: 'PageHead subtitle',
      selector: '.os-page-head-subtitle',
      height: 20,
      fontSize: 13,
      lineHeight: 20,
      fontWeight: 400,
    },
    {
      name: 'PageHead description',
      selector: '.os-page-head-description',
      fontSize: 13,
      lineHeight: 20,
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
  slots: ['.os-page-head-subtitle', '.os-page-head-description', '.os-page-head-actions'],
} satisfies ComponentGates;
