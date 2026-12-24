import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import process from 'node:process';
import { describe, test } from 'node:test';
import { setImmediate } from 'node:timers';
import { crc32, inflateRawSync } from 'node:zlib';
import { toColumn, totalText } from '../src/components/DataTable/column.ts';
import {
  bandMembers,
  bandPath,
  bandsOf,
  besideBand,
  cutGaps,
  headRows,
} from '../src/components/DataTable/engine/bands.ts';
import {
  arrange,
  columnWindow,
  moveColumn,
  moveColumns,
  NO_LAYOUT,
  pinColumn,
  resizeColumn,
  resolveLayout,
} from '../src/components/DataTable/engine/columns.ts';
import { toCsv } from '../src/components/DataTable/engine/csv.ts';
import { rowAt, slices, topOf } from '../src/components/DataTable/engine/layout.ts';
import { localSource } from '../src/components/DataTable/engine/local.ts';
import { createModel } from '../src/components/DataTable/engine/model.ts';
import { groupValue, matches, sortRows } from '../src/components/DataTable/engine/query.ts';
import { readRows } from '../src/components/DataTable/engine/read-rows.ts';
import {
  afterScopeChange,
  isSelected,
  scopeOf,
  selectAll,
  selectedCount,
  setSelected,
  groupMarks,
} from '../src/components/DataTable/engine/selection.ts';
import {
  EMPTY_STATE,
  formatTableState,
  nextSort,
  NO_FILTER,
  parseTableState,
} from '../src/components/DataTable/engine/state.ts';
import { toTsv } from '../src/components/DataTable/engine/tsv.ts';
import { toXlsx } from '../src/components/DataTable/engine/xlsx.ts';
import { exportTable } from '../src/components/DataTable/export-table.ts';

// The DataTable engine with no DOM: what a filter keeps, how rows order and group, where each row
// sits, what is asked of a source and when, and what a selection holds.

const column = (id, type, extra = {}) => ({
  id,
  type,
  read: (row) => row[id],
  text: (row) => String(row[id] ?? ''),
  searchable: true,
  ...extra,
});
const COLUMNS = [
  column('name', 'text'),
  column('region', 'enum'),
  column('amount', 'number'),
  column('due', 'date'),
];
const byId = new Map(COLUMNS.map((one) => [one.id, one]));
const ROWS = [
  { id: 'a', name: 'Item 10', region: 'North', amount: 5, due: '2026-03-01' },
  { id: 'b', name: 'item 9', region: 'South', amount: null, due: '2026-01-01' },
  { id: 'c', name: 'Item 1', region: 'North', amount: 20, due: '2026-02-01' },
  { id: 'd', name: 'Other', region: null, amount: 7, due: null },
];
const all = (...rules) => ({ match: 'all', rules });
const ids = (rows) => rows.map((row) => row.id).join('');
const kept = (filter) => ids(ROWS.filter((row) => matches(row, filter, byId)));

const config = (extra = {}) => ({
  source: localSource(ROWS, { columns: COLUMNS, rowId: (row) => row.id }),
  rowId: (row) => row.id,
  sort: [],
  filter: NO_FILTER,
  search: '',
  groupBy: [],
  aggregates: [],
  hasChildren: undefined,
  expanded: [],
  details: [],
  pageSize: undefined,
  page: 0,
  rowHeight: 10,
  groupHeight: 10,
  ...extra,
});
const shown = (model) =>
  Array.from({ length: model.layout().rows }, (_, index) => {
    const row = model.view(index);
    return row.kind === 'group' ? `${row.value}(${row.count})` : (row.row?.id ?? row.kind);
  }).join(' ');

/** A model as a table on the page holds it. */
const mounted = (first) => {
  const model = createModel(first);
  model.connect();
  return model;
};

/** A server of count rows whose answers wait until the test lets them go. */
function server(count, options = {}) {
  const calls = [];
  const load = (query, { signal }) =>
    new Promise((resolve, reject) => {
      const end = Math.min(query.end, options.length ?? count);
      const rows = Array.from({ length: Math.max(0, end - query.start) }, (_, i) => ({
        id: String(query.start + i),
      }));
      calls.push({
        query,
        signal,
        reject,
        answer: (totals = { amount: 1 }) => resolve({ rows, count, totals }),
      });
    });
  return { calls, source: { load, blockSize: 100, ...options.source } };
}
const settled = () => new Promise((resolve) => setImmediate(resolve));

describe('filter', () => {
  test('joins rules by all or any, and groups nest', () => {
    const north = { column: 'region', operator: 'is', value: 'North' };
    const large = { column: 'amount', operator: 'more', value: 6 };
    assert.equal(kept(all(north, large)), 'c');
    assert.equal(kept({ match: 'any', rules: [north, large] }), 'acd');
    assert.equal(
      kept(
        all(
          { match: 'any', rules: [north, large] },
          { column: 'name', operator: 'contains', value: '1' },
        ),
      ),
      'ac',
    );
  });
  test('a blank passes empty and the rules that say what it is not, and no comparison', () => {
    assert.equal(kept(all({ column: 'amount', operator: 'empty' })), 'b');
    assert.equal(kept(all({ column: 'region', operator: 'none-of', value: ['North'] })), 'bd');
    assert.equal(kept(all({ column: 'amount', operator: 'less', value: 6 })), 'a');
  });
  test('a rule with no value yet keeps every row', () => {
    assert.equal(kept(all({ column: 'name', operator: 'contains' })), 'abcd');
  });
  test('between keeps both ends, for numbers and for days', () => {
    assert.equal(kept(all({ column: 'amount', operator: 'between', value: [5, 7] })), 'ad');
    const days = ['2026-01-01', '2026-02-01'];
    assert.equal(kept(all({ column: 'due', operator: 'between', value: days })), 'bc');
  });
  test('between with one end missing keeps every row', () => {
    assert.equal(kept(all({ column: 'amount', operator: 'between', value: [5] })), 'abcd');
  });
});

describe('days', () => {
  const FIRST = [
    () => '2026-03-01',
    () => new Date(2026, 2, 1),
    () => new Date(2026, 2, 1, 10),
    () => new Date(2026, 2, 1, 23, 59).getTime(),
    () => '2026-03-01T10:00',
  ];
  const SECOND = [() => '2026-03-02', () => new Date(2026, 2, 2)];
  /** Each with what its cell shows. */
  const NOT_DATES = [
    ['soon', 'soon'],
    [new Date(NaN), ''],
  ];
  const make = (values) => values.map((value) => value());
  const inZone = (zone, run) => {
    const before = process.env.TZ;
    process.env.TZ = zone;
    try {
      run();
    } finally {
      if (before === undefined) delete process.env.TZ;
      else process.env.TZ = before;
    }
  };
  const due = toColumn({ id: 'due', header: 'Due', type: 'date', aggregate: 'max' });
  const dueById = new Map([['due', due]]);

  for (const zone of ['Asia/Hong_Kong', 'America/New_York']) {
    test(`filter, group and cell agree on the day of a date in ${zone}`, () =>
      inZone(zone, () => {
        const [first, second] = [make(FIRST), make(SECOND)];
        const keptBy = (operator, value = '2026-03-01') =>
          [...first, ...second].filter((one) =>
            matches({ due: one }, all({ column: 'due', operator, value }), dueById),
          );
        assert.deepEqual(keptBy('at-most'), first);
        assert.deepEqual(keptBy('is'), first);
        assert.deepEqual(keptBy('at-least'), [...first, ...second]);
        assert.deepEqual(keptBy('less'), []);
        assert.deepEqual(keptBy('more'), second);
        assert.deepEqual(keptBy('between', ['2026-03-01', '2026-03-01']), first);
        for (const one of first) {
          assert.equal(groupValue(one, 'date'), '2026-03-01');
          assert.equal(due.text({ due: one }), '1 Mar 2026');
        }
      }));
    test(`the last day of a column of days is that day in ${zone}`, () =>
      inZone(zone, () => {
        const source = localSource(ROWS, { columns: [due], rowId: (row) => row.id });
        const model = createModel(
          config({ source, aggregates: [{ column: 'due', function: 'max' }] }),
        );
        assert.equal(model.totals().due, '2026-03-01');
        assert.equal(totalText(due, model.totals().due), '1 Mar 2026');
      }));
  }
  test('a value that is not a date is a blank: it groups under none, sorts last and throws nothing', () => {
    for (const [one, shows] of NOT_DATES) {
      const rows = [
        { id: 'x', due: one },
        { id: 'y', due: '2026-03-01' },
      ];
      assert.equal(groupValue(one, 'date'), null);
      assert.equal(due.text(rows[0]), shows);
      assert.equal(ids(sortRows(rows, [{ column: 'due', direction: 'ascending' }], dueById)), 'yx');
      assert.equal(matches(rows[0], all({ column: 'due', operator: 'empty' }), dueById), true);
      const source = localSource(rows, { columns: [due], rowId: (row) => row.id });
      const model = createModel(
        config({ source, aggregates: [{ column: 'due', function: 'max' }] }),
      );
      assert.equal(totalText(due, model.totals().due), '1 Mar 2026');
    }
  });
});

test('formatAggregate writes a total, and the cell keeps its own format', () => {
  const column = toColumn({
    id: 'amount',
    header: 'Amount',
    type: 'number',
    aggregate: 'average',
    format: (value) => `$${value}`,
    formatAggregate: (value, aggregate) => `${value.toFixed(1)} ${aggregate}`,
  });
  assert.equal(totalText(column, 2.25), '2.3 average');
  assert.equal(column.text({ amount: 2 }), '$2');
});

describe('sort', () => {
  test('numbers inside text order as numbers, without case', () => {
    assert.equal(ids(sortRows(ROWS, [{ column: 'name', direction: 'ascending' }], byId)), 'cbad');
  });
  test('blanks come last in both directions', () => {
    assert.equal(ids(sortRows(ROWS, [{ column: 'amount', direction: 'ascending' }], byId)), 'adcb');
    assert.equal(
      ids(sortRows(ROWS, [{ column: 'amount', direction: 'descending' }], byId)),
      'cdab',
    );
  });
  test('a later rule breaks the ties of the one before', () => {
    const sort = [
      { column: 'region', direction: 'ascending' },
      { column: 'amount', direction: 'descending' },
    ];
    assert.equal(ids(sortRows(ROWS, sort, byId)), 'cabd');
  });
  test('a press goes ascending, descending, none, and with add keeps the other rules', () => {
    const one = nextSort([], 'a', false);
    const two = nextSort(one, 'b', true);
    assert.deepEqual(
      two.map((rule) => rule.column),
      ['a', 'b'],
    );
    assert.equal(nextSort(two, 'a', true)[0].direction, 'descending');
    assert.deepEqual(nextSort(nextSort(one, 'a', false), 'a', false), []);
  });
});

describe('rows and groups', () => {
  test('groups carry their count and aggregates, blanks last, and rows show only in open ones', () => {
    const model = createModel(
      config({
        groupBy: ['region'],
        aggregates: [{ column: 'amount', function: 'sum' }],
        expanded: ['["North"]'],
      }),
    );
    assert.equal(shown(model), 'North(2) a c South(1) null(1)');
    assert.equal(model.view(0).aggregates.amount, 25);
    assert.equal(model.totals().amount, 32);
  });
  test('a tree keeps the parents of a row that matches', () => {
    const tree = [
      {
        id: 'p',
        name: 'Parent',
        children: [
          { id: 'q', name: 'Leaf' },
          { id: 'r', name: 'None' },
        ],
      },
    ];
    const children = (row) => row.children;
    const source = localSource(tree, {
      columns: [column('name', 'text')],
      rowId: (row) => row.id,
      children,
    });
    const model = createModel(
      config({
        source,
        hasChildren: (row) => Boolean(row.children),
        expanded: ['p'],
        search: 'leaf',
      }),
    );
    assert.equal(shown(model), 'p q');
    assert.equal(model.view(1).level, 2);
  });
  test('in a tree every row that shows once all are open counts once, in the count, the ids and the totals', async () => {
    const leaf = (id, amount) => ({ id, name: id, amount });
    const tree = ['p', 'q'].map((id) => ({
      ...leaf(id, 1),
      children: [leaf(`${id}1`, 10), leaf(`${id}2`, 100)],
    }));
    const source = localSource(tree, {
      columns: COLUMNS,
      rowId: (row) => row.id,
      children: (row) => row.children,
    });
    const over = (extra) =>
      createModel(
        config({
          source,
          hasChildren: (row) => Boolean(row.children),
          expanded: ['p', 'q'],
          aggregates: [{ column: 'amount', function: 'sum' }],
          ...extra,
        }),
      );
    const whole = over({});
    assert.equal(whole.total(), 6);
    assert.equal(whole.totals().amount, 222);
    assert.equal((await whole.idsBetween(0, whole.layout().rows - 1)).length, whole.total());

    const found = over({ search: 'p1' });
    assert.deepEqual(await found.idsBetween(0, found.layout().rows - 1), ['p', 'p1']);
    assert.equal(found.total(), 2);
    assert.equal(found.totals().amount, 11);
  });
  test('a detail takes its measured height and pushes the rows under it', () => {
    const model = createModel(config({ details: ['b'] }));
    model.setDetailHeight('b', 77);
    assert.equal(shown(model), 'a b b c d');
    assert.equal(topOf(model.layout(), 3), 20 + 77);
    assert.equal(rowAt(model.layout(), 96), 2);
    assert.equal(rowAt(model.layout(), 97), 3);
  });
  test('100,000 rows are one run', () => {
    const { calls, source } = server(100_000);
    const model = mounted(config({ source }));
    calls[0].answer();
    return settled().then(() => {
      assert.equal(model.layout().segments.length, 1);
      assert.equal(model.layout().height, 1_000_000);
    });
  });
  test('a page shows its part of the rows', () => {
    const model = createModel(config({ pageSize: 3, page: 1 }));
    assert.equal(shown(model), 'd');
  });
  test('gaps stand in for what is not drawn, and an extra index stays drawn', () => {
    assert.deepEqual(slices(10, 4, 6, [1]), [
      { gap: true, from: 0, to: 1 },
      { gap: false, index: 1 },
      { gap: true, from: 2, to: 4 },
      { gap: false, index: 4 },
      { gap: false, index: 5 },
      { gap: true, from: 6, to: 10 },
    ]);
  });
});

describe('a server', () => {
  test('is asked only for the blocks in view, and a block that leaves is dropped', async () => {
    const { calls, source } = server(100_000);
    const model = mounted(config({ source }));
    calls[0].answer();
    await settled();
    model.ensure(50_000, 50_020);
    model.ensure(87_090, 87_110);
    assert.deepEqual(
      calls.slice(1).map((call) => call.query.start),
      [50_000, 87_000, 87_100],
    );
    assert.equal(calls[1].signal.aborted, true);
  });
  test('keeps the old rows until the new query answers, and an old answer never shows', async () => {
    const { calls, source } = server(500);
    const model = mounted(config({ source }));
    calls[0].answer();
    await settled();
    model.configure(config({ source, search: 'x' }));
    model.configure(config({ source, search: 'xy' }));
    assert.equal(model.view(0).kind, 'row');
    assert.equal(model.busy(), true);
    calls[1].answer();
    await settled();
    assert.equal(model.busy(), true);
    calls[2].answer();
    await settled();
    assert.equal(model.busy(), false);
  });
  test('a failed block says so, and Retry asks for that block alone', async () => {
    const { calls, source } = server(500);
    const model = mounted(config({ source }));
    calls[0].answer();
    await settled();
    model.ensure(200, 220);
    calls[1].reject(new Error('down'));
    await settled();
    const failed = model.view(200);
    assert.deepEqual(
      [failed.kind, failed.from, failed.to, failed.says],
      ['failed', 201, 300, true],
    );
    failed.retry();
    assert.equal(calls.length, 3);
    assert.equal(calls[2].query.start, 200);
  });
  test('a list of unknown length ends at the first short answer', async () => {
    const { calls, source } = server(-1, { length: 130 });
    const model = mounted(config({ source }));
    calls[0].answer();
    await settled();
    assert.ok(model.length() > 100);
    model.ensure(100, 110);
    calls[1].answer();
    await settled();
    assert.equal(model.length(), 130);
  });
  test('asked again, it keeps the rows on show until new ones come', async () => {
    const { calls, source } = server(500);
    const model = mounted(config({ source }));
    calls[0].answer();
    await settled();
    model.refresh();
    model.ensure(0, 20);
    assert.equal(model.view(0).kind, 'row');
    assert.deepEqual(
      calls.slice(1).map(({ query }) => [query.start, query.end, query.totals]),
      [
        [0, 0, true],
        [0, 100, false],
      ],
    );
  });
  test('gives the ids of a range that is not loaded', async () => {
    const asked = [];
    const { calls, source } = server(500, {
      source: { ids: (query) => (asked.push([query.start, query.end]), ['x', 'y']) },
    });
    const model = mounted(config({ source }));
    calls[0].answer();
    await settled();
    assert.deepEqual(await model.idsBetween(0, 1), ['0', '1']);
    assert.deepEqual(await model.idsBetween(90, 210), ['x', 'y']);
    assert.deepEqual(asked, [[90, 211]]);
  });
});

describe('a server, as the table changes', () => {
  test('a larger page asks for the rows it adds', async () => {
    const { calls, source } = server(500);
    const model = mounted(config({ source, pageSize: 25 }));
    calls[0].answer();
    await settled();
    model.configure(config({ source, pageSize: 100 }));
    model.ensure(0, 100);
    assert.equal(model.view(0).kind, 'row');
    calls.at(-1).answer();
    await settled();
    assert.equal(model.view(99).kind, 'row');
  });
  test('only the newest totals show, whichever answer comes last', async () => {
    const { calls, source } = server(500);
    const model = mounted(config({ source }));
    calls[0].answer();
    await settled();
    model.refreshTotals();
    model.refreshTotals();
    calls[2].answer({ amount: 3 });
    await settled();
    calls[1].answer({ amount: 2 });
    await settled();
    assert.equal(model.totals().amount, 3);
  });
  test('a tree whose answer has no total has no count, since count is its top rows only', async () => {
    const { calls, source } = server(2);
    const model = mounted(config({ source, hasChildren: () => true }));
    calls[0].answer();
    await settled();
    assert.equal(model.length(), 2);
    assert.equal(model.total(), undefined);
  });
  test('a table that leaves drops its requests, and one that comes back asks again', async () => {
    const { calls, source } = server(500);
    const model = createModel(config({ source }));
    assert.equal(calls.length, 0, 'nothing is asked before the table is on the page');
    model.connect()();
    assert.equal(calls[0].signal.aborted, true);
    const leave = model.connect();
    calls[1].answer();
    await settled();
    assert.equal(model.view(0).kind, 'row');

    model.ensure(200, 210);
    model.refreshTotals();
    leave();
    model.refresh();
    assert.deepEqual(
      calls.slice(2).map((call) => call.signal.aborted),
      [true, true],
    );
    model.connect();
    assert.equal(model.view(0).kind, 'row');
    calls[4].answer({ amount: 5 });
    await settled();
    assert.equal(model.totals().amount, 5);
  });
});

describe('selection', () => {
  const whole = selectAll(scopeOf(NO_FILTER, ''), 100_000);
  const failed = scopeOf(all({ column: 'region', operator: 'is', value: 'North' }), '');
  test('select all holds the rows left out, not the rows selected', () => {
    const less = setSelected(whole, ['1', '2', '3'], false);
    assert.equal(selectedCount(less), 99_997);
    assert.deepEqual(less.ids, ['1', '2', '3']);
    assert.equal(isSelected(less, new Set(less.ids), '2'), false);
    assert.equal(isSelected(less, new Set(less.ids), '99999'), true);
  });
  test('a select all of the whole table outlives a filter, and one of a filtered result does not', () => {
    assert.equal(afterScopeChange(whole, failed), whole);
    assert.equal(
      selectedCount(afterScopeChange(selectAll(failed, 18_204), scopeOf(NO_FILTER, ''))),
      0,
    );
  });
});

describe('the checkbox of a group whose rows are not all loaded', () => {
  const picked = { mode: 'include', ids: ['a', 'b'] };
  test('is mixed when a known row in it is selected, and off when all are known to be elsewhere', () => {
    const marks = groupMarks(picked, [
      { path: ['North', 'open'], ids: ['a', 'b', 'c'], whole: false },
    ]);
    assert.equal(marks(['North'], 9), 'some');
    assert.equal(marks(['South'], 9), 'none');
  });
  test('is on inside a group that is selected whole', () => {
    const marks = groupMarks(picked, [{ path: ['North'], ids: ['a', 'b'], whole: true }]);
    assert.equal(marks(['North', 'open'], 1), 'all');
  });
  test('is mixed when the place of a selected row is not known', () => {
    assert.equal(groupMarks(picked, [])(['South'], 9), 'some');
  });
});

describe('columns', () => {
  const defs = [
    { id: 'a', width: 100, pin: 'start' },
    { id: 'b', width: '1fr' },
    { id: 'c', width: '3fr', maxWidth: 200 },
    { id: 'd', width: 60, minWidth: 60, pin: 'end' },
  ];
  const layout = resolveLayout(defs, NO_LAYOUT);
  const at = (arrangement) =>
    arrangement.columns.map((one) => [one.column.id, one.width, one.inset]);
  test('exact widths come first, shares split the rest inside their bounds, and pins stick by the widths before them', () => {
    const made = arrange(defs, layout, 1000);
    assert.deepEqual(at(made), [
      ['a', 100, 0],
      ['b', 640, 100],
      ['c', 200, 740],
      ['d', 60, 0],
    ]);
    assert.equal(made.width, 1000);
  });
  test('pins that would fill a narrow table are let go', () => {
    const wide = arrange(defs, { ...layout, widths: { a: 100, b: 200, c: 200, d: 80 } }, 200);
    assert.deepEqual(
      wide.columns.map((one) => one.zone),
      ['start', 'centre', 'centre', 'centre'],
    );
  });
  test('a resize sets one width and holds the others', () => {
    const next = resizeColumn(layout, arrange(defs, layout, 1000), 'b', 300);
    assert.deepEqual(next.widths, { a: 100, b: 300, c: 200, d: 60 });
  });
  test('a column dropped among pinned ones is pinned, and one moved out is not', () => {
    assert.deepEqual(moveColumn(layout, 'c', 'a', 'after').start, ['a', 'c']);
    assert.deepEqual(moveColumn(layout, 'a', 'c', 'before').start, []);
    assert.deepEqual(pinColumn(layout, 'b', 'end').end, ['b', 'd']);
  });
  test('a column the saved state does not know follows its neighbour', () => {
    const saved = { ...NO_LAYOUT, order: ['c', 'a', 'gone'] };
    assert.deepEqual(resolveLayout(defs, saved).order, ['c', 'd', 'a', 'b']);
  });
  test('only the centre columns in view are drawn', () => {
    const many = Array.from({ length: 200 }, (_, i) => ({
      id: String(i),
      width: 100,
      pin: i === 0 ? 'start' : undefined,
    }));
    const made = arrange(many, resolveLayout(many, NO_LAYOUT), 800);
    assert.deepEqual(columnWindow(made, 3000, 800, 0), [29, 39]);
  });
});

describe('bands', () => {
  /** Columns written as "a:X/Y", with < or > in front for a pinned one. */
  const place = (text) =>
    text.split(' ').map((one) => {
      const [name, band] = one.split(':');
      const zone = { '<': 'start', '>': 'end' }[name[0]] ?? 'centre';
      return { zone, column: { id: name.replace(/[<>]/, ''), band: band?.split('/') } };
    });
  const drawn = (bands) =>
    bands.levels.map((level) => level.map((one) => `${one.name} ${one.from}-${one.to}`).join(', '));
  const slotsOf = (bands, ...slices) => cutGaps(slices, bands);
  const at = (index) => ({ gap: false, index });
  const gap = (from, to) => ({ gap: true, from, to });

  test('neighbours share a band, and columns moved apart draw it once over each run', () => {
    assert.deepEqual(drawn(bandsOf(place('a b:X c:X d e:X'))), ['X 1-3, X 4-5']);
  });
  test('a pin zone ends a band', () => {
    assert.deepEqual(drawn(bandsOf(place('<a:X b:X c:X >d:X'))), ['X 0-1, X 1-3, X 3-4']);
  });
  test('an inner band is shared only under one outer band', () => {
    assert.deepEqual(drawn(bandsOf(place('a:X/Q b:X/Q c:Y/Q d:Y'))), [
      'X 0-2, Y 2-4',
      'Q 0-2, Q 2-3',
    ]);
  });
  test('a column with fewer bands than the deepest goes down to the last row', () => {
    const rows = headRows(bandsOf(place('a b:X c:X/Q')), [at(0), at(1), at(2), gap(0, 0)]);
    const short = rows.map((row) =>
      row.map((cell) => (cell.band ? `${cell.band.name}*${cell.slots.length}` : cell.rows)),
    );
    assert.deepEqual(short, [[3, 'X*2', 3], [2, 'Q*1'], [1]]);
  });
  test('a band partly out of view ends inside the gap, and one all out of view is left out', () => {
    const bands = bandsOf(place('a:X b:X c:X d:Y e:Y f:Z g:Z h:Z'));
    const slots = slotsOf(bands, at(0), gap(1, 6), at(6), at(7));
    assert.deepEqual(slots, [at(0), gap(1, 3), gap(3, 5), gap(5, 6), at(6), at(7)]);
    const [row] = headRows(bands, slots);
    assert.deepEqual(
      row.map((cell) =>
        cell.band ? [cell.band.name, cell.band.from, cell.slots.length] : cell.rows,
      ),
      [['X', 0, 2], 2, ['Z', 5, 3]],
    );
  });
  test('a band steps past a whole band beside it, but not out of the one that holds both', () => {
    const bands = bandsOf(place('a b:X/P c:X/Q d:X/Q e:Y f:Y'));
    const [[x], [p, q]] = bands.levels;
    assert.deepEqual([besideBand(bands, x, -1).from, besideBand(bands, x, 1).to], [0, 6]);
    assert.equal(besideBand(bands, p, 1), q);
    assert.equal(besideBand(bands, q, 1), bands.levels[0][1]);
  });
  test('a band moves whole, takes its hidden columns along, and takes the pin it lands in', () => {
    const paths = { b: 'X', h: 'X', c: 'X' };
    const layout = { ...NO_LAYOUT, order: ['a', 'b', 'h', 'c', 'd'], hidden: ['h'], start: ['d'] };
    const [band] = bandsOf(place('a b:X c:X')).levels[0];
    const ids = bandMembers(band, ['b', 'c'], layout.order, layout.hidden, (id) =>
      bandPath(paths[id]),
    );
    assert.deepEqual(ids, ['b', 'h', 'c']);
    const pinned = moveColumns(layout, ids, 'd', 'after');
    assert.deepEqual(pinned.order, ['a', 'd', 'b', 'h', 'c']);
    assert.deepEqual(pinned.start, ['d', 'b', 'h', 'c']);
    assert.deepEqual(moveColumns(pinned, ids, 'a', 'before').start, ['d']);
  });
});

describe('saved state', () => {
  test('comes back as it was, without the selection', () => {
    const state = {
      ...EMPTY_STATE,
      sort: [{ column: 'amount', direction: 'descending' }],
      filter: all({ column: 'region', operator: 'any-of', value: ['North'] }),
      columns: {
        order: ['name', 'amount'],
        widths: { name: 210 },
        hidden: ['due'],
        start: ['name'],
        end: [],
      },
      selection: selectAll(scopeOf(NO_FILTER, ''), 4),
    };
    const back = parseTableState(formatTableState(state), COLUMNS);
    assert.deepEqual(back.sort, state.sort);
    assert.deepEqual(back.filter, state.filter);
    assert.deepEqual(back.columns, state.columns);
    assert.equal(back.selection, undefined);
  });
  test('drops what it cannot use', () => {
    const text = JSON.stringify({
      sort: [{ column: 'gone' }, { column: 'name' }],
      columns: { widths: { name: 'wide' } },
    });
    const back = parseTableState(text, COLUMNS);
    assert.deepEqual(back.sort, [{ column: 'name', direction: 'ascending' }]);
    assert.deepEqual(back.columns.widths, {});
    assert.deepEqual(parseTableState('not json', COLUMNS), {});
  });
});

test('copied text quotes a cell that would break the grid', () => {
  assert.equal(
    toTsv([
      ['a', 'b\tc'],
      ['say "hi"', ''],
    ]),
    'a\t"b\tc"\n"say ""hi"""\t',
  );
});

describe('reading rows for an export', () => {
  const read = (source, extra = {}) =>
    readRows({
      source,
      rowId: (row) => row.id,
      columns: byId,
      sort: [],
      filter: NO_FILTER,
      search: '',
      signal: new globalThis.AbortController().signal,
      ...extra,
    });
  const local = localSource(ROWS, { columns: COLUMNS, rowId: (row) => row.id });

  test('asks for one block at a time with no groups, and says how far it is', async () => {
    const { calls, source } = server(250);
    const progress = [];
    const work = read(source, { onProgress: (at) => progress.push(at) });
    for (const count of [1, 2, 3]) {
      await settled();
      assert.equal(calls.length, count);
      assert.deepEqual(calls[count - 1].query.groupBy, []);
      calls[count - 1].answer();
    }
    assert.equal((await work).rows.length, 250);
    assert.deepEqual(
      progress,
      [100, 200, 250].map((done) => ({ done, total: 250 })),
    );
  });
  test('a list of unknown length ends at the first short answer', async () => {
    const { calls, source } = server(-1, { length: 130 });
    const work = read(source);
    await settled();
    calls[0].answer();
    await settled();
    calls[1].answer();
    assert.equal((await work).rows.length, 130);
  });
  test('a server that sends fewer rows than asked is asked for the rest, and one that stops early is an error', async () => {
    const all = Array.from({ length: 5 }, (_, at) => ({ id: String(at) }));
    const few = (most) => ({
      load: ({ start }) => ({ rows: all.slice(start, Math.min(start + 2, most)), count: 5 }),
    });
    assert.equal(ids((await read(few(5))).rows), '01234');
    await assert.rejects(read(few(4)), /sent none after row 4/);
  });
  test('an error of the source and an abort both reject, and an abort reaches the request', async () => {
    const failing = server(250);
    const failed = read(failing.source);
    await settled();
    failing.calls[0].reject(new Error('The server answered 503'));
    await assert.rejects(failed, /503/);

    const { calls, source } = server(250);
    const abort = new globalThis.AbortController();
    const stopped = read(source, { signal: abort.signal });
    await settled();
    abort.abort();
    await assert.rejects(stopped, { name: 'AbortError' });
    assert.equal(calls[0].signal.aborted, true);
  });
  test('selected rows come in order, also those a filter hides, and an exclude selection keeps its own scope', async () => {
    const filter = all({ column: 'name', operator: 'is', value: 'Other' });
    const sort = [{ column: 'name', direction: 'ascending' }];
    const include = { mode: 'include', ids: ['a', 'c'] };
    assert.equal(ids((await read(local, { filter, sort, selection: include })).rows), 'ca');
    const north = scopeOf(all({ column: 'region', operator: 'is', value: 'North' }), '');
    const exclude = { mode: 'exclude', ids: ['a'], scope: north, count: 2 };
    const aggregates = [{ column: 'amount', function: 'sum' }];
    const { rows, totals } = await read(local, { filter, selection: exclude, aggregates });
    assert.equal(ids(rows), 'c');
    assert.deepEqual(totals, { amount: 20 }, 'the totals are of the rows in the file');
  });
  test('a tree is walked at every depth, children after their parent', async () => {
    const tree = [
      { id: 'a', name: 'x', kids: [{ id: 'b', name: 'x', kids: [{ id: 'c', name: 'x' }] }] },
      { id: 'd', name: 'x' },
    ];
    const children = (row) => row.kids;
    const source = localSource(tree, { columns: COLUMNS, rowId: (row) => row.id, children });
    const { rows } = await read(source, { hasChildren: (row) => row.kids !== undefined });
    assert.equal(ids(rows), 'abcd');
  });
});

describe('exported files', () => {
  const columns = [
    { id: 'name', header: 'Name' },
    { id: 'amount', header: 'Amount', band: ['Money', 'Q1'], type: 'number', aggregate: 'sum' },
    { id: 'rate', header: 'Rate', band: 'Money', type: 'number' },
    { id: 'due', header: 'Due', type: 'date' },
    { id: 'paid', header: 'Paid', type: 'boolean' },
  ].map(toColumn);
  const make = (...rows) => exportTable('Orders: 1/2', columns, rows, { amount: 7 });
  const plain = { name: 'Plain', amount: -5, rate: 0.5, due: '2026-03-01', paid: true };

  test('cells keep their kind: a number, a day, a yes or no, and text as the cell shows it', () => {
    const { rows, totals } = make(plain, { name: null, amount: null, due: 'soon', paid: false });
    assert.deepEqual(rows, [
      ['Plain', -5, 0.5, '2026-03-01', true],
      [null, null, null, 'soon', false],
    ]);
    assert.deepEqual(totals, ['Total', 7, null, null, null]);
  });
  test('CSV quotes what needs it, ends lines with CRLF, and starts with a byte order mark', () => {
    const csv = toCsv(make({ ...plain, name: 'A "b", c\nd' }));
    assert.equal(csv.codePointAt(0), 0xfeff);
    assert.deepEqual(csv.slice(1).split('\r\n'), [
      'Name,Money / Q1 / Amount,Money / Rate,Due,Paid',
      '"A ""b"", c\nd",-5,0.5,2026-03-01,TRUE',
      'Total,7,,,',
      '',
    ]);
  });
  test('CSV puts an apostrophe before text a spreadsheet would run, and never before a number', () => {
    for (const start of ['=', '+', '-', '@', '\t', '\r']) {
      const [, line] = toCsv(make({ ...plain, name: `${start}1+1` })).split('\r\n');
      assert.match(line, /^"?'/, JSON.stringify(start));
      assert.match(line, /,-5,/);
    }
  });

  /** Reads a zip archive by its list at the end, and checks each file against its checksum. */
  const unzip = async (blob) => {
    const bytes = Buffer.from(await blob.arrayBuffer());
    const end = bytes.length - 22;
    const files = {};
    let at = bytes.readUInt32LE(end + 16);
    for (let left = bytes.readUInt16LE(end + 10); left > 0; left--) {
      const [method, crc] = [bytes.readUInt16LE(at + 10), bytes.readUInt32LE(at + 16)];
      const [size, length] = [bytes.readUInt32LE(at + 20), bytes.readUInt16LE(at + 28)];
      const name = bytes.toString('utf8', at + 46, at + 46 + length);
      const from = bytes.readUInt32LE(at + 42) + 30 + length;
      const packed = bytes.subarray(from, from + size);
      const data = method === 8 ? inflateRawSync(packed) : packed;
      assert.equal(crc32(data), crc, name);
      files[name] = { method, text: data.toString('utf8') };
      at += 46 + length;
    }
    return files;
  };
  const SHEET = 'xl/worksheets/sheet1.xml';

  test('Excel gets typed cells, merged bands and a head that stays', async () => {
    const files = await unzip(await toXlsx(make(plain)));
    const sheet = files[SHEET].text;
    assert.match(sheet, /<c r="B4"><v>-5<\/v><\/c>/);
    assert.match(sheet, /<c r="D4" s="3"><v>46082<\/v><\/c>/);
    assert.match(sheet, /<c r="E4" t="b"><v>1<\/v><\/c>/);
    assert.match(sheet, /<pane ySplit="3" topLeftCell="A4"/);
    const merges = [...sheet.matchAll(/mergeCell ref="([^"]+)"/g)].map(([, ref]) => ref);
    assert.deepEqual(merges.sort(), ['A1:A3', 'B1:C1', 'C2:C3', 'D1:D3', 'E1:E3']);
    assert.match(files['xl/workbook.xml'].text, /<sheet name="Orders 1 2"/);
  });
  test('Excel text is escaped, loses characters XML cannot hold, and is never a formula', async () => {
    const name = `=1+1 <a> & ${String.fromCharCode(0, 11, 0xffff, 0xd800)}_x0041_`;
    const sheet = (await unzip(await toXlsx(make({ ...plain, name }))))[SHEET].text;
    assert.match(sheet, />=1\+1 &lt;a&gt; &amp; _x005F_x0041_<\/t>/);
    assert.doesNotMatch(sheet, /<f>/);
  });
  test('without a compressor the files are stored as they are', async () => {
    const before = globalThis.CompressionStream;
    globalThis.CompressionStream = undefined;
    try {
      const files = await unzip(await toXlsx(make(plain)));
      assert.equal(files[SHEET].method, 0);
      assert.match(files[SHEET].text, /<\/worksheet>$/);
    } finally {
      globalThis.CompressionStream = before;
    }
  });
});
