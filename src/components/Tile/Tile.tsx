import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../../cx';
import s from './Tile.module.css';

export type TileProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** The picture of the item, such as an img or a scaled iframe. It sits in a 16 by 10 frame with the framed shadow, and a lone glyph sits in its middle at 32px. Leave it out for an item with no picture, such as a folder: the frame then holds the glyph. */
  thumbnail?: ReactNode;
  /** The item's kind, such as a code or folder glyph. It sits before the name on the name's line, or in the frame when there is no thumbnail. */
  glyph?: ReactNode;
  /** The item's name, on one line, cut short where it does not fit. */
  name: ReactNode;
  /** Muted text under the name, such as a version and a time, on one line. */
  meta?: ReactNode;
  /** Controls at the end of the name line, such as the item's menu button. */
  actions?: ReactNode;
  /** Draws the selected fill. Give the tile a role that takes aria-selected, such as option, and it also sets aria-selected. */
  selected?: boolean;
};

/** One item of a grid view: a framed thumbnail over its name and meta. It fills on hover and press, and takes the soft selected fill. */
export function Tile({
  thumbnail,
  glyph,
  name,
  meta,
  actions,
  selected = false,
  className,
  ...rest
}: TileProps) {
  return (
    <div
      {...rest}
      className={cx(s.root, className)}
      data-selected={selected ? '' : undefined}
      aria-selected={rest.role ? selected : undefined}
    >
      <div className={s.frame}>{thumbnail ?? glyph}</div>
      <div className={s.label}>
        {thumbnail !== undefined && glyph !== undefined && <span className={s.glyph}>{glyph}</span>}
        <span className={s.text}>
          <span className={s.name}>{name}</span>
          {meta !== undefined && <span className={s.meta}>{meta}</span>}
        </span>
        {actions !== undefined && <span className={s.actions}>{actions}</span>}
      </div>
    </div>
  );
}

export type TileGridProps = ComponentProps<'div'> & {
  /** default fits 200px columns, compact 160px, such as beside a preview pane. Either way the grid fits as many as its own width holds, 12px apart, and never fewer than two. */
  density?: 'default' | 'compact';
};

/** Lays tiles out in as many equal columns as its width holds, reflowing when its container narrows. */
export function TileGrid({ density = 'default', className, ...rest }: TileGridProps) {
  return (
    <div
      {...rest}
      className={cx(s.grid, className)}
      data-density={density === 'compact' ? density : undefined}
    />
  );
}
