import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '../Icon';
import { InputGroup } from '../InputGroup';
import { ColumnList } from './ColumnList';
import type { Column } from './column.ts';
import type { ColumnLayout } from './engine/types.ts';
import { ExportMenu, ExportState } from './Export';
import { Filters, type FilterDraft } from './Filters';
import { useExportTool } from './use-export-tool.ts';
import type { ExportRows } from './use-export.ts';
import type { TableState } from './use-table-state.ts';
import s from './DataTable.module.css';

export type Tool = 'search' | 'filter' | 'columns' | 'export';

/** How long after the last letter a search runs, in ms. */
const SEARCH_WAIT = 200;

function Search({ table }: { table: TableState }) {
  const { search } = table.state;
  const [text, setText] = useState(search);
  const seen = useRef(search);
  // The state changed from elsewhere, such as a saved view or Clear filters.
  if (seen.current !== search) {
    seen.current = search;
    setText(search);
  }
  useEffect(() => {
    if (text === table.now().search) return;
    const timer = window.setTimeout(() => {
      seen.current = text;
      table.change({ search: text });
    }, SEARCH_WAIT);
    return () => window.clearTimeout(timer);
  }, [text]);
  return (
    <InputGroup
      className={s.search}
      type="search"
      aria-label="Search"
      placeholder="Search"
      start={<Icon name="search" />}
      value={text}
      onChange={(event) => setText(event.currentTarget.value)}
    />
  );
}

type ToolsProps<R> = {
  tools: readonly Tool[];
  actions: ReactNode;
  columns: ReadonlyMap<string, Column<R>>;
  table: TableState;
  layout: ColumnLayout;
  draft: FilterDraft | undefined;
  onDraft: (draft: FilterDraft | undefined) => void;
  exportRows: ExportRows;
  /** How many rows match, when it is known, and how many are selected. */
  total: number | undefined;
  selected: number;
  say: (text: string) => void;
};

/** The line over the table: search, filters, the column list and the product's own controls. */
export function Tools<R>(props: ToolsProps<R>) {
  const { tools, actions, columns, table, layout, draft, onDraft } = props;
  const { exportRows, total, selected, say } = props;
  const tool = useExportTool(exportRows, say);
  const line = useRef<HTMLDivElement>(null);
  if (tools.length === 0 && !actions) return null;
  return (
    <div ref={line} className={s.tools}>
      {tools.includes('search') && <Search table={table} />}
      {tools.includes('filter') && (
        <Filters
          columns={[...columns.values()].filter((column) => column.filterable !== false)}
          filter={table.state.filter}
          onFilter={(filter) => table.change({ filter })}
          draft={draft}
          onDraft={onDraft}
        />
      )}
      {tools.includes('export') && (
        <ExportState
          tool={tool}
          onLeave={() => line.current?.querySelector<HTMLElement>('[data-export]')?.focus()}
        />
      )}
      <span className={s.toolsEnd}>
        {tools.includes('columns') && (
          <ColumnList
            columns={columns}
            layout={layout}
            onLayout={(next) => table.change({ columns: next })}
          />
        )}
        {tools.includes('export') && <ExportMenu tool={tool} total={total} selected={selected} />}
        {actions}
      </span>
    </div>
  );
}
