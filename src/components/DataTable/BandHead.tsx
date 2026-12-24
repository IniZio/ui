import { headRows, type Band, type Bands } from './engine/bands.ts';
import type { HeadCalls } from './Head';
import type { Slot } from './slots.ts';
import s from './DataTable.module.css';

type BandHeadProps<R> = {
  band: Band;
  /** The columns and gaps under it that are on the page. */
  slots: readonly Slot<R>[];
  active: boolean;
  calls: HeadCalls;
};

/** The columns of the table. Each outermost band has a group of its own, which is what its scope reaches over. */
export function Cols<R>({ slots, bands }: { slots: readonly Slot<R>[]; bands: Bands }) {
  const [cells = []] = headRows(bands, slots);
  const groups: { id: string; slots: readonly Slot<R>[] }[] = [];
  for (const cell of cells) {
    if (cell.band) groups.push({ id: cell.band.id, slots: cell.slots });
    else {
      const last = groups.at(-1);
      if (last && last.id === '') last.slots = [...last.slots, cell.slot];
      else groups.push({ id: '', slots: [cell.slot] });
    }
  }
  return groups.map((group, at) => (
    <colgroup key={group.id || at}>
      {group.slots.map((slot) => (
        <col key={slot.gap ? slot.id : slot.column.id} />
      ))}
    </colgroup>
  ));
}

/** The head cell over the columns of one band. It says its true place and span, also when only some of the columns are drawn. */
export function BandHead<R>({ band, slots, active, calls }: BandHeadProps<R>) {
  const columns = slots.flatMap((slot) => (slot.gap ? [] : [slot]));
  const [first] = columns;
  if (!first) return null;
  return (
    <th
      scope="colgroup"
      colSpan={slots.length}
      data-col={first.column.id}
      data-band={band.level}
      data-pin={first.zone === 'centre' ? undefined : first.zone}
      data-pin-edge={columns.some((slot) => slot.edge) ? '' : undefined}
      aria-colindex={band.from + 1}
      aria-colspan={band.to - band.from}
      tabIndex={active ? 0 : -1}
      onPointerDown={(event) => calls.dragBand(event, band)}
    >
      <div className={s.band}>
        <span className={s.bandName}>{band.name}</span>
      </div>
    </th>
  );
}
