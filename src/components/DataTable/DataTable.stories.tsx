import type { Meta, StoryObj } from '@storybook/react-vite';
import { useMemo, useState } from 'react';
import {
  branchesOf,
  CATEGORIES,
  fakeServer,
  FOLDERS,
  ordersOf,
  planOf,
  productsOf,
  STATUSES,
  type Branch,
  type FakeServer,
  type Folder,
  type Order,
  type OrderStatus,
  type PlanLine,
  type Product,
} from '../../storybook/data-table-data.ts';
import '../../storybook/specimen.css';
import { Button } from '../Button';
import { MenuItem } from '../Menu';
import { PropertyList, Property } from '../PropertyList';
import { Status, type StatusTone } from '../Status';
import { Switch } from '../Switch';
import {
  computedColumn,
  DataTable,
  formatTableState,
  parseTableState,
  type DataColumn,
  type DataSource,
  type DataTableProps,
  type RowSelection,
} from '.';

const meta = {
  title: 'Base Components/Data Display/DataTable',
  component: DataTable<Order>,
  args: {
    label: 'Orders',
    data: [],
    columns: [],
    rowId: (order) => order.id,
  },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof DataTable<Order>>;

export default meta;
type Story = StoryObj<typeof meta>;

const TONES: Readonly<Record<OrderStatus, StatusTone>> = {
  queued: 'neutral',
  packed: 'info',
  shipped: 'run',
  delivered: 'ok',
  failed: 'bad',
  returned: 'warn',
};

const money = (value: number) =>
  value.toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const ORDER_COLUMNS: readonly DataColumn<Order>[] = [
  {
    id: 'id',
    header: 'Order',
    width: 116,
    pin: 'start',
    groupable: false,
    hideable: false,
    phone: 'title',
  },
  { id: 'customer', header: 'Customer', width: '2fr', minWidth: 160, phone: 'meta' },
  {
    id: 'amount',
    header: 'Amount',
    type: 'number',
    width: 128,
    format: money,
    aggregate: 'sum',
    groupable: false,
    phone: 'end',
  },
  {
    id: 'status',
    header: 'Status',
    width: 124,
    options: STATUSES,
    phone: 'meta',
    cell: ({ value, text }) => <Status tone={TONES[value]}>{text}</Status>,
  },
  { id: 'region', header: 'Region', width: 140 },
  { id: 'carrier', header: 'Carrier', width: 120 },
  { id: 'owner', header: 'Owner', width: 132 },
  { id: 'placed', header: 'Placed', type: 'date', width: 120, tone: 'muted' },
  {
    id: 'quantity',
    header: 'Items',
    type: 'number',
    width: 100,
    groupable: false,
    aggregate: 'average',
    formatAggregate: (average) => `${Number(average).toFixed(1)} each`,
  },
  { id: 'weight', header: 'Weight', type: 'number', width: 92, groupable: false },
  { id: 'insured', header: 'Insured', type: 'boolean', width: 92 },
  { id: 'note', header: 'Note', width: 200, tone: 'muted' },
];
const SHORT = ORDER_COLUMNS.slice(0, 5);
const FEW = ordersOf(40);

export const Default: Story = {
  args: {
    data: FEW,
    columns: SHORT,
    selection: 'multiple',
    tools: ['search', 'filter', 'columns'],
    height: 480,
  },
  render: (args) => (
    <div className="specimen-data-table">
      <DataTable {...args} />
    </div>
  ),
};

/** A server that lasts as long as the story, with what it was asked for. */
function useServer(count: number): [FakeServer, readonly string[]] {
  const [log, setLog] = useState<readonly string[]>([]);
  const [server] = useState(() => fakeServer(count, (next) => queueMicrotask(() => setLog(next))));
  return [server, log];
}

function Failing({ server }: { server: FakeServer }) {
  const [on, setOn] = useState(false);
  return (
    <Switch
      checked={on}
      onChange={(event) => {
        server.failing = event.currentTarget.checked;
        setOn(event.currentTarget.checked);
      }}
    >
      Server fails
    </Switch>
  );
}

function ServerTable() {
  const [server, log] = useServer(100_000);
  return (
    <div className="specimen-data-table">
      <DataTable
        label="Orders"
        data={server.source}
        columns={ORDER_COLUMNS}
        rowId={(order) => order.id}
        tools={['search', 'filter', 'columns']}
        actions={<Failing server={server} />}
        height={560}
      />
      <p className="specimen-log" data-log="">
        Requests: {log.length}. Last: {log.at(-1)}
      </p>
    </div>
  );
}

/** 100,000 orders on a server that answers in 150 ms. Only the rows in view are asked for. */
export const ServerRows: Story = { render: () => <ServerTable /> };

function GroupedTable() {
  const [server] = useServer(100_000);
  return (
    <div className="specimen-data-table">
      <DataTable
        label="Orders by region and status"
        data={server.source}
        columns={ORDER_COLUMNS}
        rowId={(order) => order.id}
        defaultState={{ groupBy: ['region', 'status'] }}
        selection="multiple"
        tools={['search', 'filter', 'columns']}
        actions={<Failing server={server} />}
        height={560}
      />
    </div>
  );
}

/** Groups in groups, with totals the server works out over every row, not only the loaded ones. */
export const Grouped: Story = { render: () => <GroupedTable /> };

const WEEKS = 196;
const PLAN = planOf(5000, WEEKS);
const PLAN_COLUMNS: readonly DataColumn<PlanLine>[] = [
  { id: 'name', header: 'Line', width: 200, pin: 'start', groupable: false, hideable: false },
  { id: 'owner', header: 'Owner', width: 132 },
  ...Array.from({ length: WEEKS }, (_, at) =>
    computedColumn({
      id: `w${at + 1}`,
      header: `Week ${at + 1}`,
      type: 'number',
      width: 96,
      groupable: false,
      value: (line: PlanLine) => line.figures[at],
    }),
  ),
  computedColumn({
    id: 'total',
    header: 'Total',
    type: 'number',
    width: 120,
    pin: 'end',
    groupable: false,
    value: (line: PlanLine) => line.figures.reduce((sum, figure) => sum + figure, 0),
  }),
];
const PLAN_KEY = 'data-table-plan';

function PlanTable() {
  const [first] = useState(() => parseTableState(sessionStorage.getItem(PLAN_KEY), PLAN_COLUMNS));
  return (
    <div className="specimen-data-table">
      <DataTable
        label="Plan by week"
        data={PLAN}
        columns={PLAN_COLUMNS}
        rowId={(line) => line.id}
        defaultState={first}
        onStateChange={(state) => sessionStorage.setItem(PLAN_KEY, formatTableState(state))}
        rowMenu={(line) => (
          <>
            <MenuItem icon="copy">Copy {line.name}</MenuItem>
            <MenuItem icon="refresh">Work it out again</MenuItem>
          </>
        )}
        tools={['search', 'columns']}
        height={560}
      />
    </div>
  );
}

/** 199 columns, pinned at both ends. Resize, move, pin and hide them, then reload: the layout comes back. */
export const WideTable: Story = { render: () => <PlanTable /> };

const short = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const shortTotal = (value: number | string) => short.format(Number(value));

const QUARTERS = ['First half', 'First half', 'Second half', 'Second half'].map(
  (half, at) => [half, `Quarter ${at + 1}`] as const,
);
const BRANCH_COLUMNS: readonly DataColumn<Branch>[] = [
  { id: 'name', header: 'Branch', width: 168, pin: 'start', hideable: false },
  { id: 'region', header: 'Region', band: 'About', width: 128 },
  { id: 'opened', header: 'Opened', band: 'About', type: 'date', width: 112, tone: 'muted' },
  { id: 'staff', header: 'Staff', band: 'About', type: 'number', width: 80 },
  ...QUARTERS.flatMap((band, at) => [
    computedColumn({
      id: `planned${at + 1}`,
      header: 'Planned',
      band,
      type: 'number',
      width: 104,
      aggregate: 'sum',
      formatAggregate: shortTotal,
      value: (branch: Branch) => branch.planned[at],
    }),
    computedColumn({
      id: `sold${at + 1}`,
      header: 'Sold',
      band,
      type: 'number',
      width: 104,
      aggregate: 'sum',
      formatAggregate: shortTotal,
      value: (branch: Branch) => branch.sold[at],
    }),
  ]),
  { id: 'open', header: 'Trading', type: 'boolean', width: 92 },
];
const BRANCHES = branchesOf(100_000);

function BandTable() {
  return (
    <div className="specimen-data-table">
      <DataTable
        label="Branches by quarter"
        data={BRANCHES}
        columns={BRANCH_COLUMNS}
        rowId={(branch) => branch.id}
        selection="multiple"
        tools={['search', 'filter', 'columns', 'export']}
        height={560}
      />
    </div>
  );
}

/** Bands over columns, two deep. Drag a band to move all its columns, or drag one column out and the band comes twice. */
export const Bands: Story = { render: () => <BandTable /> };

function ExportTable() {
  const [server] = useServer(100_000);
  return (
    <div className="specimen-data-table">
      <DataTable
        label="Orders"
        data={server.source}
        columns={ORDER_COLUMNS}
        rowId={(order) => order.id}
        selection="multiple"
        tools={['search', 'filter', 'columns', 'export']}
        actions={<Failing server={server} />}
        height={560}
      />
    </div>
  );
}

/** A file of every row that matches, or of the selected ones, as CSV or Excel. The server sends 1,000 rows at a time. */
export const Export: Story = { render: () => <ExportTable /> };

function SelectTable() {
  const [server] = useServer(100_000);
  const [sent, setSent] = useState<RowSelection | undefined>(undefined);
  return (
    <div className="specimen-data-table">
      <DataTable
        label="Orders"
        data={server.source}
        columns={ORDER_COLUMNS}
        rowId={(order) => order.id}
        selection="multiple"
        selectionActions={(selection) => (
          <Button size="sm" variant="quiet" onClick={() => setSent(selection)}>
            Send again
          </Button>
        )}
        tools={['search', 'filter', 'columns']}
        actions={<Failing server={server} />}
        height={560}
      />
      <p className="specimen-log" data-sent="">
        {sent ? JSON.stringify(sent) : 'Nothing sent'}
      </p>
    </div>
  );
}

/** Select all covers every row that matches, loaded or not. The product gets the filter and what was left out, not 100,000 ids. */
export const SelectAll: Story = { render: () => <SelectTable /> };

const PRODUCTS = productsOf(2000);
const WAIT = 300;

const checkPrice = async (price: number | null) => {
  if (price === null) return 'Give a price';
  await new Promise((resolve) => setTimeout(resolve, WAIT));
  return price < 0 ? 'A price cannot be below zero' : undefined;
};

const PRODUCT_COLUMNS: readonly DataColumn<Product>[] = [
  {
    id: 'name',
    header: 'Product',
    width: '2fr',
    minWidth: 180,
    edit: true,
    groupable: false,
    phone: 'title',
  },
  {
    id: 'category',
    header: 'Category',
    width: 140,
    options: CATEGORIES.map((name) => ({ value: name, label: name })),
    edit: true,
    phone: 'meta',
  },
  {
    id: 'price',
    header: 'Price',
    type: 'number',
    width: 120,
    format: money,
    aggregate: 'sum',
    groupable: false,
    edit: { validate: checkPrice },
    phone: 'end',
  },
  { id: 'stock', header: 'Stock', type: 'number', width: 100, groupable: false, edit: true },
  { id: 'reviewed', header: 'Reviewed', type: 'date', width: 140, edit: true },
  { id: 'active', header: 'On sale', type: 'boolean', width: 110, edit: true, phone: 'meta' },
  { id: 'id', header: 'Code', width: 110, tone: 'muted', groupable: false },
];

function EditTable() {
  const [products, setProducts] = useState<readonly Product[]>(PRODUCTS);
  return (
    <div className="specimen-data-table">
      <DataTable
        label="Products"
        data={products}
        columns={PRODUCT_COLUMNS}
        rowId={(product) => product.id}
        defaultState={{
          sort: [{ column: 'price', direction: 'ascending' }],
          filter: { match: 'all', rules: [{ column: 'price', operator: 'less', value: 100 }] },
        }}
        onEdit={({ rowId, row }) =>
          setProducts((now) => now.map((product) => (product.id === rowId ? row : product)))
        }
        detail={(product) => (
          <PropertyList>
            <Property label="Code">{product.id}</Property>
            <Property label="Category">{product.category}</Property>
            <Property label="In stock">{product.stock}</Property>
          </PropertyList>
        )}
        tools={['search', 'filter', 'columns']}
        height={560}
      />
    </div>
  );
}

/** Edits in a sorted and filtered table. The server checks a price in 300 ms. An edited row stays where it is until focus leaves it. */
export const Editing: Story = { render: () => <EditTable /> };

const FOLDER_COLUMNS: readonly DataColumn<Folder>[] = [
  { id: 'name', header: 'Name', width: '1fr' },
  { id: 'size', header: 'Size', type: 'number', width: 88 },
  { id: 'updated', header: 'Updated', type: 'date', width: 124, tone: 'muted' },
];

const never: DataSource<Order> = { load: () => new Promise(() => undefined) };
const broken: DataSource<Order> = {
  load: () => Promise.reject(new Error('The server answered 503')),
};
const SMALL = ORDER_COLUMNS.slice(0, 4);

function Specimen(props: Omit<DataTableProps<Order>, 'columns' | 'rowId'>) {
  return <DataTable columns={SMALL} rowId={(order) => order.id} {...props} />;
}

const THREE = FEW.slice(0, 3);
const FIVE = FEW.slice(0, 5);
const BRANCHES_SHOWN = BRANCHES.slice(0, 3);

function Folders() {
  const tree = useMemo(() => ({ children: (folder: Folder) => folder.children }), []);
  return (
    <DataTable
      label="Folders"
      data={FOLDERS}
      columns={FOLDER_COLUMNS}
      rowId={(folder) => folder.id}
      tree={tree}
      defaultState={{ expanded: ['reports', 'reports/2026'] }}
    />
  );
}

export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid specimen-data-tables">
      <div data-state="rest">
        <Specimen
          label="Selected"
          data={THREE}
          selection="multiple"
          defaultState={{ selection: { mode: 'include', ids: ['ORD-000002'] } }}
        />
      </div>
      <div data-state="hover">
        <Specimen label="Hover" data={THREE} rowMenu={() => <MenuItem>Open</MenuItem>} />
      </div>
      <div data-state="focus">
        <Specimen label="Focus" data={THREE} />
      </div>
      <Specimen
        label="Sorted by two columns"
        data={THREE}
        defaultState={{
          sort: [
            { column: 'status', direction: 'ascending' },
            { column: 'amount', direction: 'descending' },
          ],
        }}
      />
      <Specimen
        label="Grouped"
        data={FIVE}
        defaultState={{ groupBy: ['status'], expanded: ['["shipped"]'] }}
      />
      <Folders />
      <DataTable
        label="With bands"
        data={BRANCHES_SHOWN}
        columns={BRANCH_COLUMNS.slice(0, 6)}
        rowId={(branch) => branch.id}
      />
      <Specimen
        label="With a detail"
        data={THREE}
        detail={(order) => order.note ?? 'No note'}
        defaultState={{ details: ['ORD-000001'] }}
      />
      <Specimen label="Pages" data={FEW} pageSize={3} />
      <Specimen label="Loading" data={never} height={200} />
      <Specimen label="Failed" data={broken} />
      <Specimen label="Empty" data={[]} />
      <Specimen label="No match" data={THREE} defaultState={{ search: 'nothing like this' }} />
    </div>
  ),
  parameters: {
    controls: { disable: true },
    pseudo: {
      hover: '[data-state="hover"] tbody tr:first-child',
      focusVisible: '[data-state="focus"] tbody tr:first-child td:nth-child(2)',
    },
  },
};
