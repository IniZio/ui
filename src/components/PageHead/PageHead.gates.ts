import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'PageHead marked hideOnPhone: a 1px clip on a phone, the title still in the page',
      selector: ".os-page-head[data-phone='hidden']",
      width: 1,
      height: 1,
      at: ['phone'],
    },
    {
      name: 'PageHead title',
      selector: '.os-page-head-title',
      height: 28,
      fontSize: 18,
      lineHeight: 28,
      fontWeight: 560,
      themes: { moor: { fontSize: 22, lineHeight: 28, fontWeight: 500 } },
    },
    {
      name: 'PageHead subtitle',
      selector: '.os-page-head-subtitle',
      height: 18,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      coarse: { height: 20, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'PageHead description',
      selector: '.os-page-head-description',
      fontSize: 13,
      lineHeight: 20,
      fontWeight: 400,
      coarse: { fontSize: 15 },
    },
  ],
  align: [
    { name: 'PageHead actions', check: 'bar', bar: '.os-page-head-actions' },
    {
      name: 'PageHead button glyph on its label',
      check: 'on-text',
      row: '.os-page-head .os-button:has(> svg.os-icon)',
      mark: ':scope > svg.os-icon',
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
