import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { Skeleton } from '../../components/Skeleton';
import { Table, TableCell, TableRow } from '../../components/Table';
import { RunsColgroup, RunsHead, RunsPage } from './RunsPage';

const meta = {
  title: 'Screens/Runs states',
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const PLACEHOLDER_ROWS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];

function LoadingRows() {
  return (
    <Table className="scr-fixed" aria-busy="true">
      <RunsColgroup />
      <RunsHead />
      <tbody>
        {PLACEHOLDER_ROWS.map((row) => (
          <TableRow key={row}>
            <TableCell>
              <Skeleton length="short" />
            </TableCell>
            <TableCell>
              <Skeleton length={row < 'e' ? 'long' : 'full'} />
            </TableCell>
            <TableCell>
              <Skeleton length="long" />
            </TableCell>
            <TableCell>
              <Skeleton />
            </TableCell>
            <TableCell>
              <Skeleton length="short" />
            </TableCell>
            <TableCell>
              <Skeleton length="long" />
            </TableCell>
            <TableCell>
              <Skeleton variant="circle" size="sm" />
            </TableCell>
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}

/** The first load: the frame is there, and the rows are placeholders of the size they will have. */
export const Loading: Story = {
  render: () => (
    <RunsPage>
      <LoadingRows />
    </RunsPage>
  ),
};

/** No run matches the filters, and the next step is one press away. */
export const Empty: Story = {
  render: () => (
    <RunsPage>
      <div className="scr-state-body">
        <EmptyState
          glyph="search"
          title="No runs match these filters"
          text="Nothing ran for shop-api in the last 30 days. Widen the project or the status, or start a run."
          action={<Button variant="primary">Clear filters</Button>}
        />
      </div>
    </RunsPage>
  ),
};

/** The request failed and the retry is running. */
export const Failed: Story = {
  render: () => (
    <RunsPage>
      <div className="scr-state-body">
        <ErrorState
          title="Runs could not be loaded"
          text="The runs service did not answer. Your filters are kept, so retrying shows the same list."
          detail={'GET /v1/runs?window=30d 503 Service Unavailable\nrequest id req_8f3a2c19'}
          retryLabel="Retrying"
          retrying
          onRetry={() => {}}
        />
      </div>
    </RunsPage>
  ),
};
