import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'ListDetail list column: 380px, a hairline at its end',
      selector: '.os-list-detail > .os-list-detail-list',
      width: 380,
      border: { right: 1 },
      at: ['desktop'],
    },
    {
      name: 'ListDetail list alone below 900px wide has no hairline',
      selector: '.os-list-detail:not([data-open], [data-empty]) > .os-list-detail-list',
      border: 0,
      at: ['tablet', 'phone'],
    },
    {
      name: 'ListDetail head: a 40px bar, 16px before and 10px after, a hairline under it',
      selector: '.os-list-detail-head',
      height: 40,
      padding: { left: 16, right: 10 },
      border: { bottom: 1 },
      at: ['desktop', 'tablet'],
    },
    {
      name: 'ListDetail head on a phone pads 12px before and 6px after',
      selector: '.os-list-detail-head',
      height: 40,
      padding: { left: 12, right: 6 },
      border: { bottom: 1 },
      at: ['phone'],
    },
    {
      name: 'ListDetail foot: 57px, or 61px around the taller button of a coarse pointer, padded 12px and 16px, 12px at the sides on a phone, a hairline above it',
      selector: '.os-list-detail-foot',
      height: 57,
      coarse: { height: 61 },
      padding: { top: 12, right: 16, bottom: 12, left: 16 },
      phone: { padding: { top: 12, right: 12, bottom: 12, left: 12 } },
      border: { top: 1 },
    },
  ],
  hitAreaExceptions: [
    {
      selector: '.os-list-detail-back > *',
      reason:
        'The head is 40px high, so a 44px tap square reaches 2px past the bar. The specimen box clips it at its top edge. On a page nothing clips it.',
    },
  ],
  slots: [
    '.os-list-detail-list',
    '.os-list-detail-back',
    '.os-list-detail-head',
    '.os-list-detail-body',
    '.os-list-detail-foot',
    '.os-list-detail[data-empty] .os-list-detail-placeholder',
  ],
} satisfies ComponentGates;
