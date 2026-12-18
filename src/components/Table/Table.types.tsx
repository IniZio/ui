import { Table, TableTitle } from './Table';

export const tables = [
  <Table key="a" columns={[{ hide: 'tablet' }, { hide: 'below-900' }, { hide: 'below-1200' }]} />,
  <TableTitle key="s" strong>
    Run
  </TableTitle>,
  <Table key="c" columns={[{ width: 320 }, { width: '30%' }, {}]} />,
  // @ts-expect-error a share is a percent, so a bare number string is not one
  <Table key="d" columns={[{ width: '30' }]} />,
  // @ts-expect-error a column gives way at the widths named, and no others
  <Table key="b" columns={[{ hide: 'below-600' }]} />,
];
