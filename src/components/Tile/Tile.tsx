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
import type { FrameTarget } from '../../behaviour/frame-gesture';
import type { DragTarget, RowDrag, RowDrop } from '../../behaviour/row-drag';
import { tileKey } from '../../behaviour/tile-select';
import { typeOnto, type Typed } from '../../behaviour/type-ahead';
import { attachRef } from '../../attach-ref';
import { cx } from '../../cx';
import { nextSelection, type SelectionGesture } from '../../selection';
import { useFrame } from '../../use-frame';
import { useRowDrag } from '../../use-row-drag';
import type { TableTitleLink } from '../Table/Table';
import s from './Tile.module.css';

/** The tiles a person can select, kept by the product, as a table's selection is. Each selectable Tile names its value. A TileGroups holds one for the TileGrids inside it. */
export type TileSelection = {
  /** Every selectable tile's value, in the order the tiles show. Shift ranges and select all read it. */
  tiles: readonly string[];
  /** The values selected now. */
  selected: ReadonlySet<string>;
  /** Called with the values to select after a click or a key, and as a selection frame changes what it crosses. */
  onSelectedChange: (selected: ReadonlySet<string>) => void;
  /** Called with a tile's value when Enter or a double click opens it. */
  onActivate?: (tile: string) => void;
  /**
   * Dragging the mouse from blank space or a tile draws a frame that selects every tile whose box it
   * touches. Shift adds to the selection, Cmd or Ctrl toggles against it, and Escape puts it back. A plain
   * drag from a selected tile draws no frame, and neither does one from a tile's name or picture when drag is set:
   * either drags the selection instead. A click on blank space clears the selection. Mouse only.
   */
  frame?: boolean;
  /** Lets the mouse drag the selection. A press and move on a selected tile, or on the name or picture of an unselected one, which then becomes the selection, carries what the drag returns. A control in the tile never starts one. Not on a coarse pointer. */
  drag?: RowDrag;
  /** Lets a tile take what is dragged over it, from this grid or from outside it. A tile being dragged never takes it. */
  drop?: RowDrop;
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
  /** The word being typed. */
  typed: Typed;
  frameTarget: (surface: HTMLElement) => FrameTarget;
  dragTarget: (surface: HTMLElement) => DragTarget;
};

const TileContext = createContext<TileModel | null>(null);

/** Where a press on an unselected tile starts a drag: its name and its picture. */
const STARTS = `.${s.name}, .${s.frame}`;

function useTileModel(selection: TileSelection | undefined): TileModel | null {
  const anchor = useRef<string | undefined>(undefined);
  const elements = useRef(new Map<string, HTMLDivElement>());
  const [focused, setFocused] = useState<string | undefined>(undefined);
  const typed = useRef<Typed>({});
  if (!selection) return null;
  const { tiles, selected, onSelectedChange } = selection;
  const stop =
    focused !== undefined && tiles.includes(focused)
      ? focused
      : (tiles.find((tile) => selected.has(tile)) ?? tiles[0]);
  return {
    selection,
    stop,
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
    typed: typed.current,
    frameTarget(surface) {
      typed.current.word = undefined;
      const values = new Map<HTMLElement, string>();
      const valueOf = (element: HTMLElement) => values.get(element) ?? '';
      return {
        surface,
        frameClass: s.selectionFrame,
        hit: 'boxes',
        notStart: selection.drag ? `.${s.actions}, ${STARTS}` : `.${s.actions}`,
        items: () =>
          tiles.flatMap((tile) => {
            const element = elements.current.get(tile);
            if (element) values.set(element, tile);
            return element ? [element] : [];
          }),
        isSelected: (element) => selected.has(valueOf(element)),
        begin: () => setFocused(stop),
        select: (next) => onSelectedChange(new Set([...next].map(valueOf))),
        settle(element) {
          anchor.current = valueOf(element);
          setFocused(valueOf(element));
          element.focus({ preventScroll: true });
        },
      };
    },
    dragTarget(surface) {
      const shown = () =>
        tiles.flatMap((tile) => {
          const element = elements.current.get(tile);
          return element ? [[tile, element] as const] : [];
        });
      const valueOf = (element: HTMLElement) =>
        shown().find(([, one]) => one === element)?.[0] ?? '';
      return {
        surface,
        drag: selection.drag,
        drop: selection.drop,
        name: `.${s.name}`,
        starts: STARTS,
        notStart: `.${s.actions}`,
        chipClass: s.dragChip,
        items: () => shown().map(([, element]) => element),
        valueOf,
        isSelected: (element) => selected.has(valueOf(element)),
        select: onSelectedChange,
      };
    },
  };
}

export type TileProps = Omit<ComponentProps<'div'>, 'children'> &
  TableTitleLink & {
    /** The picture of the item, such as an img or a scaled iframe. It sits in a 16 by 10 frame with the framed shadow, and a lone glyph sits in its middle at 32px. Leave it out for an item with no picture, such as a folder: the frame then holds the glyph. */
    thumbnail?: ReactNode;
    /** The item's kind, such as a code or folder glyph. It sits before the name on the name's line, or in the frame when there is no thumbnail. */
    glyph?: ReactNode;
    /** The item's name, on one line, cut short where it does not fit. With an href it is a link that keeps the name's look and ellipsis, underlined on hover, and covers the whole name line, and on a touch screen the meta line too. In a grid with selection a press on it follows the link and leaves the selection alone, and it stays in the tab order, as a TableTitle's link does. The rest of the tile selects. */
    name: ReactNode;
    /** Muted text under the name, such as a version and a time, on one line. */
    meta?: ReactNode;
    /** Controls at the end of the name line, such as the item's menu button. In a grid with selection they are for the pointer and leave the tab order: the tiles are one tab stop, so put the tile in a ContextMenu with the same items, which opens on Shift+F10, the ContextMenu key and a right-click. */
    actions?: ReactNode;
    /** Draws the selected fill. Give the tile a role that takes aria-selected, such as gridcell, and it also sets aria-selected. */
    selected?: boolean;
    /** Draws the frame with no card, for an item that is a container with no picture, such as a folder. The 16 by 10 box keeps its size so rows line up, but it has no fill and no framed shadow, and the glyph in it is 56% of its height, up to 64px. */
    bare?: boolean;
    /** The tile's value in a grid with selection. The grid then sets selected, the gridcell role and the tile's tab stop. A tile whose value is not in the selection's tiles is not selectable. */
    value?: string;
    /** What the tile is called when a name is typed, for a tile whose name is not plain text. Leave it out to use the text of its name. Plain HTML: data-text-value. */
    textValue?: string;
  };

/** A press inside one of these is the control's own, so it leaves the selection alone. */
const CONTROL =
  'a, button, input, select, textarea, label, [role="button"], [contenteditable="true"]';

/** The controls in a selectable tile's actions, which leave the tab order to the tile. */
const ACTIONS = CONTROL.split(', ')
  .map((control) => `.${s.actions} ${control}`)
  .join(', ');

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
  const visit = (to: string) => {
    focus(to);
    apply({ type: 'pick', item: to });
  };
  const navigate = (event: KeyboardEvent<HTMLDivElement>) => {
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
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    rest.onKeyDown?.(event);
    if (event.defaultPrevented || event.target !== event.currentTarget) return;
    const typing = typeOnto(
      model.typed,
      event.nativeEvent,
      event.currentTarget,
      model.shown,
      `.${s.name}`,
      visit,
    );
    if (!typing) navigate(event);
  };
  return (
    <Tile
      {...rest}
      ref={(element: HTMLDivElement | null) => {
        model.place(value, element);
        for (const control of element?.querySelectorAll<HTMLElement>(ACTIONS) ?? [])
          control.tabIndex = -1;
        const release = attachRef(rest.ref, element);
        return () => {
          model.place(value, null);
          release();
        };
      }}
      role="gridcell"
      tabIndex={model.stop === value ? 0 : -1}
      selected={selection.selected.has(value)}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        rest.onPointerDown?.(event);
        model.typed.word = undefined;
      }}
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
  bare = false,
  selected = false,
  value,
  textValue,
  href,
  target,
  rel,
  download,
  hrefLang,
  referrerPolicy,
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
        bare={bare}
        textValue={textValue}
        href={href}
        target={target}
        rel={rel}
        download={download}
        hrefLang={hrefLang}
        referrerPolicy={referrerPolicy}
      />
    );
  return (
    <div
      {...rest}
      className={cx(s.root, className)}
      data-selected={selected ? '' : undefined}
      data-bare={bare ? '' : undefined}
      data-text-value={textValue}
      aria-selected={rest.role ? selected : undefined}
    >
      <div className={s.frame}>{thumbnail ?? glyph}</div>
      <div className={s.label}>
        {thumbnail !== undefined && glyph !== undefined && <span className={s.glyph}>{glyph}</span>}
        <span className={s.text}>
          <span className={s.name}>
            {href === undefined ? (
              name
            ) : (
              <a
                className={s.nameLink}
                href={href}
                target={target}
                rel={rel}
                download={download}
                hrefLang={hrefLang}
                referrerPolicy={referrerPolicy}
              >
                {name}
              </a>
            )}
          </span>
          {meta !== undefined && <span className={s.meta}>{meta}</span>}
        </span>
        {actions !== undefined && <span className={s.actions}>{actions}</span>}
      </div>
    </div>
  );
}

export type TileGridProps = ComponentProps<'div'> & {
  /** compact scales the column minimum of the size in use to 0.8, such as beside a preview pane: 160px with no size. Either way the grid fits as many columns as its own width holds, 12px apart, and never fewer than two. */
  density?: 'default' | 'compact';
  /** The column minimum, such as a person's choice of tile size: sm 140px, md 200px, lg 268px, and 200px with no size. Density scales it. */
  size?: 'sm' | 'md' | 'lg';
  /**
   * Makes the tiles selectable, as a table's rows are. A click selects one tile, Cmd or Ctrl adds or drops one,
   * Shift selects a range. The tiles are one tab stop: Left and Right step in reading order, Up and Down move a
   * row in the columns the grid shows at its width, Home and End go to the ends, and the selection follows.
   * Shift extends it, Cmd or Ctrl moves focus alone, Space toggles the focused tile, Cmd or Ctrl A selects
   * every tile and Escape clears them. Enter or a double click calls onActivate. Give each Tile its value.
   * Typing a name jumps to the next tile whose name starts with it and selects that tile alone, as an arrow does. Keys typed within 700 ms
   * extend the word and search from the current tile, and one letter typed again cycles through the tiles that start with it. A tile's title
   * is its name text, or its textValue. Space joins a word once it has started, and Escape, an arrow, Home, End or a press ends it. Nothing
   * moves while Cmd, Ctrl or Alt is held or a control in the tile has focus.
   * Leave it out in a TileGroups, which holds the selection of every grid inside it.
   */
  selection?: TileSelection;
};

/** Lays tiles out in as many equal columns as its width holds, reflowing when its container narrows. With a selection, or in a TileGroups, it is a grid whose tiles are its cells, in one row that wraps. */
export function TileGrid({
  density = 'default',
  size,
  selection,
  className,
  children,
  ...rest
}: TileGridProps) {
  const own = useTileModel(selection);
  const model = own ?? use(TileContext);
  const frame = own !== null && selection?.frame === true;
  const dragging = own !== null && (selection?.drag !== undefined || selection?.drop !== undefined);
  const framed = useFrame(frame, (surface) => (own as TileModel).frameTarget(surface), rest.ref);
  const ref = useRowDrag(dragging, (surface) => (own as TileModel).dragTarget(surface), framed);
  const grid = (
    <div
      role={model ? 'grid' : undefined}
      aria-multiselectable={model ? true : undefined}
      {...rest}
      ref={frame || dragging ? ref : rest.ref}
      className={cx(s.grid, className)}
      data-frame-select={frame ? '' : undefined}
      data-density={density === 'compact' ? density : undefined}
      data-size={size}
      data-selectable={model ? '' : undefined}
    >
      {model ? (
        <div role="row" className={s.row}>
          {children}
        </div>
      ) : (
        children
      )}
    </div>
  );
  return own ? <TileContext value={own}>{grid}</TileContext> : grid;
}

export type TileGroupsProps = ComponentProps<'div'> & {
  /** The tiles of every group, in the order they show across the groups, and the values selected. */
  selection: TileSelection;
};

/**
 * Several TileGrids under group headers that select as one grid, as a file browser groups its items by
 * date or kind. Put each group's header and its TileGrid inside, and name the grid by its header with
 * aria-labelledby. The tiles of every group are one tab stop. The arrows cross from one grid into the
 * next: Down from a group's last row goes to the nearest column of the next group's first row, Up
 * mirrors it, and Left and Right step on in reading order. Ranges, select all and Home and End span
 * every group.
 */
export function TileGroups({ selection, className, ...rest }: TileGroupsProps) {
  const model = useTileModel(selection);
  const frame = model !== null && selection.frame === true;
  const dragging = model !== null && (selection.drag !== undefined || selection.drop !== undefined);
  const framed = useFrame(frame, (surface) => (model as TileModel).frameTarget(surface), rest.ref);
  const ref = useRowDrag(dragging, (surface) => (model as TileModel).dragTarget(surface), framed);
  return (
    <TileContext value={model}>
      <div
        {...rest}
        ref={frame || dragging ? ref : rest.ref}
        className={cx(s.groups, className)}
        data-selectable=""
        data-frame-select={frame ? '' : undefined}
      />
    </TileContext>
  );
}
