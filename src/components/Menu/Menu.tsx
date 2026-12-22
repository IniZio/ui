import { ContextMenu as BaseContextMenu } from '@base-ui/react/context-menu';
import { Menu as BaseMenu } from '@base-ui/react/menu';
import type { BaseUIEvent } from '@base-ui/react/types';
import {
  createContext,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';
import { cx } from '../../cx';
import { useInstant } from '../../motion';
import { useNarrow } from '../../narrow';
import { holdsName, renderGlyph, type GlyphSlot } from '../../glyph-slot';
import { Icon } from '../Icon';
import { Kbd } from '../Kbd';
import s from './Menu.module.css';

export type MenuProps = {
  /** The button that opens the menu. It gets the menu's ARIA state and focus back on close. */
  trigger: ReactElement;
  /** MenuItem, MenuSeparator, MenuGroup and MenuSubmenu elements, in order. */
  children: ReactNode;
  /** Whether the menu is shown, for a controlled menu. */
  open?: boolean;
  /** Whether the menu starts shown, for an uncontrolled menu. */
  defaultOpen?: boolean;
  /** Called with the next open state when the user opens or closes the menu. */
  onOpenChange?: (open: boolean) => void;
  /** Classes added to the popup after its own, to place it, such as a max width. */
  className?: string;
};

export type ContextMenuProps = Omit<MenuProps, 'trigger'> & {
  /** The area the menu belongs to, such as a table row or a tile. A right-click, a long press, or Shift+F10 or the ContextMenu key while it has focus opens the menu at that point. It is rendered as given, with the handlers added. */
  target: ReactElement;
};

/** The open submenus of a menu, in the order they opened, each with the function that closes it. */
const OpenSubmenus = createContext<Map<string, () => void> | null>(null);

type Details = { reason: string; cancel: () => void };

/**
 * The data-instant prop of a popup opened or closed from the keyboard, which then shows and hides at once.
 * It replaces Base UI's own, which reads a right-click as a keyboard click (its contextmenu event has detail 0).
 */
const instantProps = (instant: boolean) => ({ 'data-instant': instant ? '' : undefined });

/**
 * The open state of a top menu. On a phone a scrim tap closes the top sheet alone, so a submenu
 * closes and its menu stays. Tab closes the whole menu and focus goes back to what opened it, as the
 * plain-HTML menu does, rather than on to the next element on the page. Opened or closed from the
 * keyboard it does not animate.
 */
function useSheetLayers({
  open,
  defaultOpen = false,
  onOpenChange,
}: Omit<MenuProps, 'trigger' | 'children'>) {
  const [own, setOwn] = useState(defaultOpen);
  const shown = open ?? own;
  const instant = useInstant(shown);
  const [submenus] = useState(() => new Map<string, () => void>());
  const actions = useRef<BaseMenu.Root.Actions | null>(null);
  const closeOnTab = (event: KeyboardEvent) => {
    if (event.key !== 'Tab') return;
    event.preventDefault();
    actions.current?.close();
  };
  const narrow = useNarrow();
  const change = (next: boolean, details: Details) => {
    const top = [...submenus.values()].at(-1);
    if (!next && narrow && details.reason === 'outside-press' && top) {
      details.cancel();
      top();
      return;
    }
    setOwn(next);
    onOpenChange?.(next);
  };
  return { shown, instant, submenus, change, actions, closeOnTab };
}

/**
 * Focuses a context menu's popup in the task that opened it. Base UI moves focus a frame later, so a
 * key pressed at once, as ArrowDown right after Shift+F10, would land on the target and be lost. It
 * runs after Base UI has recorded the target to return focus to and has queued its own focus check,
 * which then sees focus inside the popup and leaves it there.
 */
function FocusOnOpen({ popup }: { popup: RefObject<HTMLDivElement | null> }) {
  useLayoutEffect(() => {
    queueMicrotask(() => {
      const element = popup.current;
      if (element && !element.contains(element.ownerDocument.activeElement)) {
        element.focus({ preventScroll: true });
      }
    });
  }, [popup]);
  return null;
}

/**
 * Base UI handles a context menu as a submenu of its target, so Left or Right on one of its own items
 * would close it. It is a top menu, where those keys do nothing.
 */
function keepContextMenuOnCrossKey(event: BaseUIEvent<KeyboardEvent>) {
  const own = (event.target as Element).closest('[role="menu"]') === event.currentTarget;
  if (own && (event.key === 'ArrowLeft' || event.key === 'ArrowRight'))
    event.preventBaseUIHandler();
}

/** Near the bottom edge a context menu sits above the pointer, and near the right edge to its left, rather than over it. */
const POINTER_FLIP = { side: 'flip', align: 'flip', fallbackAxisSide: 'none' } as const;

/** The scrim, the place and the popup of a top menu. A menu sits under its trigger; a context menu sits at the point it was opened at. */
function Layers({
  anchor,
  instant,
  submenus,
  onKeyDown,
  className,
  children,
}: {
  anchor: 'trigger' | 'point';
  instant: boolean;
  submenus: Map<string, () => void>;
  onKeyDown: (event: KeyboardEvent) => void;
  className?: string;
  children: ReactNode;
}) {
  const popupRef = useRef<HTMLDivElement>(null);
  const popup = (
    <BaseMenu.Popup
      ref={popupRef}
      className={cx(s.popup, className)}
      onKeyDown={(event) => {
        onKeyDown(event);
        if (anchor === 'point') keepContextMenuOnCrossKey(event);
      }}
      {...instantProps(instant)}
    >
      <OpenSubmenus.Provider value={submenus}>{children}</OpenSubmenus.Provider>
    </BaseMenu.Popup>
  );
  return (
    <BaseMenu.Portal>
      <BaseMenu.Backdrop className={s.backdrop} />
      {anchor === 'point' ? (
        <>
          <BaseContextMenu.Positioner
            className={s.positioner}
            sideOffset={0}
            alignOffset={0}
            collisionAvoidance={POINTER_FLIP}
          >
            {popup}
          </BaseContextMenu.Positioner>
          <FocusOnOpen popup={popupRef} />
        </>
      ) : (
        <BaseMenu.Positioner className={s.positioner} side="bottom" align="start" sideOffset={4}>
          {popup}
        </BaseMenu.Positioner>
      )}
    </BaseMenu.Portal>
  );
}

/** A list of actions that floats under its trigger, or rises as a bottom sheet on a phone. Built on Base UI. */
export function Menu({ trigger, children, open, defaultOpen, onOpenChange, className }: MenuProps) {
  const { shown, instant, submenus, change, actions, closeOnTab } = useSheetLayers({
    open,
    defaultOpen,
    onOpenChange,
  });
  return (
    <BaseMenu.Root modal={false} open={shown} onOpenChange={change} actionsRef={actions}>
      <BaseMenu.Trigger render={trigger} />
      <Layers
        anchor="trigger"
        instant={instant}
        submenus={submenus}
        onKeyDown={closeOnTab}
        className={className}
      >
        {children}
      </Layers>
    </BaseMenu.Root>
  );
}

/** The same list of actions, opened at the pointer over its target instead of under a button, as a right-click on a row does. On a phone it is the same bottom sheet. Built on Base UI. */
export function ContextMenu({
  target,
  children,
  open,
  defaultOpen,
  onOpenChange,
  className,
}: ContextMenuProps) {
  const { shown, instant, submenus, change, actions, closeOnTab } = useSheetLayers({
    open,
    defaultOpen,
    onOpenChange,
  });
  return (
    <BaseContextMenu.Root open={shown} onOpenChange={change} actionsRef={actions}>
      <BaseContextMenu.Trigger render={target} />
      <Layers
        anchor="point"
        instant={instant}
        submenus={submenus}
        onKeyDown={closeOnTab}
        className={className}
      >
        {children}
      </Layers>
    </BaseContextMenu.Root>
  );
}

type RowProps = {
  /** A glyph before the label, by name, or a node such as an extra small Avatar. A node is hidden from assistive technology, since the label already names the item. */
  icon?: GlyphSlot;
  /** The item's label. */
  children: ReactNode;
  /** A second line under the label in muted small text, saying what the choice does. */
  description?: ReactNode;
  /** The setting the item shows, in muted text before any shortcut, such as "10 min". */
  value?: ReactNode;
  /** Keys of the shortcut that does the same thing, shown after the label as plain text. */
  shortcut?: readonly string[];
  /** Shows the item but ignores activation. */
  disabled?: boolean;
};

export type MenuItemProps = RowProps & {
  /** danger marks an action that destroys data. */
  tone?: 'default' | 'danger';
  /** Runs when the item is activated by click, Enter or Space. The menu then closes. */
  onClick?: () => void;
};

function Row({
  icon,
  children,
  description,
  value,
  shortcut,
  end,
}: Pick<RowProps, 'icon' | 'children' | 'description' | 'value' | 'shortcut'> & {
  end?: ReactNode;
}) {
  return (
    <>
      {icon !== undefined &&
        (holdsName(icon) ? (
          renderGlyph(icon)
        ) : (
          <span className={s.lead} aria-hidden="true">
            {icon}
          </span>
        ))}
      <span className={s.label}>
        {children}
        {description !== undefined && <span className={s.description}>{description}</span>}
      </span>
      {value !== undefined && <span className={s.value}>{value}</span>}
      {shortcut && (
        <span className={s.shortcut} aria-hidden="true">
          {shortcut.map((key) => (
            <Kbd key={key}>{key}</Kbd>
          ))}
        </span>
      )}
      {end}
    </>
  );
}

/** One action in a Menu. */
export function MenuItem({
  children,
  icon,
  description,
  value,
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
      <Row icon={icon} description={description} value={value} shortcut={shortcut}>
        {children}
      </Row>
    </BaseMenu.Item>
  );
}

export type MenuSubmenuProps = Pick<RowProps, 'icon' | 'value' | 'disabled'> & {
  /** The label of the item that opens the submenu. It also names the submenu. */
  label: string;
  /** The submenu's items: MenuItem, MenuCheckboxItem, MenuRadioGroup, MenuSeparator and MenuGroup elements. */
  children: ReactNode;
};

/** An item that opens a second menu beside it, or a second sheet over the first on a phone. ArrowRight opens it and ArrowLeft closes it. On a phone a tap opens it and hover does not. */
export function MenuSubmenu({ label, icon, value, disabled, children }: MenuSubmenuProps) {
  const narrow = useNarrow();
  const id = useId();
  const submenus = useContext(OpenSubmenus);
  const [open, setOpen] = useState(false);
  const instant = useInstant(open);
  const change = (next: boolean) => {
    setOpen(next);
    if (next) submenus?.set(id, () => change(false));
    else submenus?.delete(id);
  };
  return (
    <BaseMenu.SubmenuRoot open={open} onOpenChange={change}>
      <BaseMenu.SubmenuTrigger
        className={s.item}
        data-tone="default"
        disabled={disabled}
        openOnHover={!narrow}
      >
        <Row icon={icon} value={value} end={<Icon name="chevron-right" className={s.chevron} />}>
          {label}
        </Row>
      </BaseMenu.SubmenuTrigger>
      <BaseMenu.Portal>
        <BaseMenu.Positioner className={s.positioner} sideOffset={-4} alignOffset={-4}>
          <BaseMenu.Popup className={s.popup} data-submenu="" {...instantProps(instant)}>
            {children}
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.SubmenuRoot>
  );
}

function Tick() {
  return (
    <BaseMenu.CheckboxItemIndicator keepMounted className={s.check}>
      <Icon name="tick" />
    </BaseMenu.CheckboxItemIndicator>
  );
}

export type MenuCheckboxItemProps = RowProps & {
  /** Whether the item is ticked, for a controlled item. */
  checked?: boolean;
  /** Whether the item starts ticked, for an uncontrolled item. */
  defaultChecked?: boolean;
  /** Called with the next state when the item is toggled. The menu stays open. */
  onCheckedChange?: (checked: boolean) => void;
};

/** An item that switches a setting on or off, with a tick at the end while it is on. */
export function MenuCheckboxItem({
  children,
  icon,
  description,
  value,
  shortcut,
  disabled,
  checked,
  defaultChecked,
  onCheckedChange,
}: MenuCheckboxItemProps) {
  return (
    <BaseMenu.CheckboxItem
      className={s.item}
      data-tone="default"
      disabled={disabled}
      checked={checked}
      defaultChecked={defaultChecked}
      onCheckedChange={onCheckedChange ? (next) => onCheckedChange(next) : undefined}
      aria-keyshortcuts={shortcut?.join('+')}
    >
      <Row icon={icon} description={description} value={value} shortcut={shortcut} end={<Tick />}>
        {children}
      </Row>
    </BaseMenu.CheckboxItem>
  );
}

export type MenuRadioGroupProps = {
  /** Heading shown above the items. Its text is the group's accessible name. */
  label?: ReactNode;
  /** The value of the selected item, for a controlled group. */
  value?: string;
  /** The value of the item selected first, for an uncontrolled group. */
  defaultValue?: string;
  /** Called with the value of the item the user selected. The menu stays open. */
  onValueChange?: (value: string) => void;
  /** The group's MenuRadioItem elements. */
  children: ReactNode;
  /** Classes on the group element, to lay out its items. */
  className?: string;
};

/** Radio items under an optional heading. One item is selected at a time. */
export function MenuRadioGroup({
  label,
  value,
  defaultValue,
  onValueChange,
  children,
  className,
}: MenuRadioGroupProps) {
  const id = useId();
  return (
    <BaseMenu.RadioGroup
      className={cx(s.group, className)}
      value={value}
      defaultValue={defaultValue}
      onValueChange={onValueChange ? (next) => onValueChange(String(next)) : undefined}
      aria-labelledby={label ? id : undefined}
    >
      {label ? (
        <div className={s.heading} id={id} aria-hidden="true">
          {label}
        </div>
      ) : null}
      {children}
    </BaseMenu.RadioGroup>
  );
}

export type MenuRadioItemProps = Omit<RowProps, 'value'> & {
  /** The value the group reports when this item is selected. */
  value: string;
  /** A muted note after the label, such as "Latest". It is separate from `value`, which the group reports, and it is part of the item's name. */
  note?: ReactNode;
};

/** One choice in a MenuRadioGroup, with a tick at the end while it is selected. */
export function MenuRadioItem({
  children,
  icon,
  description,
  value,
  note,
  shortcut,
  disabled,
}: MenuRadioItemProps) {
  return (
    <BaseMenu.RadioItem
      className={s.item}
      data-tone="default"
      value={value}
      disabled={disabled}
      aria-keyshortcuts={shortcut?.join('+')}
    >
      <Row
        icon={icon}
        description={description}
        value={note}
        shortcut={shortcut}
        end={
          <BaseMenu.RadioItemIndicator keepMounted className={s.check}>
            <Icon name="tick" />
          </BaseMenu.RadioItemIndicator>
        }
      >
        {children}
      </Row>
    </BaseMenu.RadioItem>
  );
}

/** A hairline between groups of items. */
export function MenuSeparator() {
  return <BaseMenu.Separator className={s.separator} />;
}

export type MenuGroupProps = {
  /** Heading shown above the items. Its text is the group's accessible name. */
  label: ReactNode;
  /** The group's MenuItem elements. */
  children: ReactNode;
  /** Classes on the group element, to lay out its items. */
  className?: string;
};

/** Items under a small heading. */
export function MenuGroup({ label, children, className }: MenuGroupProps) {
  return (
    <BaseMenu.Group className={cx(s.group, className)}>
      <BaseMenu.GroupLabel className={s.heading}>{label}</BaseMenu.GroupLabel>
      {children}
    </BaseMenu.Group>
  );
}
