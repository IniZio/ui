import type { ComponentProps, ElementType, MouseEvent } from 'react';

/** The attributes of a link that a control takes beside a button's. */
type LinkProps = Pick<
  ComponentProps<'a'>,
  'href' | 'download' | 'target' | 'rel' | 'hrefLang' | 'ping' | 'referrerPolicy'
>;

/**
 * What Button and IconButton accept: a native button, or with `href` a link that takes the same look.
 * A `ref` is typed for the button; on a link it holds the anchor.
 */
export type ControlProps = ComponentProps<'button'> & LinkProps;

/** The element a control renders and the attributes it gets. */
type ControlElement = { Tag: ElementType; attrs: ControlProps };

const hold = (event: MouseEvent) => event.preventDefault();

/**
 * Picks the element for a control and fixes its attributes.
 * A button keeps `type` (default "button") and `disabled`. A link has no `type`. A link that is
 * disabled, by `disabled` or `aria-disabled`, drops its `href`, so it leads nowhere, and keeps
 * `role="link"` and `aria-disabled`. A held control (busy, or an unavailable link) ignores presses.
 */
export function controlElement(
  {
    href,
    download,
    target,
    rel,
    hrefLang,
    ping,
    referrerPolicy,
    type,
    disabled,
    onClick,
    ...rest
  }: ControlProps,
  busy = false,
): ControlElement {
  const ariaDisabled = rest['aria-disabled'];
  if (href === undefined) {
    return {
      Tag: 'button',
      attrs: {
        ...rest,
        disabled,
        type: type ?? 'button',
        'aria-disabled': busy ? true : ariaDisabled,
        onClick: busy ? hold : onClick,
      },
    };
  }
  const off = disabled === true || ariaDisabled === true || ariaDisabled === 'true';
  return {
    Tag: 'a',
    attrs: {
      ...rest,
      href: off ? undefined : href,
      download,
      target,
      rel,
      hrefLang,
      ping,
      referrerPolicy,
      role: off ? 'link' : rest.role,
      'aria-disabled': busy || off ? true : ariaDisabled,
      onClick: busy || off ? hold : onClick,
    },
  };
}
