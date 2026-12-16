import type { ComponentProps } from 'react';
import { Icon } from '../Icon';
import { cx } from '../../cx';
import s from './Status.module.css';

export type StatusTone = 'ok' | 'bad' | 'run' | 'warn' | 'attention' | 'wait' | 'info' | 'neutral';
export type StatusProps = ComponentProps<'span'> & {
  /** Which status glyph to draw, and the hue it takes. wait is the clock in the muted ink, for work that waits on someone. attention is an exclamation in a filled disc in the accent, for work that needs a person. */
  tone?: StatusTone;
  /** Makes the status a link, for a summary in a top bar such as "3 tasks need you". It is control high with a hover wash and the focus ring, and takes the other attributes of a link. */
  href?: string;
};

/** A drawn status glyph followed by plain text in the text colour. With `href` it is a link. */
export function Status({ tone = 'neutral', href, children, className, ...rest }: StatusProps) {
  const body = (
    <>
      <Icon name={`status-${tone}`} />
      {children}
    </>
  );
  return href === undefined ? (
    <span {...rest} className={cx(s.root, className)} data-tone={tone}>
      {body}
    </span>
  ) : (
    <a
      {...(rest as ComponentProps<'a'>)}
      href={href}
      className={cx(s.root, className)}
      data-tone={tone}
    >
      {body}
    </a>
  );
}
