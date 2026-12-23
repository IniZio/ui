import { Children, useLayoutEffect, type ComponentProps, type ReactNode } from 'react';
import { fadeRowsIn } from '../../behaviour/group-header';
import { cx } from '../../cx';
import type { Dataset } from '../../dataset';
import { renderGlyph, type GlyphSlot } from '../../glyph-slot';
import { useMoves } from '../../motion';
import { Icon } from '../Icon';
import s from './GroupHeader.module.css';

type GroupHeaderBase = Omit<ComponentProps<'div'>, 'children' | 'onToggle'> & {
  /** The group's name. It also names the collapse button. */
  name: string;
  /** How many rows the group holds. */
  count?: number;
  /** Muted small text right after the name and count, on the same line, such as "2 need review · 3 items". It ends in an ellipsis before the name does. */
  note?: ReactNode;
  /** A glyph before the name, by package name or as a node, such as a Status mark. */
  glyph?: GlyphSlot;
  /** Controls at the end of the band, such as IconButtons. The collapse toggle follows them. */
  actions?: ReactNode;
  /** band is a faint fill with a hairline above it and the name at the strong weight. plain has no fill, the name at the weight of body text, and a hairline under it, the line of a lined Table row. */
  surface?: 'band' | 'plain';
  /** div is a band in a list. row is a table row for the head of a row group, placed in a tbody. */
  as?: 'div' | 'row';
  /** How many columns the band spans when as is row. */
  colSpan?: number;
  /** Below 640px wide the note wraps instead of ending in an ellipsis, so the head grows with it, and the actions take a line of their own under it, at the start edge. Wider than that, and without it, the head is as it was. */
  wrap?: boolean;
  /** When as is row: the head stays at the top of the scrolling pane while its group's rows scroll, on the pane surface, below menus, and right under the column heads of a Table with stickyHead. The next sticky head covers it. Below 640px a phone list's heads stick with or without it. */
  sticky?: boolean;
};

type CollapsibleHead = {
  /** Whether the head collapses its rows. Leave it out for a head with a toggle. */
  collapsible?: true;
  /** Whether the group's rows are shown. The caller holds this state and hides the rows. */
  expanded: boolean;
  /** Called with the next state when the toggle is pressed. */
  onExpandedChange?: (expanded: boolean) => void;
  /** The id of the group's rows, or the ids of several rows separated by a space. It becomes aria-controls on the toggle. */
  controls: string;
  /** Props for the collapse toggle, such as a data attribute. */
  toggleProps?: Omit<ComponentProps<'button'>, 'children' | 'onClick'> & Dataset;
};

type StaticHead = {
  /** false is a head whose rows never collapse: it renders no toggle, so it has no state, no controlled rows and no toggle props. As a row it is as tall as the head height token under a finger too, since no tap target is left, unless it holds actions. */
  collapsible: false;
  expanded?: never;
  onExpandedChange?: never;
  controls?: never;
  toggleProps?: never;
};

export type GroupHeaderProps = GroupHeaderBase & (CollapsibleHead | StaticHead);

/** The band that heads a group of rows. It names the group, counts its rows and, unless collapsible is false, collapses them. */
export function GroupHeader({
  name,
  count,
  note,
  glyph,
  actions,
  surface = 'band',
  collapsible = true,
  expanded,
  onExpandedChange,
  controls,
  as = 'div',
  colSpan = 1,
  sticky = false,
  wrap = false,
  toggleProps,
  className,
  ...rest
}: GroupHeaderProps) {
  const moves = useMoves<boolean | undefined, HTMLTableRowElement>(expanded);
  const fades = as === 'row' && expanded === true && moves['data-moves'] === '';
  useLayoutEffect(() => {
    if (fades && controls) fadeRowsIn(controls);
  }, [fades, controls]);
  const band = (
    <div
      {...rest}
      className={cx(s.root, className)}
      data-collapsible={collapsible ? undefined : 'false'}
      data-surface={surface === 'plain' ? surface : undefined}
      data-wrap={wrap ? '' : undefined}
    >
      <span className={s.label}>
        {glyph !== undefined && renderGlyph(glyph)}
        <span className={s.name}>{name}</span>
        {count !== undefined && <span className={s.count}>{count}</span>}
        {Children.count(note) > 0 && <span className={s.note}>{note}</span>}
      </span>
      {(actions || collapsible) && (
        <span className={s.end}>
          {actions && <span className={s.actions}>{actions}</span>}
          {collapsible && (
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
          )}
        </span>
      )}
    </div>
  );
  if (as === 'div') return band;
  return (
    <tr {...moves} className={s.row} data-sticky={sticky ? '' : undefined}>
      <th className={s.cell} scope="rowgroup" colSpan={colSpan}>
        {band}
      </th>
    </tr>
  );
}
