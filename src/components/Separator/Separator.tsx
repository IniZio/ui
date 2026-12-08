import type { ComponentProps } from 'react';
import s from './Separator.module.css';

export type SeparatorProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** Direction of the line. Vertical stretches to the height of its row. */
  orientation?: 'horizontal' | 'vertical';
  /** Weight of the line: hairline, region rule, or the heavy rule under column heads. */
  rank?: 'line' | 'strong' | 'rule';
  /** Hides the separator from assistive technology when the layout already groups the content. */
  decorative?: boolean;
};

/** A rule between two groups of content. Hairline by default. */
export function Separator({
  orientation = 'horizontal',
  rank = 'line',
  decorative = false,
  ...rest
}: SeparatorProps) {
  const a11y = decorative
    ? { role: 'none' }
    : { role: 'separator', 'aria-orientation': orientation };
  return (
    <div {...rest} {...a11y} className={s.root} data-orientation={orientation} data-rank={rank} />
  );
}
