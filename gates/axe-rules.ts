export type DisabledRule = { rule: string; reason: string };
export type ExcludedElement = { selector: string; reason: string };

export const AXE_DISABLED: readonly DisabledRule[] = [
  {
    rule: 'region',
    reason:
      'A component fragment has no landmark around it; the host page or product supplies them.',
  },
];

export const AXE_DIALOG_EXCLUDED: readonly ExcludedElement[] = [
  {
    selector: '[data-base-ui-focus-guard]',
    reason: 'Base UI focus guards are aria-hidden on purpose: they trap Tab inside the modal.',
  },
];
