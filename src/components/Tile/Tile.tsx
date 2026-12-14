import {
  createContext,
  use,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { tileKey } from '../../behaviour/tile-select';
import { cx } from '../../cx';
import { nextSelection, type SelectionGesture } from '../../selection';
import s from './Tile.module.css';

/** The tiles a person can select, kept by the product, as a table's selection is. Each selectable Tile names its value. */
export type TileSelection = {
  /** Every selectable tile's value, in the order the tiles show. Shift ranges and select all read it. */
  tiles: readonly string[];
  /** The values selected now. */
  selected: ReadonlySet<string>;
  /** Called with the values to select after a click or a key. */
  onSelectedChange: (selected: ReadonlySet<string>) => void;
  /** Called with a tile's value when Enter or a double click opens it. */
  onActivate?: (tile: string) => void;
};

type TileModel = {
  selection: TileSelection;
  /** The tile that is the tab stop. */
  stop: string | undefined;
  apply: (gesture: SelectionGesture<string>) => void;
  /** Makes the tile the tab stop and focuses it. */
  focus: (tile: string) => void;
  place: (tile: string, element: HTMLDivElement | null) => void;
  /** The selectable tiles on the page now, in order, with their elements. */
  shown: () => [string, HTMLDivElement][];
};

const TileContext = createContext<TileModel | null>(null);

function useTileModel(selection: TileSelection | undefined): TileModel | null {
  const anchor = useRef<string | undefined>(undefined);
  const elements = useRef(new Map<string, HTMLDivElement>());
  const [focused, setFocused] = useState<string | undefined>(undefined);
  if (!selection) return null;
  const { tiles, selected, onSelectedChange } = selection;
  return {
    selection,
    stop:
      focused !== undefined && tiles.includes(focused)
        ? focused
        : (tiles.find((tile) => selected.has(tile)) ?? tiles[0]),
    apply(gesture) {
      const next = nextSelection(tiles, { selected, anchor: anchor.current }, gesture);
      anchor.current = next.anchor;
      onSelectedChange(next.selected);
    },
    focus(tile) {
      setFocused(tile);
      elements.current.get(tile)?.focus();
    },
    place(tile, element) {
      if (element) elements.current.set(tile, element);
      else elements.current.delete(tile);
    },
    shown: () =>
      tiles.flatMap((tile) => {
        const element = elements.current.get(tile);
        return element ? [[tile, element] as [string, HTMLDivElement]] : [];
      }),
  };
}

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
  /** The tile's value in a grid with selection. The grid then sets selected, the option role and the tile's tab stop. A tile whose value is not in the selection's tiles is not selectable. */
  value?: string;
};

/** A press inside one of these is the control's own, so it leaves the selection alone. */
const CONTROL =
  'a, button, input, select, textarea, label, [role="button"], [contenteditable="true"]';

function SelectableTile({
  model,
  value,
  ...rest
}: Omit<TileProps, 'selected'> & { model: TileModel; value: string }) {
  const { selection, apply, focus } = model;
  const onClick = (event: MouseEvent<HTMLDivElement>) => {
    rest.onClick?.(event);
    const control = (event.target as Element).closest(CONTROL);
    if (event.defaultPrevented || (control && event.currentTarget.contains(control))) return;
    apply({
      type: 'pick',
      item: value,
      toggle: event.metaKey || event.ctrlKey,
      extend: event.shiftKey,
    });
    focus(value);
  };
  const onDoubleClick = (event: MouseEvent<HTMLDivElement>) => {
    rest.onDoubleClick?.(event);
    const control = (event.target as Element).closest(CONTROL);
    if (event.defaultPrevented || (control && event.currentTarget.contains(control))) return;
    selection.onActivate?.(value);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    rest.onKeyDown?.(event);
    if (event.defaultPrevented || event.target !== event.currentTarget) return;
    const shown = model.shown();
    const at = shown.findIndex(([tile]) => tile === value);
    const boxes = shown.map(([, element]) => element.getBoundingClientRect());
    const key = tileKey(event.nativeEvent, boxes, at);
    if (!key) return;
    event.preventDefault();
    const named = (gesture: SelectionGesture<number>): SelectionGesture<string> =>
      gesture.type === 'pick' ? { ...gesture, item: shown[gesture.item]?.[0] ?? value } : gesture;
    if (key.type === 'activate') return selection.onActivate?.(value);
    if (key.type === 'select') return apply(named(key.gesture));
    const to = shown[key.to]?.[0];
    if (to === undefined || to === value) return;
    focus(to);
    if (key.gesture) apply(named(key.gesture));
  };
  return (
    <Tile
      {...rest}
      ref={(element: HTMLDivElement | null) => {
        model.place(value, element);
        return () => model.place(value, null);
      }}
      role="option"
      tabIndex={model.stop === value ? 0 : -1}
      selected={selection.selected.has(value)}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onKeyDown={onKeyDown}
    />
  );
}

/** One item of a grid view: a framed thumbnail over its name and meta. It fills on hover and press, and takes the soft selected fill. */
export function Tile({
  thumbnail,
  glyph,
  name,
  meta,
  actions,
  selected = false,
  value,
  className,
  ...rest
}: TileProps) {
  const model = use(TileContext);
  if (model && value !== undefined && model.selection.tiles.includes(value))
    return (
      <SelectableTile
        {...rest}
        model={model}
        value={value}
        className={className}
        thumbnail={thumbnail}
        glyph={glyph}
        name={name}
        meta={meta}
        actions={actions}
      />
    );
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
  /**
   * Makes the tiles selectable, as a table's rows are. A click selects one tile, Cmd or Ctrl adds or drops one,
   * Shift selects a range. The tiles are one tab stop: Left and Right step in reading order, Up and Down move a
   * row in the columns the grid shows at its width, Home and End go to the ends, and the selection follows.
   * Shift extends it, Cmd or Ctrl moves focus alone, Space toggles the focused tile, Cmd or Ctrl A selects
   * every tile and Escape clears them. Enter or a double click calls onActivate. Give each Tile its value.
   */
  selection?: TileSelection;
};

/** Lays tiles out in as many equal columns as its width holds, reflowing when its container narrows. With a selection it is a listbox of its tiles. */
export function TileGrid({ density = 'default', selection, className, ...rest }: TileGridProps) {
  const model = useTileModel(selection);
  const grid = (
    <div
      role={model ? 'listbox' : undefined}
      aria-multiselectable={model ? true : undefined}
      {...rest}
      className={cx(s.grid, className)}
      data-density={density === 'compact' ? density : undefined}
      data-selectable={model ? '' : undefined}
    />
  );
  return model ? <TileContext value={model}>{grid}</TileContext> : grid;
}
