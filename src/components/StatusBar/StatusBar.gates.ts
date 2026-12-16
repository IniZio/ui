import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'StatusBar',
      selector: '.os-status-bar',
      height: 24,
      padding: { left: 12, right: 12 },
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 400,
      color: 'muted',
      coarse: { height: 36, fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'StatusBar start group shrinks before the end slot',
      selector: '.os-status-bar-start',
      height: 16,
      coarse: { height: 18 },
    },
  ],
  align: [
    {
      name: 'StatusBar start and end sit on one centre line',
      check: 'bar',
      bar: '.os-status-bar',
      freeGaps: 'The start group and the end slot are pushed to opposite ends of the bar.',
    },
    { name: 'StatusBar end slot', check: 'bar', bar: '.os-status-bar-end' },
  ],
  slots: ['.os-status-bar-end'],
} satisfies ComponentGates;
