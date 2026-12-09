import { createElement, type ComponentProps } from 'react';
import { cx } from '../../cx';
import s from './Text.module.css';

export type TextProps = ComponentProps<'span'> & {
  /** span runs inline. p and div are blocks. */
  as?: 'span' | 'p' | 'div';
  /** default is the text colour. muted is for notes and times. faint is for what a person rarely needs to read. */
  tone?: 'default' | 'muted' | 'faint';
  /** body is 14px. small is 12px. */
  size?: 'body' | 'small';
  /** normal is 400. strong is 550. */
  weight?: 'normal' | 'strong';
  /** Cuts a line that does not fit with an ellipsis. A span needs a parent that gives it a width. */
  truncate?: boolean;
};

/** Text with a tone, size and weight from the design language, so product code never writes a colour or a font size. */
export function Text({
  as = 'span',
  tone = 'default',
  size = 'body',
  weight = 'normal',
  truncate = false,
  className,
  ...rest
}: TextProps) {
  return createElement(as, {
    ...rest,
    className: cx(s.root, className),
    'data-tone': tone,
    'data-size': size,
    'data-weight': weight,
    'data-truncate': truncate ? '' : undefined,
  });
}
