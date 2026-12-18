import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'DropOverlay idle: hidden, so it paints no layer under what sits above it',
      selector: '.os-drop-overlay:not([data-active])',
      visibility: 'hidden',
    },
    {
      name: 'DropOverlay idle live region: visible, so it stays in the accessibility tree',
      selector: '.os-drop-overlay:not([data-active]) > [role="status"]',
      visibility: 'visible',
    },
    {
      name: 'DropOverlay active: visible, and on top at its centre, where a drop lands',
      selector: '.os-drop-overlay[data-active]',
      visibility: 'visible',
      onTop: true,
    },
    {
      name: 'DropOverlay wash',
      selector: '.os-drop-overlay[data-active]',
      background: 'wash',
    },
    {
      name: 'DropOverlay outline: dashed, at the sheet corner',
      selector: '.os-drop-overlay[data-active] > .os-drop-overlay-frame',
      border: 2,
      radius: 'sheet',
    },
    {
      name: 'DropOverlay card',
      selector:
        '.os-drop-overlay[data-active] .os-drop-overlay-card:not(:has(.os-drop-overlay-description))',
      height: 36,
      padding: { top: 8, right: 16, bottom: 8, left: 16 },
      radius: 'sheet',
      background: 'float',
    },
    {
      name: 'DropOverlay card with a description: the label and a muted line under it',
      selector:
        '.os-drop-overlay[data-active] .os-drop-overlay-card:has(.os-drop-overlay-description)',
      height: 52,
      coarse: { height: 54 },
      phone: { height: 72 },
      padding: { top: 8, right: 16, bottom: 8, left: 16 },
      radius: 'sheet',
      background: 'float',
    },
    {
      name: 'DropOverlay description: small and muted',
      selector: '.os-drop-overlay[data-active] .os-drop-overlay-description',
      fontSize: 12,
      lineHeight: 16,
      fontWeight: 400,
      color: 'muted',
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'DropOverlay label',
      selector: '.os-drop-overlay[data-active] .os-drop-overlay-label',
      fontSize: 13,
      lineHeight: 20,
      fontWeight: 560,
      color: 'text',
      coarse: { fontSize: 15 },
    },
    {
      name: 'DropOverlay glyph',
      selector: '.os-drop-overlay[data-active] .os-drop-overlay-card > svg',
      height: 14,
      color: 'accent',
      coarse: { height: 16 },
    },
  ],
  align: [
    {
      name: 'DropOverlay glyph on its label',
      check: 'on-text',
      row: '.os-drop-overlay[data-active] .os-drop-overlay-card:has(> svg.os-icon)',
      mark: ':scope > svg.os-icon',
      label: '.os-drop-overlay-label',
    },
    {
      name: 'DropOverlay glyph on the label line, not the middle of the card, with a description',
      check: 'on-text',
      row: '.os-drop-overlay[data-active] .os-drop-overlay-card:has(.os-drop-overlay-description)',
      mark: ':scope > svg.os-icon',
      label: '.os-drop-overlay-label',
    },
  ],
  keyboard: [
    {
      name: 'Every live region is exposed, the one in the idle overlay too',
      expect: { exposed: { role: 'status' }, count: 4 },
    },
  ],
  slots: [],
} satisfies ComponentGates;
