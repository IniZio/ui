import { Table } from './Table';

export const tables = [
  <Table key="a" columns={[{ hide: 'tablet' }, { hide: 'below-900' }, { hide: 'below-1200' }]} />,
  // @ts-expect-error a column gives way at the widths named, and no others
  <Table key="b" columns={[{ hide: 'below-600' }]} />,
];
