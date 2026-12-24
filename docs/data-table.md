# DataTable

Use `DataTable` when people work on the rows, or when the rows are many, wide or on a server. Use `Table` for a short list that only shows. `DataTable` is React only. It has no plain HTML form.

It draws only the rows and columns in view. The browser's own find in page cannot see the rest, so give a long table the `search` tool.

## A table over an array

```tsx
import { DataTable, type DataColumn } from '@iniz/ui';

type Order = { id: string; customer: string; amount: number; status: 'open' | 'paid' };

const COLUMNS: readonly DataColumn<Order>[] = [
  { id: 'customer', header: 'Customer', width: '2fr' },
  { id: 'amount', header: 'Amount', type: 'number', aggregate: 'sum' },
  {
    id: 'status',
    header: 'Status',
    options: [
      { value: 'open', label: 'Open' },
      { value: 'paid', label: 'Paid' },
    ],
  },
];

<DataTable label="Orders" data={orders} columns={COLUMNS} rowId={(order) => order.id} />;
```

- `id` is a key of the row. `value` in `cell`, `format` and `edit` has that key's type.
- Keep `columns` and `data` the same between renders. A new array means new data.
- For a value that is not a key, use `computedColumn({ id: 'margin', header: 'Margin', value: (order: Order) => order.price - order.cost })`.
- `width` is a number of px or a share such as `'2fr'`. `aggregate` adds the totals row. It uses the column's `format`. Give `formatAggregate(value, aggregate)` where that does not fit, such as an average of whole numbers.
- A `date` column takes a `Date`, a time in ms or an ISO string. A day alone, such as `'2026-03-01'`, is that day everywhere. A moment falls on its day in the reader's time zone. Cells, filters and groups all use that day.
- `band` puts names over the column. See [Bands](#bands).
- The table is as high as its rows, up to the window. `height={480}` sets a limit. `height="fill"` takes the height of the element around it.

## Bands

`band` is the name over a column. Give a list for more than one level, outermost first.

```tsx
{ id: 'sold1', header: 'Sold', type: 'number', band: ['First half', 'Quarter 1'] },
{ id: 'plan1', header: 'Planned', type: 'number', band: ['First half', 'Quarter 1'] },
{ id: 'staff', header: 'Staff', type: 'number', band: 'About' },
```

- Columns side by side with the same band share one head cell. If someone moves, pins or hides a column between them, the band shows once over each part.
- A column with fewer bands than the others has a taller head.
- Dragging a band moves all its columns. They take the pin of the place they land in, as one column does.
- Bands are not in the state. They come from `columns` each time.
- When two columns have the same `header`, menus and the filter name them with their band, such as `Quarter 1 / Sold`. The column list always does.
- A list row below 640px shows no bands.

## Rows on a server

Give `data` a source in place of the array. Everything else stays the same.

```tsx
const orders: DataSource<Order> = {
  async load(query, { signal }) {
    const response = await fetch('/orders/query', {
      method: 'POST',
      body: JSON.stringify(query),
      signal,
    });
    if (!response.ok) throw new Error(`The server answered ${response.status}`);
    return response.json();
  },
};
```

`query` says which rows to send. It has `start`, `end`, `sort`, `filter`, `search`, `groupBy`, `path` and `aggregates`. Answer with `{ rows, count }`. `count` is how many rows match in all, or `-1` if you do not know.

- When `query.totals` is true, add `totals`, such as `{ amount: 1200 }`. Work them out over every row that matches.
- When `query.path` is shorter than `query.groupBy`, answer with `{ groups, count, total }`. Each group is `{ value, count, aggregates }`. `total` is the number of rows in all groups.
- `query.filter` holds days as `'2026-03-01'`. `between` holds `[lowest, highest]` and keeps both ends.
- Pass `signal` on. The table aborts a request when its rows leave the view, when a newer one replaces it, and when the table leaves the page.
- Throw when the request fails. The table shows which rows are missing and a Retry button.
- Add `ids(query)` if people select long ranges or whole groups. Without it the table loads those rows. One range holds 10,000 rows at most.
- Make the source once, outside the component or in `useMemo`. A new source loads everything again.

## State

The table keeps its own state. `defaultState` sets what it starts with. `state` takes over the parts you name, and `onStateChange` gets the whole state after each change.

```tsx
const [first] = useState(() => parseTableState(localStorage.getItem('orders'), COLUMNS));

<DataTable
  {...props}
  defaultState={first}
  onStateChange={(state) => localStorage.setItem('orders', formatTableState(state))}
/>;
```

This saves sort, filter, search, groups and the column layout. It does not save the selection, the page or open details. Set groups with `defaultState={{ groupBy: ['region', 'status'] }}`.

## Selection

```tsx
<DataTable
  {...props}
  selection="multiple"
  selectionActions={(selection, count) => (
    <Button size="sm" variant="quiet" onClick={() => retry(selection)}>
      Retry
    </Button>
  )}
/>
```

A selection is one of two things. Send it to the server as it is.

- `{ mode: 'include', ids }` is a list of rows.
- `{ mode: 'exclude', ids, scope, count }` is every row that matches `scope.filter` and `scope.search`, except `ids`. Select all makes this one.

Select all covers rows that are not loaded. If a filter is on, it covers the rows that match, and changing the filter clears it. A select all of the whole table stays when the filter changes.

In a tree every row counts once, at any depth. A row is in the result when it matches or a row under it does. The row count, select all, the ids in a selection and the totals all use those rows, open or not. So give `aggregate` only to a column whose parents do not already include their children. Selecting one row does not select the rows under it. A server must send `total` for a tree, since `count` is the length of one list.

## Editing

```tsx
{
  id: 'price',
  header: 'Price',
  type: 'number',
  edit: { validate: async (price) => (await isAllowed(price)) ? undefined : 'This price is not allowed' },
}

<DataTable {...props} onEdit={({ rowId, row }) => save(rowId, row)} />
```

`edit: true` takes the editor of the column's type. `onEdit` must save the row. Put it in your array, or send it to the server. If it rejects, the editor stays open with the message.

If an edit changes where the row belongs, the row waits until focus leaves it. Then it moves, or leaves the filter.

Ctrl+Z puts the old value back, one edit at a time. It goes through `validate` and `onEdit` like any edit.

## Export

`tools={['export']}` adds an Export menu with CSV and Excel, for all rows and for the selected ones. A long export shows how far it is and can be cancelled.

For your own button, or for another format, use the ref:

```tsx
const table = await ref.current.exportRows({ rows: 'selected', totals: true });
const csv = toCsv(table); // a string
const excel = await toXlsx(table); // a Blob
```

| Option       | What it does                                                          |
| ------------ | --------------------------------------------------------------------- |
| `columns`    | Ids in the order wanted. Without it, the shown columns in their order |
| `rows`       | `'all'`, or `'selected'`. `'all'` when left out                       |
| `totals`     | Adds the totals row                                                   |
| `signal`     | Stops the export                                                      |
| `onProgress` | Gets `{ done, total }` after each answer. `total` can be `undefined`  |

- `'all'` is every row that matches the filter and the search, in the order of the sort, loaded or not. Groups and pages are left out, and the rows come as one list. A tree gives each row, then the rows under it, open or not.
- `'selected'` is every selected row, also those the filter hides. A select all keeps the filter and search it was made with. An id that no longer exists is left out.
- It asks the source for one block at a time, with an empty `groupBy`. A block is `blockSize` rows, or 1,000. The rows on the page do not change. To find a few selected rows of a server table that are not all loaded, it reads the table until it has them.
- If the source fails, the export rejects with that error. If the source sends no rows before it reaches its `count`, that is an error too. You never get part of the rows.
- With a `count` of `-1` it reads until an answer is shorter than the block.
- An abort rejects at once with the signal's reason. So does the table leaving the page.
- Saved edits are in it. A value still open in an editor is not.
- Rows that change on the server during an export can be missed or come twice, as with any list read in blocks.

Cells are plain values. A number is the value itself, without the column's `format`. A date is a day such as `'2026-03-01'`. A blank is `null`. Text and `options` are what the cell's `format` or label says. `cell` is not used.

- CSV has one line of heads, with bands as `Quarter 1 / Sold`. Text that starts with `=`, `+`, `-`, `@`, a tab or a carriage return gets a `'` in front. A spreadsheet then does not run it. Numbers never get one.
- Excel gets real numbers, dates and booleans, bands as merged cells, and heads that stay in view. A sheet holds 1,048,576 rows with its heads, and `toXlsx` rejects above that. Text is cut at 32,767 characters, which is all a cell holds. A day before 1900 is text.

## More

- `tools={['search', 'filter', 'columns', 'export']}` adds the tools over the table. `actions` adds your own.
- `detail={(row) => ...}` opens a panel under a row. `rowMenu={(row) => <MenuItem>Open</MenuItem>}` adds a menu.
- `tree={{ children: (row) => row.children }}` draws a tree. A tree cannot group.
- `pageSize={50}` shows pages.
- `ref` has `refresh()`, `showRow(id)` and `exportRows(options)`.

## Below 640px

Give columns a `phone` place, which is `'title'`, `'meta'` or `'end'`. Each row then becomes two lines. List rows cannot be edited in place, so open the row or its detail to edit. Without `phone` the table scrolls sideways and its first column stays.

## Keys

| Key                                 | What it does                                                             |
| ----------------------------------- | ------------------------------------------------------------------------ |
| Arrows, Home, End, Page Up, Down    | Move. With Ctrl, Home and End go to the first and last row               |
| Space, Shift+Up, Shift+Down, Ctrl+A | Select a row, a range, everything                                        |
| Enter, F2 or a letter               | Edit. Enter saves and moves down, Tab saves and moves on, Escape cancels |
| Right, Left on the first column     | Open and close a group or a tree row                                     |
| Enter on a head                     | Sort. With Shift it adds to the sort                                     |
| Alt+Left, Alt+Right on a head       | Resize. With Shift they move the column                                  |
| Up, Down on a head                  | Move to the band over it and back                                        |
| Alt+Shift+Left, Right on a band     | Move all its columns                                                     |
| Alt+Down on a head, Shift+F10       | Open the menu                                                            |
| Ctrl+Z                              | Undo the last edit                                                       |
| Ctrl+C                              | Copy the selected rows that are loaded, or the cell                      |
