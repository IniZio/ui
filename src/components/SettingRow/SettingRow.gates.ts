import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: 'SettingRow one line with a switch',
      selector:
        '.os-setting-row:not([data-layout="stacked"]):has(.os-switch):not(.specimen-row-narrow *)',
      height: 52,
      coarse: { height: 60 },
    },
    {
      name: 'SettingRow one line with a field or buttons, where the description keeps one line',
      selector:
        '.os-setting-row:not([data-layout="stacked"], :has(.os-setting-row-error, .os-switch)):not(.specimen-row-narrow *)',
      height: 52,
      coarse: { height: 60 },
      at: ['desktop', 'tablet'],
    },
    {
      name: 'SettingRow with an error',
      selector: '.os-setting-row:has(.os-setting-row-error):not(.specimen-row-narrow *)',
      height: 60,
      coarse: { height: 74 },
      phone: { height: 84 },
    },
    {
      name: 'SettingRow stacked by prop',
      selector: '.os-setting-row[data-layout="stacked"]',
      height: 84,
      coarse: { height: 100 },
    },
    {
      name: 'SettingRow stacked by width',
      selector: '.specimen-row-narrow .os-setting-row:not(:has(.os-switch))',
      height: 84,
      coarse: { height: 100 },
    },
    {
      name: 'SettingRow with a switch stays on one line when narrow',
      selector: '.specimen-row-narrow .os-setting-row:has(.os-switch)',
      height: 52,
      coarse: { height: 60 },
    },
    {
      name: 'SettingRow row padding',
      selector: '.os-setting-row-row',
      padding: { top: 5, bottom: 5 },
      border: 0,
    },
    {
      name: 'SettingRow label',
      selector: '.os-setting-row-label',
      fontSize: 13,
      lineHeight: 18,
      coarse: { fontSize: 15, lineHeight: 20 },
    },
    {
      name: 'SettingRow description',
      selector: '.os-setting-row-description',
      fontSize: 12,
      lineHeight: 16,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'SettingRow error',
      selector: '.os-setting-row-error',
      fontSize: 12,
      lineHeight: 16,
      coarse: { fontSize: 13, lineHeight: 18 },
    },
    {
      name: 'SettingRow field column',
      selector:
        '.os-setting-row[data-control="field"]:not([data-layout="stacked"]) .os-setting-row-control:not(.specimen-row-narrow *)',
      width: 220,
    },
  ],
  slots: ['.os-setting-row-control'],
  guestExceptions: [
    {
      selector: '.os-select-control option',
      props: ['box-sizing'],
      reason:
        "Options are the product's children and the package sets nothing on them. Only base.css on the fixture page makes them border-box; Chrome draws the open list natively either way.",
    },
  ],
} satisfies ComponentGates;
