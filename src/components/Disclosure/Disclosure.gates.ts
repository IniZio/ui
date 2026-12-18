import type { ComponentGates } from '../../../gates/density.ts';

const HEAD = '.os-disclosure-head';

export default {
  density: [
    {
      name: 'Disclosure root',
      selector: '.os-disclosure',
      fontSize: 13,
      lineHeight: 18,
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'Disclosure md head: a 24px muted strong line of small text',
      selector: `.os-disclosure[data-size="md"] > ${HEAD}`,
      height: 24,
      fontSize: 12,
      lineHeight: 18,
      fontWeight: 480,
      color: 'muted',
      coarse: { fontSize: 13, lineHeight: 20 },
    },
    {
      name: 'Disclosure sm head: a regular line with 3px above and below',
      selector: `.os-disclosure[data-size="sm"] > ${HEAD}`,
      fontSize: 12,
      lineHeight: 18,
      fontWeight: 400,
      padding: { top: 3, bottom: 3 },
      color: 'muted',
      coarse: { fontSize: 13, lineHeight: 20 },
    },
    {
      name: 'Disclosure marker: a 10px faint chevron',
      selector: '.os-disclosure-marker',
      height: 10,
      width: 10,
      color: 'faint',
    },
  ],
  align: [
    {
      name: 'Disclosure marker sits on the label',
      check: 'on-text',
      row: HEAD,
      mark: 'svg',
      label: '.os-disclosure-label',
    },
  ],
  slots: ['.os-disclosure[open]'],
} satisfies ComponentGates;
