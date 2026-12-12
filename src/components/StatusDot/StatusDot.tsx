import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import s from './StatusDot.module.css';

export type StatusDotTone = 'neutral' | 'ok' | 'bad' | 'warn' | 'info' | 'run' | 'unread';

export type StatusDotProps = Omit<ComponentProps<'span'>, 'children'> & {
  /** The hue of the dot. run takes the info hue. unread is a smaller dot in the text colour. */
  tone?: StatusDotTone;
  /** What the dot means, read out by assistive technology. Leave it out when text beside the dot already says it, and the dot is hidden from assistive technology. An unread dot is named "Unread" unless you name it. */
  label?: string;
};

/** A small round mark that shows a state by its hue. Colour alone does not carry the meaning, so pair it with text or a label. */
export function StatusDot({ tone = 'neutral', label, className, ...rest }: StatusDotProps) {
  const name = label ?? (tone === 'unread' ? 'Unread' : undefined);
  const a11y = name ? { role: 'img', 'aria-label': name } : { 'aria-hidden': true };
  return <span {...a11y} {...rest} className={cx(s.root, className)} data-tone={tone} />;
}
