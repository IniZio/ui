import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { columnWindow, type Arrangement } from './engine/columns.ts';
import { rowAt, topOf } from './engine/layout.ts';
import type { Model } from './engine/model.ts';

/** Rows drawn above and below the view, and how close to the last of them the view may come. */
const OVERSCAN = 10;
const MARGIN = 3;
/** Room beside the view, in px, whose columns are drawn too, and how far the view moves before the next ones are. */
const COLUMN_OVERSCAN = 240;
const COLUMN_STEP = 120;
/** While the rows move, a server is asked at most this often, in ms. */
const ASK_EVERY = 90;
/** Rows past the view that are asked for with it. */
const AHEAD = 15;

export type Size = {
  width: number;
  height: number;
  row: number;
  group: number;
  head: number;
  /** One row of bands over the column heads. */
  band: number;
};

/** The size of the scrolling area and the heights the size tokens give now. A finger or a density knob changes them. */
export function useSize(
  scroller: RefObject<HTMLDivElement | null>,
  probe: RefObject<HTMLDivElement | null>,
): Size {
  const [size, setSize] = useState<Size>({
    width: 960,
    height: 600,
    row: 36,
    group: 36,
    head: 28,
    band: 28,
  });
  useLayoutEffect(() => {
    const [box, row] = [scroller.current, probe.current];
    if (!box || !row) return;
    const measure = () => {
      const inner = row.firstElementChild as HTMLElement | null;
      const next = {
        width: box.clientWidth,
        height: box.clientHeight,
        row: row.offsetHeight || 36,
        group: inner?.offsetHeight || 36,
        head: row.offsetWidth || 28,
        band: inner?.offsetWidth || 28,
      };
      setSize((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(row);
    return () => observer.disconnect();
  }, [scroller, probe]);
  return size;
}

/** The first row in view, and how far the view has gone into it. */
type Anchor = { key: string; into: number };

export type Viewport = {
  /** The rows to draw, the one after the last not included. */
  rows: [number, number];
  columns: [number, number];
  /** How many rows Page Up and Page Down move by. */
  page: number;
  /** The group rows that stay under the head, outermost first. */
  stuck: readonly number[];
  /** Scrolls a row and a column into view, clear of what sticks over them. */
  reveal: (row: number, column: number) => void;
  /** Keeps a row where it is on screen through the next change of the rows. */
  hold: (row: number) => void;
};

type Options<R> = {
  scroller: RefObject<HTMLDivElement | null>;
  size: Size;
  model: Model<R>;
  arrangement: Arrangement<unknown>;
  /** How many rows of bands stick over the column heads. */
  bands: number;
  hasFoot: boolean;
  instant: boolean;
};

const distance = (box: HTMLElement) => Math.abs(box.scrollLeft);
const isRtl = (box: HTMLElement) => getComputedStyle(box).direction === 'rtl';

/** The group rows whose rows are at the top of the view. */
function stuckAt<R>(model: Model<R>, top: number, rowHeight: number): number[] {
  const layout = model.layout();
  const chain: number[] = [];
  if (top <= 0) return chain;
  for (;;) {
    const at = rowAt(layout, top + chain.length * rowHeight);
    const holders = [...model.holders(at), at];
    const next = holders[chain.length];
    const view = next === undefined ? undefined : model.view(next);
    if (next === undefined || view?.kind !== 'group' || !view.open) return chain;
    chain.push(next);
  }
}

/** Shows the edge of pinned columns where others are under them. It reads nothing from the page, so it costs no layout. */
function markEdges(box: HTMLElement, left: number, over: number) {
  box.toggleAttribute('data-under-start', left > 1);
  box.toggleAttribute('data-under-end', left < over - 1);
}

export function useViewport<R>(options: Options<R>): Viewport {
  const { scroller, size, model, arrangement, bands, hasFoot, instant } = options;
  const [origin, setOrigin] = useState({ top: 0, left: 0 });
  const [stuck, setStuck] = useState<readonly number[]>([]);
  const anchor = useRef<Anchor | undefined>(undefined);
  const timer = useRef<number | undefined>(undefined);
  const asked = useRef(0);
  /** Where the view was at the last scroll. Reading it from the page while rows change would force a layout. */
  const at = useRef({ top: 0, left: 0 });
  const over = arrangement.width - size.width;
  const runs = useRef(model.runs());
  const layout = model.layout();
  const drawnLayout = useRef(layout);
  const heads = size.head + size.band * bands;
  const room = Math.max(size.row, size.height - heads - (hasFoot ? size.row : 0));

  const windowAt = (top: number): [number, number] => [
    rowAt(layout, top),
    rowAt(layout, top + room) + 1,
  ];
  const [first, last] = windowAt(origin.top);
  const rows: [number, number] = [
    Math.max(0, first - OVERSCAN),
    Math.min(layout.rows, last + OVERSCAN),
  ];

  const keepAnchor = (top: number) => {
    const row = rowAt(layout, top);
    const key = model.view(row)?.key;
    anchor.current =
      top <= 0 || key === undefined ? undefined : { key, into: top - topOf(layout, row) };
  };

  const ask = () => {
    timer.current = undefined;
    const box = scroller.current;
    if (!box) return;
    const [from, to] = windowAt(at.current.top);
    model.ensure(Math.max(0, from - AHEAD), Math.min(layout.rows, to + AHEAD));
  };
  /** Waits out a throw of the scrollbar: rows that only fly past are not asked for. */
  const askSoon = () => {
    if (instant || timer.current !== undefined) return;
    asked.current = at.current.top;
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      const moved = Math.abs(at.current.top - asked.current);
      if (moved > room * 1.5) latest.current.askSoon();
      else latest.current.ask();
    }, ASK_EVERY);
  };

  const outside = (top: number, left: number) => {
    const [from, to] = windowAt(top);
    const above = rows[0] > 0 && from < rows[0] + MARGIN;
    const below = rows[1] < layout.rows && to > rows[1] - MARGIN;
    return above || below || Math.abs(left - origin.left) > COLUMN_STEP;
  };

  /** Reads where the view is now. A scroll draws at once, so the rows keep up. After a change of the rows React is drawing already and takes the new state with it. */
  const follow = (draw: (set: () => void) => void) => {
    const box = scroller.current;
    if (!box) return;
    const top = box.scrollTop;
    const left = distance(box);
    at.current = { top, left };
    markEdges(box, left, over);
    keepAnchor(top);
    const chain = stuckAt(model, top, size.group);
    const moved = outside(top, left);
    if (moved || chain.join() !== stuck.join())
      draw(() => {
        if (moved) setOrigin({ top, left });
        setStuck(chain);
      });
    askSoon();
  };

  const latest = useRef({ follow, askSoon, ask });
  latest.current = { follow, askSoon, ask };

  useLayoutEffect(() => {
    const box = scroller.current;
    const scroll = () => latest.current.follow(flushSync);
    box?.toggleAttribute('data-rtl', isRtl(box));
    box?.addEventListener('scroll', scroll, { passive: true });
    return () => {
      box?.removeEventListener('scroll', scroll);
      window.clearTimeout(timer.current);
      timer.current = undefined;
    };
  }, [scroller]);

  // After the rows changed: a new query starts at the top, and anything else leaves the first row in
  // view where it was, so a group or a detail that opens above moves nothing on screen.
  useLayoutEffect(() => {
    const box = scroller.current;
    if (!box) return;
    markEdges(box, at.current.left, over);
    const changed = drawnLayout.current !== layout;
    drawnLayout.current = layout;
    if (runs.current !== model.runs()) {
      runs.current = model.runs();
      anchor.current = undefined;
      box.scrollTop = 0;
    } else if (changed && anchor.current) {
      const row = model.find(anchor.current.key);
      if (row !== undefined) box.scrollTop = topOf(layout, row) + anchor.current.into;
    }
    if (changed) latest.current.follow((set) => set());
    if (timer.current === undefined) latest.current.ask();
  });

  const revealRow = (box: HTMLElement, row: number) => {
    const top = topOf(layout, row);
    const over = model.view(row)?.kind === 'loading' ? 0 : model.holders(row).length * size.group;
    if (top - over < box.scrollTop) box.scrollTop = top - over;
    else if (topOf(layout, row + 1) > box.scrollTop + room)
      box.scrollTop = topOf(layout, row + 1) - room;
  };
  const revealColumn = (box: HTMLElement, index: number) => {
    const placed = arrangement.columns[index];
    if (placed?.zone !== 'centre') return;
    const pinned = (zone: 'start' | 'end') =>
      arrangement.columns.reduce((sum, one) => (one.zone === zone ? sum + one.width : sum), 0);
    const sign = isRtl(box) ? -1 : 1;
    const least = placed.offset + placed.width - (box.clientWidth - pinned('end'));
    const most = placed.offset - pinned('start');
    const now = distance(box);
    box.scrollLeft = sign * Math.min(Math.max(now, least), most);
  };

  return {
    rows,
    columns: columnWindow(arrangement, origin.left, size.width, COLUMN_OVERSCAN),
    page: Math.max(1, Math.floor(room / size.row) - 1),
    stuck: stuck.filter((row) => row < layout.rows),
    reveal(row, column) {
      const box = scroller.current;
      if (!box) return;
      if (row >= 0) revealRow(box, row);
      revealColumn(box, column);
    },
    hold(row) {
      const box = scroller.current;
      const key = model.view(row)?.key;
      if (!box || key === undefined) return;
      const over = stuck.indexOf(row);
      const into = over < 0 ? box.scrollTop - topOf(layout, row) : -over * size.group;
      anchor.current = { key, into };
    },
  };
}
