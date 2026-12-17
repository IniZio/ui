import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Byline name',
      selector: '.os-byline-name',
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      color: 'text',
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Byline note',
      selector: '.os-byline-note',
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 400,
      color: 'muted',
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Byline xs mark',
      selector: '.os-byline > .os-avatar[data-size="xs"]',
      height: 16,
      coarse: { height: 24 },
    },
    {
      name: 'Byline sm mark',
      selector: '.os-byline > .os-avatar[data-size="sm"]',
      height: 20,
      coarse: { height: 24 },
    },
  ],
  align: [
    {
      name: 'Byline mark on its name',
      check: 'on-text',
      row: '.os-byline:has(> .os-avatar)',
      mark: ':scope > .os-avatar',
      label: '.os-byline-name',
    },
  ],
} satisfies ComponentGates;
