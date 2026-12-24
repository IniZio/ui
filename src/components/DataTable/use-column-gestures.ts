import { useRef, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import type { Column } from './column.ts';
import {
  bandAt,
  bandMembers,
  bandPath,
  besideBand,
  type Band,
  type Bands,
} from './engine/bands.ts';
import { moveColumn, moveColumns, resizeColumn, type Arrangement } from './engine/columns.ts';
import type { Model } from './engine/model.ts';
import type { ColumnLayout } from './engine/types.ts';
import s from './DataTable.module.css';

const THRESHOLD = 5;
/** How near an edge a dragged head scrolls the table, and how far on each frame, in px. */
const EDGE = 48;
const EDGE_SPEED = 14;
/** The room round a cell's text: its padding, and on a head also the menu button. */
const CELL_ROOM = 26;
const HEAD_ROOM = 52;
const WIDEST_FIT = 480;
/** How many of the longest texts are measured for rows that are loaded but not drawn. */
const SAMPLE = 20;

type Options<R> = {
  root: RefObject<HTMLDivElement | null>;
  scroller: RefObject<HTMLDivElement | null>;
  line: RefObject<HTMLDivElement | null>;
  columns: ReadonlyMap<string, Column<R>>;
  layout: ColumnLayout;
  arrangement: Arrangement<Column<R>>;
  bands: Bands;
  model: Model<R>;
  /** Draws a layout at once, without React, while the pointer moves. */
  preview: (layout: ColumnLayout) => void;
  save: (layout: ColumnLayout) => void;
  say: (text: string) => void;
};

type Drop = { target: string; side: 'before' | 'after'; x: number };

const isRtl = (element: Element) => getComputedStyle(element).direction === 'rtl';

/** Follows a pointer until it lets go. Escape or a lost pointer puts things back. */
function follow(
  event: ReactPointerEvent<HTMLElement>,
  move: (x: number, y: number) => void,
  end: (kept: boolean) => void,
) {
  const abort = new AbortController();
  const { signal } = abort;
  const { pointerId } = event;
  const finish = (kept: boolean) => {
    abort.abort();
    end(kept);
  };
  const mine = (one: PointerEvent) => one.pointerId === pointerId;
  window.addEventListener('pointermove', (one) => mine(one) && move(one.clientX, one.clientY), {
    signal,
  });
  window.addEventListener('pointerup', (one) => mine(one) && finish(true), { signal });
  window.addEventListener('pointercancel', (one) => mine(one) && finish(false), { signal });
  window.addEventListener(
    'keydown',
    (key) => {
      if (key.key !== 'Escape') return;
      key.preventDefault();
      key.stopPropagation();
      finish(false);
    },
    { signal, capture: true },
  );
}

/** What a drag moves: its columns that show, and where it looks for the heads to drop beside. */
type Dragged = { ids: readonly string[]; y: number; move: (drop: Drop) => void };

function ghostOf(head: HTMLElement, root: HTMLElement): HTMLElement {
  const ghost = document.createElement('div');
  ghost.className = s.ghost ?? '';
  ghost.textContent = head.querySelector(`:is(.${s.headText}, .${s.bandName})`)?.textContent ?? '';
  root.append(ghost);
  return ghost;
}

export function useColumnGestures<R>(options: Options<R>) {
  const { root, scroller, line, columns, layout, arrangement, bands, model } = options;
  const { preview, save, say } = options;
  /** A drag ends with a click on the head it began on, which must not sort. */
  const dragged = useRef(false);

  const placeOf = (id: string) => arrangement.columns.findIndex((one) => one.column.id === id);
  const headOf = (id: string) =>
    scroller.current?.querySelector<HTMLElement>(`th[data-head][data-col="${CSS.escape(id)}"]`);

  function resizeBy(id: string, by: number) {
    const width = arrangement.columns[placeOf(id)]?.width;
    if (width === undefined) return;
    const next = resizeColumn(layout, arrangement, id, width + by);
    save(next);
    say(`${columns.get(id)?.name} is ${next.widths[id]} pixels wide`);
  }

  function resizeFrom(event: ReactPointerEvent<HTMLElement>, id: string) {
    const placed = arrangement.columns[placeOf(id)];
    if (event.button !== 0 || !placed) return;
    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget;
    const from = event.clientX;
    // A column pinned at the end grows towards the start, where its handle is.
    const sign = isRtl(handle) === (placed.zone === 'end') ? 1 : -1;
    let next: ColumnLayout | undefined;
    handle.dataset.active = '';
    follow(
      event,
      (x) => {
        if (!next && Math.abs(x - from) < 2) return;
        next = resizeColumn(layout, arrangement, id, placed.width + sign * (x - from));
        preview(next);
      },
      (kept) => {
        delete handle.dataset.active;
        if (kept && next) save(next);
        else preview(layout);
      },
    );
  }

  function showLine(drop: Drop | undefined) {
    const [mark, box] = [line.current, root.current];
    if (!mark || !box) return;
    mark.hidden = drop === undefined;
    const view = scroller.current;
    if (!drop || !view) return;
    mark.style.top = `${view.offsetTop}px`;
    mark.style.height = `${view.offsetHeight}px`;
    // A band can go on past the view.
    const { left, right } = view.getBoundingClientRect();
    const x = Math.min(Math.max(drop.x, left), right);
    mark.style.left = `${x - box.getBoundingClientRect().left - 1}px`;
  }

  const idsIn = ({ from, to }: Pick<Band, 'from' | 'to'>) =>
    arrangement.columns.slice(from, to).map((one) => one.column.id);

  /** Where heads dropped at a point go: beside the column or the band under it that is on top. */
  function dropAt(own: readonly string[], x: number, y: number): Drop | undefined {
    const head = document
      .elementsFromPoint(x, y)
      .map((element) => element.closest<HTMLElement>('th:is([data-head], [data-band])'))
      .find((one) => one !== null);
    const id = head?.dataset.col;
    if (!head || id === undefined) return undefined;
    const { band: level } = head.dataset;
    const band = level === undefined ? undefined : bandAt(bands, Number(level), placeOf(id));
    const over = band ? idsIn(band) : [id];
    if (over.some((one) => own.includes(one))) return undefined;
    const box = head.getBoundingClientRect();
    const right = x > box.left + box.width / 2;
    const side = right === isRtl(head) ? 'before' : 'after';
    const target = over.at(side === 'before' ? 0 : -1) as string;
    return { target, side, x: right ? box.right : box.left };
  }

  function dragFrom(event: ReactPointerEvent<HTMLElement>, id: string) {
    // The last head row has every column in it, also those whose bands are not as deep.
    const bottom = event.currentTarget.getBoundingClientRect().bottom;
    drag(event, { ids: [id], y: bottom - 6, move: (drop) => move(id, drop.target, drop.side) });
  }

  function dragBand(event: ReactPointerEvent<HTMLElement>, band: Band) {
    const box = event.currentTarget.getBoundingClientRect();
    drag(event, {
      ids: idsIn(band),
      y: box.top + box.height / 2,
      move: (drop) => moveBand(band, drop.target, drop.side),
    });
  }

  function drag(event: ReactPointerEvent<HTMLElement>, { ids, y: line, move }: Dragged) {
    dragged.current = false;
    const head = event.currentTarget;
    const [holder, box] = [root.current, scroller.current];
    if (event.button !== 0 || event.pointerType === 'touch' || !holder || !box) return;
    if ((event.target as Element).closest('button')) return;
    const [startX, startY] = [event.clientX, event.clientY];
    let ghost: HTMLElement | undefined;
    let drop: Drop | undefined;
    let at = { x: startX, y: startY };
    let frame = 0;
    const place = () => {
      drop = dropAt(ids, at.x, line);
      showLine(drop);
      if (ghost) ghost.style.transform = `translate(${at.x + 12}px, ${at.y + 8}px)`;
    };
    /** Scrolls while the pointer rests near an edge, so a column can go further than the view. */
    const roll = () => {
      const view = box.getBoundingClientRect();
      if (at.x < view.left + EDGE) box.scrollLeft -= EDGE_SPEED;
      else if (at.x > view.right - EDGE) box.scrollLeft += EDGE_SPEED;
      place();
      frame = requestAnimationFrame(roll);
    };
    follow(
      event,
      (x, y) => {
        at = { x, y };
        if (!ghost && Math.hypot(x - startX, y - startY) < THRESHOLD) return;
        if (!ghost) {
          ghost = ghostOf(head, holder);
          head.dataset.dragging = '';
          dragged.current = true;
          frame = requestAnimationFrame(roll);
        }
        place();
      },
      (kept) => {
        cancelAnimationFrame(frame);
        ghost?.remove();
        delete head.dataset.dragging;
        showLine(undefined);
        if (kept && drop) move(drop);
      },
    );
  }

  function move(id: string, target: string, side: 'before' | 'after') {
    const next = moveColumn(layout, id, target, side);
    save(next);
    const shown = next.order.filter((one) => !next.hidden.includes(one));
    say(`${columns.get(id)?.name} moved to place ${shown.indexOf(id) + 1} of ${shown.length}`);
  }

  /** Moves the columns under a band, and its hidden ones with them. */
  function moveBand(band: Band, target: string, side: 'before' | 'after') {
    const zone = arrangement.columns[band.from]?.zone ?? 'centre';
    const order = zone === 'centre' ? layout.order : layout[zone];
    const pathOf = (id: string) => bandPath(columns.get(id)?.band);
    const ids = bandMembers(band, idsIn(band), order, layout.hidden, pathOf);
    save(moveColumns(layout, ids, target, side));
    say(`${band.name} moved ${side} ${columns.get(target)?.name}`);
  }

  function nudgeBand(band: Band, by: -1 | 1) {
    const next = idsIn(besideBand(bands, band, by));
    const target = next.at(by < 0 ? 0 : -1);
    if (target !== undefined && columns.has(target))
      moveBand(band, target, by < 0 ? 'before' : 'after');
  }

  function nudge(id: string, by: -1 | 1) {
    const target = arrangement.columns[placeOf(id) + by]?.column;
    if (target && !target.part) move(id, target.id, by < 0 ? 'before' : 'after');
  }

  /** The widest text among rows that are loaded but not drawn. Columns that draw their own cells are measured on the page only. */
  function widestText(column: Column<R>, like: HTMLElement): number {
    const pen = document.createElement('canvas').getContext('2d');
    if (!pen || column.cell) return 0;
    const style = getComputedStyle(like);
    pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const texts = model.loaded().map(column.text);
    const longest = texts.sort((a, b) => b.length - a.length).slice(0, SAMPLE);
    return Math.max(0, ...longest.map((text) => pen.measureText(text).width));
  }

  function fit(id: string) {
    const column = columns.get(id);
    const head = headOf(id);
    if (!column || !head) return;
    const range = document.createRange();
    const widthIn = (element: Element | null) => {
      if (!element) return 0;
      range.selectNodeContents(element);
      return range.getBoundingClientRect().width;
    };
    const cells = scroller.current?.querySelectorAll(
      `tr:is([data-kind="row"], [data-kind="group"], tfoot > tr) > [data-col="${CSS.escape(id)}"] > *`,
    );
    const drawn = [...(cells ?? [])].map(widthIn);
    const widest =
      Math.max(widestText(column, (cells?.[0] as HTMLElement) ?? head), ...drawn) + CELL_ROOM;
    const width = Math.max(widest, widthIn(head.querySelector(`.${s.headText}`)) + HEAD_ROOM);
    save(resizeColumn(layout, arrangement, id, Math.min(WIDEST_FIT, Math.ceil(width))));
  }

  return { resizeBy, resizeFrom, dragFrom, dragBand, nudge, nudgeBand, fit, dragged };
}
