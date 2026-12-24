import type { Zone } from './columns.ts';
import type { Slice } from './layout.ts';

/** The names over a column, outermost first. */
export const bandPath = (band: string | readonly string[] | undefined): readonly string[] =>
  [band ?? []].flat().filter((name) => name !== '');

type BandedColumn = {
  column: { id: string; band?: string | readonly string[] };
  zone: Zone;
};

/** One head cell over neighbouring columns: the index of the first and the one after the last. */
export type Band = { id: string; name: string; level: number; from: number; to: number };

export type Bands = {
  /** How many rows of bands the head has over the column heads. */
  depth: number;
  /** The bands of each row, outermost first. */
  levels: readonly (readonly Band[])[];
};

const sameTo = (a: readonly string[], b: readonly string[], level: number) =>
  a.slice(0, level + 1).join('\n') === b.slice(0, level + 1).join('\n');

/**
 * The bands over columns in the order they show. Neighbours in one pin zone share a band while their
 * names so far are the same, so a band whose columns were moved apart comes once over each run.
 */
export function bandsOf(columns: readonly BandedColumn[]): Bands {
  const paths = columns.map(({ column }) => bandPath(column.band));
  const depth = paths.reduce((most, path) => Math.max(most, path.length), 0);
  const joins = (at: number, level: number) =>
    columns[at - 1]?.zone === columns[at]?.zone &&
    sameTo(paths[at - 1] ?? [], paths[at] ?? [], level);
  const levels = Array.from({ length: depth }, (_, level) => {
    const bands: Band[] = [];
    paths.forEach((path, at) => {
      const name = path[level];
      if (name === undefined) return;
      const last = bands.at(-1);
      if (last?.to === at && joins(at, level)) last.to = at + 1;
      else
        bands.push({ id: `${level}:${columns[at]?.column.id}`, name, level, from: at, to: at + 1 });
    });
    return bands;
  });
  return { depth, levels };
}

const holds = (band: Band, column: number) => band.from <= column && column < band.to;

export const bandAt = ({ levels }: Bands, level: number, column: number): Band | undefined =>
  levels[level]?.find((band) => holds(band, column));

/** How many bands a column has over it. */
export const bandsOver = (bands: Bands, column: number): number =>
  bands.levels.filter((_, level) => bandAt(bands, level, column)).length;

/** Splits the gaps where a band with a drawn column starts or ends, so its cell can end there too. */
export function cutGaps(slices: readonly Slice[], { levels }: Bands): Slice[] {
  const drawn = slices.flatMap((slice) => (slice.gap ? [] : [slice.index]));
  const edges = levels
    .flat()
    .filter((band) => drawn.some((index) => holds(band, index)))
    .flatMap((band) => [band.from, band.to]);
  return slices.flatMap((slice): Slice[] => {
    if (!slice.gap) return [slice];
    const inside = edges.filter((edge) => slice.from < edge && edge < slice.to);
    const cuts = [...new Set([slice.from, ...inside, slice.to])].sort((a, b) => a - b);
    return cuts.slice(1).map((to, at) => ({ gap: true, from: cuts[at] as number, to }));
  });
}

type SlotPlace = { gap: false; index: number } | { gap: true; from: number; to: number };

/** One cell of a head row: a band over its slots, or a slot that goes down to the last row. */
export type HeadCell<S> =
  { band: Band; slots: readonly S[] } | { band?: undefined; slot: S; rows: number };

/** The head rows, outermost bands first and column heads last. A band with no drawn column is left out, as its columns are. */
export function headRows<S extends SlotPlace>(bands: Bands, slots: readonly S[]): HeadCell<S>[][] {
  const { depth, levels } = bands;
  const shown = new Set(
    levels.flat().filter((band) => slots.some((slot) => !slot.gap && holds(band, slot.index))),
  );
  const over = (slot: S, level: number) => {
    // The room left at the end is a gap of no columns, and no band is over it.
    if (slot.gap && slot.from === slot.to) return undefined;
    const band = bandAt(bands, level, slot.gap ? slot.from : slot.index);
    return band && shown.has(band) ? band : undefined;
  };
  const rows = Array.from({ length: depth + 1 }, (): HeadCell<S>[] => []);
  for (const slot of slots) {
    let level = 0;
    for (let band = over(slot, 0); band; band = over(slot, level)) {
      const cells = rows[level] as HeadCell<S>[];
      const last = cells.at(-1);
      if (last?.band === band) cells.splice(-1, 1, { band, slots: [...last.slots, slot] });
      else cells.push({ band, slots: [slot] });
      level += 1;
    }
    rows[level]?.push({ slot, rows: depth + 1 - level });
  }
  return rows;
}

/** What a band goes past in one step to a side: the band beside it that it has no part in, or one column. */
export function besideBand(bands: Bands, band: Band, by: -1 | 1): Pick<Band, 'from' | 'to'> {
  const at = by < 0 ? band.from - 1 : band.to;
  for (let level = 0; level <= band.level; level++) {
    const next = bandAt(bands, level, at);
    if (!next) break;
    if (!holds(next, band.from)) return next;
  }
  return { from: at, to: at + 1 };
}

/** The columns that move with a band: those under it, and its hidden ones that sit among or beside them. */
export function bandMembers(
  band: Band,
  shown: readonly string[],
  order: readonly string[],
  hidden: readonly string[],
  pathOf: (id: string) => readonly string[],
): string[] {
  const own = new Set(shown);
  const path = pathOf(shown[0] ?? '');
  const goes = (id: string | undefined) =>
    id !== undefined &&
    (own.has(id) || (hidden.includes(id) && sameTo(pathOf(id), path, band.level)));
  const places = shown.map((id) => order.indexOf(id));
  let from = Math.min(...places);
  let to = Math.max(...places) + 1;
  while (goes(order[from - 1])) from -= 1;
  while (goes(order[to])) to += 1;
  return order.slice(from, to).filter(goes);
}
