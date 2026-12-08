export type DisabledRule = { rule: string; reason: string };
export type ExcludedElement = { selector: string; reason: string };

export const AXE_DISABLED: readonly DisabledRule[] = [
  {
    rule: 'region',
    reason:
      'A component fragment has no landmark around it; the host page or product supplies them.',
  },
  {
    rule: 'landmark-one-main',
    reason: 'A page rule. A story or a fixture is a fragment; the product page supplies main.',
  },
  {
    rule: 'page-has-heading-one',
    reason: 'A page rule. A story or a fixture is a fragment; the product page supplies the h1.',
  },
];

export type ReviewedIncomplete = { rule: string; marker: string; reason: string };

/** Results axe cannot decide, accepted only for a component whose keyboard table proves the focus trap. */
export const AXE_REVIEWED_INCOMPLETE: readonly ReviewedIncomplete[] = [
  {
    rule: 'aria-hidden-focus',
    marker: 'data-base-ui-inert',
    reason:
      'Base UI hides the page behind a modal with aria-hidden. Focus cannot reach it: the keyboard table checks that Tab and Shift+Tab wrap.',
  },
];

export const AXE_DIALOG_EXCLUDED: readonly ExcludedElement[] = [
  {
    selector: '[data-base-ui-focus-guard]',
    reason: 'Base UI focus guards are aria-hidden on purpose: they trap Tab inside the modal.',
  },
];
