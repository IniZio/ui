import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Avatar xs',
      selector: '.os-avatar[data-size="xs"]',
      height: 16,
      fontSize: 8,
      fontWeight: 560,
      coarse: { height: 24, fontSize: 12 },
    },
    {
      name: 'Avatar sm',
      selector: '.os-avatar[data-size="sm"]',
      height: 20,
      fontSize: 10,
      fontWeight: 560,
      coarse: { height: 24, fontSize: 12 },
    },
    {
      name: 'Avatar md',
      selector: '.os-avatar[data-size="md"]',
      height: 24,
      fontSize: 11,
      fontWeight: 560,
      coarse: { height: 28, fontSize: 12 },
    },
    {
      name: 'Avatar lg',
      selector: '.os-avatar[data-size="lg"]',
      height: 32,
      fontSize: 12,
      fontWeight: 560,
      coarse: { fontSize: 13 },
    },
    {
      name: 'Avatar badge',
      selector: '.os-avatar-badge',
      height: 12,
      width: 12,
      coarse: { height: 12, width: 12 },
    },
    {
      name: 'Avatar badge glyph',
      selector: '.os-avatar-badge > .os-icon',
      height: 10,
      width: 10,
      color: 'raised',
      coarse: { height: 10, width: 10 },
    },
    {
      name: 'Avatar agent glyph',
      selector: '.os-avatar[data-kind="agent"] > .os-icon',
      color: 'text',
    },
    {
      name: 'Avatar agent monogram',
      selector: '.os-avatar[data-monogram]',
      color: 'on-ink',
      background: 'ink',
      fontWeight: 560,
    },
    { name: 'Avatar red initials', selector: '.os-avatar[data-hue="red"]', color: 'on-avatar-red' },
    {
      name: 'Avatar amber initials',
      selector: '.os-avatar[data-hue="amber"]',
      color: 'on-avatar-amber',
    },
    {
      name: 'Avatar green initials',
      selector: '.os-avatar[data-hue="green"]',
      color: 'on-avatar-green',
    },
    {
      name: 'Avatar blue initials',
      selector: '.os-avatar[data-hue="blue"]',
      color: 'on-avatar-blue',
    },
    {
      name: 'Avatar purple initials',
      selector: '.os-avatar[data-hue="purple"]',
      color: 'on-avatar-purple',
    },
    {
      name: 'Avatar teal initials',
      selector: '.os-avatar[data-hue="teal"]',
      color: 'on-avatar-teal',
    },
    {
      name: 'Avatar neutral badge',
      selector: '.os-avatar-badge[data-tone="neutral"]',
      background: 'muted',
      edge: 'raised',
    },
    {
      name: 'Avatar bad badge',
      selector: '.os-avatar-badge[data-tone="bad"]',
      background: 'bad',
      edge: 'raised',
    },
  ],
  align: [
    {
      name: 'Avatar agent glyph',
      check: 'centred',
      control: '.os-avatar[data-kind="agent"]:not([data-monogram])',
    },
  ],
  parityCells: '.specimen-cell',
} satisfies ComponentGates;
