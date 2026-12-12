import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Text body',
      selector: '.os-text[data-size="body"]',
      fontSize: 13,
      lineHeight: 20,
      coarse: { fontSize: 15 },
    },
    {
      name: 'Text small',
      selector: '.os-text[data-size="small"]',
      fontSize: 12,
      lineHeight: 16,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'Text normal weight',
      selector: '.os-text[data-weight="normal"]',
      fontWeight: 400,
    },
    {
      name: 'Text strong weight',
      selector: '.os-text[data-weight="strong"]',
      fontWeight: 480,
    },
    {
      name: 'Text truncated line is one line',
      selector: '.os-text[data-truncate]',
      height: 20,
    },
  ],
  slots: ['.os-text'],
} satisfies ComponentGates;
