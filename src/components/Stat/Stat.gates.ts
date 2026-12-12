import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Stat label',
      selector: '.os-stat-label',
      fontSize: 13,
      lineHeight: 18,
      fontWeight: 480,
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Stat value',
      selector: '.os-stat-value',
      fontSize: 28,
      lineHeight: 32,
      fontWeight: 560,
    },
    {
      name: 'Stat unit',
      selector: '.os-stat-unit',
      fontSize: 13,
      lineHeight: 20,
      fontWeight: 400,
      coarse: { fontSize: 15 },
    },
    {
      name: 'Stat delta',
      selector: '.os-stat-delta',
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 480,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'Stat bare draws no box',
      selector: '.os-stat:not([data-sheet])',
      border: 0,
      padding: 0,
    },
    {
      name: 'Stat sheet',
      selector: '.os-stat[data-sheet]',
      border: 0,
      padding: 16,
      radius: 'sheet',
    },
  ],
  slots: ['.os-stat-label', '.os-stat-value', '.os-stat-unit'],
} satisfies ComponentGates;
