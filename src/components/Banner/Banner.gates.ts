import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Banner band',
      selector: '.os-banner[data-tone="warn"]',
      height: 36,
      fontSize: 13,
      lineHeight: 18,
      border: 0,
      radius: 'sheet',
      coarse: { height: 44, fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Banner glyph',
      selector: '.os-banner[data-tone="warn"] > svg',
      height: 14,
      coarse: { height: 16 },
    },
    {
      name: 'Banner action',
      selector: '.os-banner-action a[data-state="rest"]',
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 480,
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Banner warn glyph',
      selector: '.os-banner[data-tone="warn"] > svg',
      color: 'warn',
    },
    {
      name: 'Banner bad glyph',
      selector: '.os-banner[data-tone="bad"] > svg',
      color: 'bad',
    },
    {
      name: 'Banner info glyph',
      selector: '.os-banner[data-tone="info"] > svg',
      color: 'info',
    },
    {
      name: 'Banner ok glyph',
      selector: '.os-banner[data-tone="ok"] > svg',
      color: 'ok',
    },
  ],
  align: [
    {
      name: 'Banner glyph on its text',
      check: 'on-text',
      row: '.os-banner:has(> svg.os-icon)',
      mark: ':scope > svg.os-icon',
      label: '.os-banner-text',
    },
    {
      name: 'Banner action on its text',
      check: 'on-text',
      row: '.os-banner:has(.os-banner-action)',
      mark: '.os-banner-link',
      label: '.os-banner-text',
    },
  ],
  states: ['hover', 'pressed', 'focus'],
  slots: ['.os-banner-text', '.os-banner-action'],
} satisfies ComponentGates;
