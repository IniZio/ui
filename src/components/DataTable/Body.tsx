import { slices, topOf } from './engine/layout.ts';
import type { Model, ViewRow } from './engine/model.ts';
import { GapRow, Row, type RowShared } from './Rows';
import type { Editing } from './use-editing.ts';
import type { Mark } from './use-selection.ts';
import type { Viewport } from './use-viewport.ts';

type BodyProps<R> = {
  model: Model<R>;
  viewport: Viewport;
  shared: RowShared<R>;
  treegrid: boolean;
  /** The row and the column that hold focus. */
  row: number;
  column: string;
  markOf: (view: ViewRow<R>) => Mark;
  editing: Editing | undefined;
  held: string | undefined;
  details: readonly string[];
  menu: string | undefined;
  width: number;
};

/** The rows in view, the ones that must not leave the page, and room for the rest. */
export function Body<R>(props: BodyProps<R>) {
  const { model, viewport, shared, treegrid, row, column, markOf } = props;
  const { editing, held, details, menu, width } = props;
  if (model.failure()) return <tbody />;
  const layout = model.layout();
  const edited = editing && model.find(editing.key);
  const kept = [row, ...viewport.stuck, ...(edited === undefined ? [] : [edited])];
  return (
    <tbody>
      {slices(layout.rows, ...viewport.rows, kept).map((slice) => {
        if (slice.gap) {
          const height = topOf(layout, slice.to) - topOf(layout, slice.from);
          return <GapRow key={`gap-${slice.from}`} height={height} span={shared.slots.length} />;
        }
        const view = model.view(slice.index);
        if (!view) return null;
        return (
          <Row
            key={view.key}
            view={view}
            shared={shared}
            treegrid={treegrid}
            active={row === slice.index ? column : undefined}
            marked={markOf(view)}
            editing={editing?.key === view.key ? editing : undefined}
            held={held === view.key}
            detailOpen={details.includes(view.key)}
            menuOpen={menu === view.key}
            stuck={viewport.stuck.indexOf(slice.index)}
            width={width}
          />
        );
      })}
    </tbody>
  );
}
