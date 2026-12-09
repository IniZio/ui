import type { ReactNode } from 'react';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { IconButton } from '../../components/IconButton';
import { Input } from '../../components/Input';
import { Menu, MenuItem, MenuSeparator } from '../../components/Menu';
import { Meter, type MeterTone } from '../../components/Meter';
import { PageHead } from '../../components/PageHead';
import { Pager } from '../../components/Pager';
import { Panel } from '../../components/Panel';
import { Select } from '../../components/Select';
import { Status } from '../../components/Status';
import { Table, TableCell, TableRow } from '../../components/Table';
import { Tabs, TabsList, TabsTab } from '../../components/Tabs';
import { VisuallyHidden } from '../../components/VisuallyHidden';
import { RUNS, type Run } from './data';
import { Screen } from './Shell';

const coverageTone = (value: number): MeterTone =>
  value < 60 ? 'bad' : value < 80 ? 'warn' : 'default';

function RowMenu({ id }: { id: string }) {
  return (
    <Menu trigger={<IconButton icon="dots" label={`Actions for ${id}`} size="sm" />}>
      <MenuItem icon="play">Rerun</MenuItem>
      <MenuItem icon="copy">Copy link</MenuItem>
      <MenuSeparator />
      <MenuItem icon="trash" tone="danger">
        Delete
      </MenuItem>
    </Menu>
  );
}

function RunRow({ run, selected }: { run: Run; selected: boolean }) {
  return (
    <TableRow interactive selected={selected}>
      <TableCell kind="id">{run.id}</TableCell>
      <TableCell truncate>{run.name}</TableCell>
      <TableCell>
        <Status tone={run.status}>{run.statusText}</Status>
      </TableCell>
      <TableCell>
        {run.coverage === null ? (
          '–'
        ) : (
          <Meter
            kind="measure"
            value={run.coverage}
            tone={coverageTone(run.coverage)}
            label={`Coverage of ${run.id}`}
            showValue
            valueText={`${run.coverage}%`}
          />
        )}
      </TableCell>
      <TableCell align="end">{run.duration}</TableCell>
      <TableCell kind="muted">{run.started}</TableCell>
      <TableCell align="end">
        <RowMenu id={run.id} />
      </TableCell>
    </TableRow>
  );
}

/** The column heads. The runs table and its loading state share them. */
export function RunsHead() {
  return (
    <thead>
      <TableRow>
        <TableCell header width="sm">
          Run
        </TableCell>
        <TableCell header width="fill">
          Name
        </TableCell>
        <TableCell header width="md">
          Status
        </TableCell>
        <TableCell header width="lg">
          Coverage
        </TableCell>
        <TableCell header align="end" width="sm">
          Duration
        </TableCell>
        <TableCell header width="sm">
          Started
        </TableCell>
        <TableCell header align="end" width="xs">
          <VisuallyHidden>Actions</VisuallyHidden>
        </TableCell>
      </TableRow>
    </thead>
  );
}

/** Fourteen runs, one of them selected. */
export function RunsTable() {
  return (
    <Table>
      <RunsHead />
      <tbody>
        {RUNS.map((run, i) => (
          <RunRow key={run.id} run={run} selected={i === 2} />
        ))}
      </tbody>
    </Table>
  );
}

type RunsPageProps = {
  /** What fills the panel: the table, or the state that stands in for it. */
  children: ReactNode;
  /** The row under the table. */
  foot?: ReactNode;
};

/** The runs page frame: head, filters and one panel. Layout only. */
export function RunsPage({ children, foot }: RunsPageProps) {
  return (
    <Screen current="Runs" width="wide">
      <PageHead
        title="Runs"
        description="126 runs in the last 30 days across 9 projects. Open one to see what it did and what it needs from you."
        actions={
          <>
            <Button>
              <Icon name="upload" />
              Export
            </Button>
            <Button variant="primary">
              <Icon name="play" />
              New run
            </Button>
          </>
        }
      />
      <div className="scr-filters">
        <Input
          type="search"
          className="scr-search"
          placeholder="Search by name or run id"
          aria-label="Search runs"
        />
        <Select className="scr-select" aria-label="Project" defaultValue="all">
          <option value="all">All projects</option>
          <option value="shop-web">shop-web</option>
          <option value="shop-api">shop-api</option>
          <option value="ferry-web">ferry-web</option>
        </Select>
        <Tabs defaultValue="all" className="scr-push">
          <TabsList label="Filter by status">
            <TabsTab value="all">All 126</TabsTab>
            <TabsTab value="running">Running 3</TabsTab>
            <TabsTab value="failed">Failed 11</TabsTab>
            <TabsTab value="passed">Passed 108</TabsTab>
          </TabsList>
        </Tabs>
      </div>
      <Panel variant="well" title="All runs" foot={foot}>
        {children}
      </Panel>
    </Screen>
  );
}

/** The runs page as it is when data has arrived. */
export function RunsScreen() {
  return (
    <RunsPage foot={<Pager label="1–14 of 126" hasPrevious={false} />}>
      <RunsTable />
    </RunsPage>
  );
}
