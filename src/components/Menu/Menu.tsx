import { Menu as BaseMenu } from '@base-ui/react/menu';
import type { ReactElement, ReactNode } from 'react';
import { Icon, type GlyphName } from '../Icon';
import { Kbd } from '../Kbd';
import s from './Menu.module.css';

export type MenuProps = {
  /** The button that opens the menu. It gets the menu's ARIA state and focus back on close. */
  trigger: ReactElement;
  /** MenuItem, MenuSeparator and MenuGroup elements, in order. */
  children: ReactNode;
  /** Whether the menu is shown, for a controlled menu. */
  open?: boolean;
  /** Whether the menu starts shown, for an uncontrolled menu. */
  defaultOpen?: boolean;
  /** Called with the next open state when the user opens or closes the menu. */
  onOpenChange?: (open: boolean) => void;
};

/** A list of actions that floats under its trigger. Built on Base UI. */
export function Menu({ trigger, children, open, defaultOpen, onOpenChange }: MenuProps) {
  return (
    <BaseMenu.Root
      modal={false}
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={onOpenChange ? (next) => onOpenChange(next) : undefined}
    >
      <BaseMenu.Trigger render={trigger} />
      <BaseMenu.Portal>
        <BaseMenu.Positioner className={s.positioner} side="bottom" align="start" sideOffset={4}>
          <BaseMenu.Popup className={s.popup}>{children}</BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  );
}

export type MenuItemProps = {
  /** The item's label. */
  children: ReactNode;
  /** A glyph before the label. */
  icon?: GlyphName;
  /** Keys of the shortcut that does the same thing, shown after the label. */
  shortcut?: readonly string[];
  /** danger marks an action that destroys data. */
  tone?: 'default' | 'danger';
  /** Shows the item but ignores activation. */
  disabled?: boolean;
  /** Runs when the item is activated by click, Enter or Space. The menu then closes. */
  onClick?: () => void;
};

/** One action in a Menu. */
export function MenuItem({
  children,
  icon,
  shortcut,
  tone = 'default',
  disabled,
  onClick,
}: MenuItemProps) {
  return (
    <BaseMenu.Item
      className={s.item}
      data-tone={tone}
      disabled={disabled}
      onClick={onClick}
      aria-keyshortcuts={shortcut?.join('+')}
    >
      {icon && <Icon name={icon} />}
      <span className={s.label}>{children}</span>
      {shortcut && (
        <span className={s.shortcut} aria-hidden="true">
          {shortcut.map((key) => (
            <Kbd key={key}>{key}</Kbd>
          ))}
        </span>
      )}
    </BaseMenu.Item>
  );
}

/** A hairline between groups of items. */
export function MenuSeparator() {
  return <BaseMenu.Separator className={s.separator} />;
}

export type MenuGroupProps = {
  /** Heading shown above the items and used as the group's accessible name. */
  label: string;
  /** The group's MenuItem elements. */
  children: ReactNode;
};

/** Items under a small heading. */
export function MenuGroup({ label, children }: MenuGroupProps) {
  return (
    <BaseMenu.Group className={s.group}>
      <BaseMenu.GroupLabel className={s.heading}>{label}</BaseMenu.GroupLabel>
      {children}
    </BaseMenu.Group>
  );
}
