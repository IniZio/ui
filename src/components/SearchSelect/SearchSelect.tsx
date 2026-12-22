import { Combobox } from '@base-ui/react/combobox';
import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { cx } from '../../cx';
import { useInstant } from '../../motion';
import { useNarrow } from '../../narrow';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { Input } from '../Input/Input';
import s from './SearchSelect.module.css';

export type SearchSelectItem = {
  /** What onValueChange reports when the item is chosen. */
  value: string;
  /** The item's text. It is also what the search field matches, and what the trigger shows once chosen. */
  label: string;
  /** A short muted note at the end of the row, such as "Read-only". It is not searched. */
  note?: string;
  /** Shows the item but it cannot be chosen. */
  disabled?: boolean;
};

type SearchSelectOwn = {
  /** The choices, in order. */
  items: readonly SearchSelectItem[];
  /** The value of the chosen item, or null for none. */
  value: string | null;
  /** Called with the value of the item the user chose. The list then closes. */
  onValueChange: (value: string) => void;
  /** Names the trigger and the popup for assistive technology. */
  label: string;
  /** The trigger's text while nothing is chosen. */
  placeholder?: string;
  /** The hint in the search field. */
  searchPlaceholder?: string;
  /** The number of items from which the search field shows. Fewer items, and no onSearchChange, leave it out. */
  searchFrom?: number;
  /** Called with the text typed in the search field. The part then does not filter: the caller supplies the items that match. */
  onSearchChange?: (query: string) => void;
  /** The items are on their way, so the rows are dimmed and the list is marked busy. */
  loading?: boolean;
  /** A line under the list, such as "Showing 60 of 65. Type to narrow." */
  status?: ReactNode;
  /** What the list shows when no item matches. */
  empty?: ReactNode;
  /** Content under a hairline at the bottom of the popup, such as a link to manage the choices. */
  footer?: ReactNode;
  /** Trigger height, as Button's. */
  size?: 'sm' | 'md';
  /** Shows the trigger but ignores activation. */
  disabled?: boolean;
};

/** The props the part takes, and the rest of a span's, which go to the root with its className after the part's own. */
export type SearchSelectProps = Omit<ComponentProps<'span'>, keyof SearchSelectOwn | 'children'> &
  SearchSelectOwn;

/** The form input Base UI renders beside the root takes an inline style, which a page with a strict CSP does not allow. React writes it again after a render, so it is cleared on each change. */
function hideFormInput(id: string) {
  const input = document.getElementById(`${id}-hidden-input`);
  if (!input || !s.form) return undefined;
  const clear = () => {
    if (input.hasAttribute('style')) input.removeAttribute('style');
  };
  clear();
  input.classList.add(s.form);
  const watcher = new MutationObserver(clear);
  watcher.observe(input, { attributes: true, attributeFilter: ['style'] });
  return () => watcher.disconnect();
}

/**
 * Makes the keys of the list wrap, and keeps Enter to picking. Base UI steps from the last row to the
 * search field before the first, and its Enter closes the popup when no row is highlighted.
 */
function listKeys(event: KeyboardEvent<HTMLElement>) {
  const options = [...event.currentTarget.querySelectorAll('[role="option"]')];
  const at = options.findIndex((option) => option.hasAttribute('data-highlighted'));
  if (event.key === 'Enter' && (at < 0 || options[at]?.hasAttribute('data-disabled'))) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  const end = event.key === 'ArrowDown' && at === options.length - 1;
  const start = event.key === 'ArrowUp' && at === 0;
  if (!end && !start) return;
  event.preventDefault();
  event.stopPropagation();
  event.target.dispatchEvent(
    new KeyboardEvent('keydown', { key: end ? 'Home' : 'End', bubbles: true, cancelable: true }),
  );
}

/** The trigger's width as --os-search-select-anchor, which the popup is at least as wide as. */
const reach = (trigger: HTMLElement | null): CSSProperties => ({
  ['--os-search-select-anchor' as string]: `${trigger?.offsetWidth ?? 0}px`,
});

/**
 * A button that shows the current choice and opens a list to pick another from, with a search field
 * above the rows once there are many. Under 640px wide the list rises as a bottom sheet. Built on
 * Base UI's combobox, with the search field inside the popup.
 */
export function SearchSelect({
  items,
  value,
  onValueChange,
  label,
  placeholder = 'Select',
  searchPlaceholder = 'Search',
  searchFrom = 8,
  onSearchChange,
  loading = false,
  status,
  empty = 'No matches.',
  footer,
  size = 'md',
  disabled,
  className,
  ...rest
}: SearchSelectProps) {
  const narrow = useNarrow();
  const [open, setOpen] = useState(false);
  const instant = useInstant(open) ? '' : undefined;
  const trigger = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const actions = useRef<Combobox.Root.Actions>(null);
  /** Base UI moves Shift+Tab from the field to the trigger but leaves the popup open. */
  const popupKeys = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Tab' || !event.shiftKey || event.target !== field.current)
      return listKeys(event);
    event.preventDefault();
    actions.current?.close();
  };
  const id = useId();
  useLayoutEffect(() => hideFormInput(id));
  const known = useRef(new Map<string, SearchSelectItem>());
  for (const item of items) known.current.set(item.value, item);
  const current = value === null ? null : (known.current.get(value) ?? { value, label: value });
  const searchable = onSearchChange !== undefined || items.length >= searchFrom;
  return (
    <Combobox.Root
      id={id}
      actionsRef={actions}
      open={open}
      onOpenChange={setOpen}
      items={items}
      value={current}
      onValueChange={(next) => {
        if (next) onValueChange(next.value);
      }}
      isItemEqualToValue={(a, b) => a.value === b.value}
      filter={onSearchChange ? null : undefined}
      onInputValueChange={(query) => onSearchChange?.(query)}
      disabled={disabled}
    >
      <span {...rest} className={cx(s.root, className)}>
        <Combobox.Trigger
          ref={trigger}
          render={<Button variant="quiet" size={size} className={s.trigger} />}
          aria-label={label}
        >
          <span className={s.value} data-placeholder={current ? undefined : ''}>
            <Combobox.Value placeholder={placeholder}>
              {(item) => item?.label ?? placeholder}
            </Combobox.Value>
          </span>
          <Icon name="chevron-down" className={s.chevron} />
        </Combobox.Trigger>
      </span>
      <Combobox.Portal>
        <Combobox.Backdrop className={s.backdrop} />
        <Combobox.Positioner className={s.positioner} side="bottom" align="start" sideOffset={4}>
          <Combobox.Popup
            className={s.popup}
            data-instant={instant}
            style={() => reach(trigger.current)}
            aria-label={label}
            initialFocus={narrow ? false : undefined}
            onKeyDownCapture={popupKeys}
          >
            {searchable ? (
              <div className={s.search}>
                <Combobox.Input
                  ref={field}
                  render={<Input size="sm" />}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                />
              </div>
            ) : (
              <Combobox.Input
                ref={field}
                className={s.keys}
                readOnly
                aria-label={`${label} options`}
              />
            )}
            <Combobox.List
              className={s.list}
              aria-label={label}
              aria-busy={loading ? true : undefined}
            >
              {(item: SearchSelectItem) => (
                <Combobox.Item
                  key={item.value}
                  value={item}
                  disabled={item.disabled}
                  className={s.item}
                >
                  <span className={s.tick}>
                    <Combobox.ItemIndicator>
                      <Icon name="tick" />
                    </Combobox.ItemIndicator>
                  </span>
                  <span className={s.label}>{item.label}</span>
                  {item.note ? <span className={s.note}>{item.note}</span> : null}
                </Combobox.Item>
              )}
            </Combobox.List>
            <Combobox.Empty className={s.empty}>{loading ? null : empty}</Combobox.Empty>
            <Combobox.Status className={s.status}>{status}</Combobox.Status>
            {footer ? <div className={s.foot}>{footer}</div> : null}
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}
