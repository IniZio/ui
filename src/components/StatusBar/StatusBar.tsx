import type { ComponentProps, ReactNode } from 'react';
import { cx } from '../../cx';
import s from './StatusBar.module.css';

export type StatusBarProps = Omit<ComponentProps<'div'>, 'children'> & {
  /** Facts about the list above, such as "15 items". They read left to right, a dot between them, and are cut with an ellipsis when the row is short. */
  items: ReactNode[];
  /** Controls or notes at the far end, such as a size switch. They keep their width and sit 12px apart. */
  end?: ReactNode;
  /** Announce a change to the items to a screen reader. Leave it off for a count that changes as the person selects. */
  live?: boolean;
};

/** The thin bar under a list or grid that counts what is shown, with room at the end for a control or two. */
export function StatusBar({ items, end, live = false, className, ...rest }: StatusBarProps) {
  return (
    <div {...rest} role={live ? 'status' : undefined} className={cx(s.root, className)}>
      <div className={s.start}>
        {items.map((item, index) => (
          <span key={index} className={s.item}>
            {item}
          </span>
        ))}
      </div>
      {end ? <div className={s.end}>{end}</div> : null}
    </div>
  );
}
