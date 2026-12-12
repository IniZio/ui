import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../../cx';
import type { Dataset } from '../../dataset';
import { renderGlyph, type GlyphSlot } from '../../glyph-slot';
import { Icon } from '../Icon';
import s from './GroupHeader.module.css';

export type GroupHeaderProps = Omit<ComponentProps<'div'>, 'children' | 'onToggle'> & {
  /** The group's name. It also names the collapse button. */
  name: string;
  /** How many rows the group holds. */
  count?: number;
  /** A glyph before the name, by package name or as a node, such as a Status mark. */
  glyph?: GlyphSlot;
  /** Controls at the end of the band, such as IconButtons. The collapse toggle follows them. */
  actions?: ReactNode;
  /** Whether the group's rows are shown. The caller holds this state and hides the rows. */
  expanded: boolean;
  /** Called with the next state when the toggle is pressed. */
  onExpandedChange?: (expanded: boolean) => void;
  /** The id of the group's rows, or the ids of several rows separated by a space. It becomes aria-controls on the toggle. */
  controls: string;
  /** div is a band in a list. row is a table row for the head of a row group, placed in a tbody. */
  as?: 'div' | 'row';
  /** How many columns the band spans when as is row. */
  colSpan?: number;
  /** Props for the collapse toggle, such as a data attribute. */
  toggleProps?: Omit<ComponentProps<'button'>, 'children' | 'onClick'> & Dataset;
};

/** The band that heads a group of rows. It names the group, counts its rows and collapses them. */
export function GroupHeader({
  name,
  count,
  glyph,
  actions,
  expanded,
  onExpandedChange,
  controls,
  as = 'div',
  colSpan = 1,
  toggleProps,
  className,
  ...rest
}: GroupHeaderProps) {
  const band = (
    <div {...rest} className={cx(s.root, className)}>
      <span className={s.label}>
        {glyph !== undefined && renderGlyph(glyph)}
        <span className={s.name}>{name}</span>
        {count !== undefined && <span className={s.count}>{count}</span>}
      </span>
      <span className={s.end}>
        {actions && <span className={s.actions}>{actions}</span>}
        <button
          type="button"
          aria-label={`Collapse ${name}`}
          {...toggleProps}
          className={cx(s.toggle, toggleProps?.className)}
          aria-expanded={expanded}
          aria-controls={controls}
          onClick={() => onExpandedChange?.(!expanded)}
        >
          <Icon name="chevron-down" />
        </button>
      </span>
    </div>
  );
  if (as === 'div') return band;
  return (
    <tr className={s.row}>
      <th className={s.cell} scope="rowgroup" colSpan={colSpan}>
        {band}
      </th>
    </tr>
  );
}
