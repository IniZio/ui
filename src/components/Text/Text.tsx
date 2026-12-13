import { createElement, type ComponentProps, type ReactElement } from 'react';
import { cx } from '../../cx';
import s from './Text.module.css';

export type TextProps = ComponentProps<'span'> & {
  /** span runs inline. p and div are blocks. h2 to h4 are headings, for a title that is not a panel head. code is inline mono on a faint recessed chip, for a branch, a commit or a path in running text. */
  as?: 'span' | 'p' | 'div' | 'h2' | 'h3' | 'h4' | 'code';
  /** default is the text colour. muted is for notes and times. faint is for what a person rarely needs to read. */
  tone?: 'default' | 'muted' | 'faint';
  /** body is 13px. small is 12px. section is 14px, the size of a panel title. */
  size?: 'body' | 'small' | 'section';
  /** normal is 400. strong is 500. head is 600, the weight of a panel title. */
  weight?: 'normal' | 'strong' | 'head';
  /** Cuts a line that does not fit with an ellipsis. A span needs a parent that gives it a width. */
  truncate?: boolean;
  /** normal breaks lines at spaces. anywhere also breaks inside a long unbroken value, such as a hash, a path or a URL, so it wraps in its box instead of running past it. Truncate wins over it. */
  wrap?: 'normal' | 'anywhere';
};

/** Text with a tone, size and weight from the design language, so product code never writes a colour or a font size. */
export function Text({
  as = 'span',
  tone = 'default',
  size = 'body',
  weight = 'normal',
  truncate = false,
  wrap = 'normal',
  className,
  ...rest
}: TextProps): ReactElement {
  return createElement(as, {
    ...rest,
    className: cx(s.root, className),
    'data-tone': tone,
    'data-size': size,
    'data-weight': weight,
    'data-truncate': truncate ? '' : undefined,
    'data-wrap': wrap === 'anywhere' ? wrap : undefined,
  });
}
