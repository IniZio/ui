import type { ComponentProps } from 'react';
import { Icon } from '../Icon';
import s from './Status.module.css';

export type StatusTone = 'ok' | 'bad' | 'run' | 'warn' | 'info' | 'neutral';

export type StatusProps = ComponentProps<'span'> & {
  /** Which status glyph to draw, and the hue it takes. */
  tone?: StatusTone;
};

/** A drawn status glyph followed by plain text in the text colour. */
export function Status({ tone = 'neutral', children, ...rest }: StatusProps) {
  return (
    <span {...rest} className={s.root} data-tone={tone}>
      <Icon name={`status-${tone}`} />
      {children}
    </span>
  );
}
