import type { ComponentProps } from 'react';
import { cx } from '../../cx';
import { Icon, type GlyphName } from '../Icon';
import s from './Priority.module.css';

export type PriorityLevel = 'none' | 'low' | 'medium' | 'high';

const LEVELS = {
  none: { label: 'None', glyph: 'pr-0' },
  low: { label: 'Low', glyph: 'pr-1' },
  medium: { label: 'Medium', glyph: 'pr-2' },
  high: { label: 'High', glyph: 'pr-3' },
} as const satisfies Record<PriorityLevel, { label: string; glyph: GlyphName }>;

export type PriorityProps = Omit<ComponentProps<'span'>, 'children'> & {
  /** How urgent the item is. It picks the bars drawn and the label. */
  level: PriorityLevel;
  /** Writes the label after the bars. Without it the bars stand alone and carry the label as their accessible name. */
  showLabel?: boolean;
};

/** A mark of how urgent an item is: zero to three bars, with the level as its accessible label. */
export function Priority({ level, showLabel = false, className, ...rest }: PriorityProps) {
  const { label, glyph } = LEVELS[level];
  return (
    <span
      {...rest}
      className={cx(s.root, className)}
      data-level={level}
      data-text={showLabel ? '' : undefined}
      role={showLabel ? undefined : 'img'}
      aria-label={showLabel ? undefined : `Priority: ${label}`}
    >
      <Icon name={glyph} />
      {showLabel && <span className={s.label}>{label}</span>}
    </span>
  );
}
