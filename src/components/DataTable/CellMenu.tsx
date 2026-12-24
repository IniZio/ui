import type { ReactNode } from 'react';
import type { GlyphName } from '../Icon';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { Menu } from '../Menu';
import s from './DataTable.module.css';

type CellMenuProps = {
  label: string;
  icon: GlyphName;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Makes the items. It runs only while the menu shows. */
  items: () => ReactNode;
};

/**
 * A menu button for a cell. The menu itself exists only while it is open, since a table draws one of
 * these for each row in view. It hangs from a button laid over the visible one, which also takes the
 * press that closes it.
 */
export function CellMenu({ label, icon, open, onOpenChange, items }: CellMenuProps) {
  return (
    <span className={s.menu} data-open={open ? '' : undefined}>
      <Button
        variant="quiet"
        size="sm"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        tabIndex={-1}
        onClick={() => onOpenChange(true)}
      >
        <Icon name={icon} />
      </Button>
      {open && (
        <Menu
          open
          onOpenChange={onOpenChange}
          trigger={
            <button
              type="button"
              className={s.menuAnchor}
              data-anchor=""
              tabIndex={-1}
              aria-hidden="true"
            />
          }
        >
          {items()}
        </Menu>
      )}
    </span>
  );
}
