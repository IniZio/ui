import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'Text inline code',
      selector: 'code.os-text',
      fontSize: 12,
      padding: { top: 0, right: 4, bottom: 0, left: 4 },
      radius: 'mark',
      coarse: { fontSize: 13 },
    },
    {
      name: 'Text body',
      selector: '.os-text:not(code)[data-size="body"]',
      fontSize: 13,
      lineHeight: 20,
      coarse: { fontSize: 15 },
    },
    {
      name: 'Text small',
      selector: '.os-text:not(code)[data-size="small"]',
      fontSize: 12,
      lineHeight: 16,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'Text normal weight',
      selector: '.os-text:not(code)[data-weight="normal"]',
      fontWeight: 400,
    },
    {
      name: 'Text strong weight',
      selector: '.os-text:not(code)[data-weight="strong"]',
      fontWeight: 480,
    },
    {
      name: 'Text truncated line is one line',
      selector: '.os-text:not(code)[data-truncate]',
      height: 20,
    },
    {
      name: 'Text muted',
      selector: '.os-text[data-tone="muted"]',
      color: 'muted',
    },
    {
      name: 'Text faint',
      selector: '.os-text[data-tone="faint"]',
      color: 'faint',
    },
  ],
  slots: ['.os-text'],
} satisfies ComponentGates;
