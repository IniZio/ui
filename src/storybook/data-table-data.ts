import { localSource } from '../components/DataTable/engine/local.ts';
import type { CellValue, DataSource, EngineColumn } from '../components/DataTable/engine/types.ts';

/** The rows of the DataTable stories and their fake server. Everything comes from the row's number, so every visit shows the same rows. */

export type OrderStatus = 'queued' | 'packed' | 'shipped' | 'delivered' | 'failed' | 'returned';

export type Order = {
  id: string;
  customer: string;
  region: string;
  status: OrderStatus;
  amount: number;
  quantity: number;
  carrier: string;
  owner: string;
  placed: string;
  weight: number;
  insured: boolean;
  note: string | null;
};

export const STATUSES: readonly { value: OrderStatus; label: string }[] = [
  { value: 'queued', label: 'Queued' },
  { value: 'packed', label: 'Packed' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'failed', label: 'Failed' },
  { value: 'returned', label: 'Returned' },
];

const FIRST = [
  'Harbour',
  'Juniper',
  'Northgate',
  'Willow',
  'Copper',
  'Meridian',
  'Saltmarsh',
  'Tern',
];
const SECOND = [
  'Books',
  'Supply',
  'Kitchens',
  'Cycles',
  'Gardens',
  'Optics',
  'Records',
  'Bakery',
  'Tools',
];
const LANDS = ['North', 'South', 'East', 'West', 'Central'];
const PLACES = ['Coast', 'Valley', 'Hills', 'Lakes', 'Plains', 'Islands', 'Forest', 'Moor'];
const CARRIERS = ['Swift Post', 'Blue Line', 'Overland', 'Parcel Co'];
const OWNERS = [
  'Mira Vance',
  'Dov Almeida',
  'Ines Okafor',
  'Theo Lindqvist',
  'Priya Raman',
  'Sam Okoye',
];
const NOTES = ['Leave with the front desk', 'Call before delivery', 'Fragile', null, null, null];

/** A number from 0 up to 1 that depends only on the row and what it is for. */
function chance(row: number, use: number): number {
  let mixed = Math.imul(row + 1, 0x9e3779b1) ^ Math.imul(use + 7, 0x85ebca6b);
  mixed = Math.imul(mixed ^ (mixed >>> 15), 0x2c1b3c6d);
  mixed = Math.imul(mixed ^ (mixed >>> 13), 0x297a2d39);
  return ((mixed ^ (mixed >>> 16)) >>> 0) / 2 ** 32;
}
const pick = <T>(from: readonly T[], row: number, use: number): T =>
  from[Math.floor(chance(row, use) * from.length)] as T;

const statusOf = (row: number): OrderStatus => {
  const at = chance(row, 3);
  const steps: [number, OrderStatus][] = [
    [0.12, 'queued'],
    [0.2, 'packed'],
    [0.38, 'shipped'],
    [0.76, 'delivered'],
    [0.942, 'failed'],
  ];
  return steps.find(([limit]) => at < limit)?.[1] ?? 'returned';
};

const START = Date.UTC(2026, 0, 1);

export const orderAt = (row: number): Order => ({
  id: `ORD-${String(row + 1).padStart(6, '0')}`,
  customer: `${pick(FIRST, row, 0)} ${pick(SECOND, row, 1)}`,
  region: `${pick(LANDS, row, 2)} ${pick(PLACES, row, 9)}`,
  status: statusOf(row),
  amount: Math.round(chance(row, 4) ** 2 * 480_000 + 900) / 100,
  quantity: 1 + Math.floor(chance(row, 5) * 40),
  carrier: pick(CARRIERS, row, 6),
  owner: pick(OWNERS, row, 7),
  placed: new Date(START + Math.floor(chance(row, 8) * 340) * 86_400_000)
    .toISOString()
    .slice(0, 10),
  weight: Math.round(chance(row, 10) * 400) / 10,
  insured: chance(row, 11) > 0.6,
  note: pick(NOTES, row, 12),
});

export const ordersOf = (count: number): Order[] =>
  Array.from({ length: count }, (_, row) => orderAt(row));

const plain = (value: CellValue) => (value === null || value === undefined ? '' : String(value));
const column = (
  id: keyof Order,
  type: EngineColumn<Order>['type'] = 'text',
  searchable = false,
): EngineColumn<Order> => ({
  id,
  type,
  searchable,
  read: (row) => row[id],
  text: (row) => plain(row[id]),
});

/** What the server knows of its own columns. Search reads the order number and the customer. */
const SERVER_COLUMNS: readonly EngineColumn<Order>[] = [
  column('id', 'text', true),
  column('customer', 'text', true),
  column('region'),
  column('status', 'enum'),
  column('amount', 'number'),
  column('quantity', 'number'),
  column('carrier'),
  column('owner'),
  column('placed', 'date'),
  column('weight', 'number'),
  column('insured', 'boolean'),
  column('note'),
];

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new Error('Dropped'));
    });
  });

export type FakeServer = {
  source: DataSource<Order>;
  /** While true every request fails. */
  failing: boolean;
  /** The ranges asked for so far, oldest first. */
  log: string[];
};

/** A server with this many orders that answers after 150 ms, or fails when told to. */
export function fakeServer(count: number, onLog: (log: readonly string[]) => void): FakeServer {
  const rows = localSource(ordersOf(count), { columns: SERVER_COLUMNS, rowId: (row) => row.id });
  const server: FakeServer = {
    failing: false,
    log: [],
    source: {
      async load(query, options) {
        const { start, end, path } = query;
        server.log.push(`${[...path, ''].join(' / ')}${start} to ${end}`);
        onLog([...server.log]);
        await wait(150, options.signal);
        if (server.failing) throw new Error('The server answered 503');
        return rows.load(query, options);
      },
      async ids(query, options) {
        await wait(150, options.signal);
        if (server.failing) throw new Error('The server answered 503');
        return rows.ids?.(query, options) ?? [];
      },
    },
  };
  return server;
}

export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  reviewed: string;
  active: boolean;
};

export const CATEGORIES = ['Lighting', 'Storage', 'Textiles', 'Tableware', 'Garden'] as const;
const THINGS = ['Lamp', 'Basket', 'Throw', 'Bowl', 'Planter', 'Shelf', 'Jug', 'Stool'];
const KINDS = ['Oak', 'Linen', 'Glass', 'Clay', 'Steel', 'Wool', 'Cane', 'Slate'];

export const productsOf = (count: number): Product[] =>
  Array.from({ length: count }, (_, row) => ({
    id: `SKU-${String(row + 1).padStart(4, '0')}`,
    name: `${pick(KINDS, row, 20)} ${pick(THINGS, row, 21).toLowerCase()} ${row + 1}`,
    category: pick(CATEGORIES, row, 22),
    price: Math.round(chance(row, 23) * 18_000 + 200) / 100,
    stock: Math.floor(chance(row, 24) * 500),
    reviewed: new Date(START + Math.floor(chance(row, 25) * 340) * 86_400_000)
      .toISOString()
      .slice(0, 10),
    active: chance(row, 26) > 0.25,
  }));

/** One line of a wide plan: a name and a figure for each week and measure. */
export type PlanLine = { id: string; name: string; owner: string; figures: readonly number[] };

export const planOf = (lines: number, figures: number): PlanLine[] =>
  Array.from({ length: lines }, (_, row) => ({
    id: `L${row + 1}`,
    name: `${pick(FIRST, row, 30)} ${pick(SECOND, row, 31)} ${row + 1}`,
    owner: pick(OWNERS, row, 32),
    figures: Array.from({ length: figures }, (_none, at) =>
      Math.round(chance(row, 40 + at) * 90_000),
    ),
  }));

/** One branch of a shop's year: what it planned and what it sold in each quarter, with the same two measures in all four. */
export type Branch = {
  id: string;
  name: string;
  region: string;
  opened: string;
  open: boolean;
  staff: number;
  planned: readonly number[];
  sold: readonly number[];
};

export const branchesOf = (count: number): Branch[] =>
  Array.from({ length: count }, (_, row) => {
    const planned = [0, 1, 2, 3].map((quarter) =>
      Math.round(chance(row, 60 + quarter) * 90_000 + 8000),
    );
    return {
      id: `BR-${String(row + 1).padStart(6, '0')}`,
      name: `${pick(FIRST, row, 50)} ${pick(SECOND, row, 51)}`,
      region: `${pick(LANDS, row, 52)} ${pick(PLACES, row, 53)}`,
      opened: new Date(Date.UTC(2001, 0, 1) + Math.floor(chance(row, 54) * 9000) * 86_400_000)
        .toISOString()
        .slice(0, 10),
      open: chance(row, 55) > 0.1,
      staff: 3 + Math.floor(chance(row, 56) * 60),
      planned,
      sold: planned.map((plan, quarter) =>
        Math.round(plan * (0.7 + chance(row, 70 + quarter) * 0.6)),
      ),
    };
  });

export type Folder = {
  id: string;
  name: string;
  size: number;
  updated: string;
  children?: readonly Folder[];
};

export const FOLDERS: readonly Folder[] = [
  {
    id: 'reports',
    name: 'Reports',
    size: 482,
    updated: '2026-11-30',
    children: [
      {
        id: 'reports/2026',
        name: '2026',
        size: 310,
        updated: '2026-11-30',
        children: [
          { id: 'reports/2026/q1', name: 'First quarter', size: 120, updated: '2026-04-02' },
          { id: 'reports/2026/q2', name: 'Second quarter', size: 190, updated: '2026-07-01' },
        ],
      },
      { id: 'reports/plan', name: 'Plan', size: 172, updated: '2026-02-14' },
    ],
  },
  { id: 'readme', name: 'Read me', size: 4, updated: '2026-01-09' },
];
