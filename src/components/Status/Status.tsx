import type { ComponentProps } from 'react';
import { Icon } from '../Icon';
import { cx } from '../../cx';
import s from './Status.module.css';

export type StatusTone = 'ok' | 'bad' | 'run' | 'warn' | 'info' | 'neutral';

export type StatusProps = ComponentProps<'span'> & {
  /** Which status glyph to draw, and the hue it takes. */
  tone?: StatusTone;
};

/** A drawn status glyph followed by plain text in the text colour. */
export function Status({ tone = 'neutral', children, className, ...rest }: StatusProps) {
  return (
    <span {...rest} className={cx(s.root, className)} data-tone={tone}>
      <Icon name={`status-${tone}`} />
      {children}
    </span>
  );
}
