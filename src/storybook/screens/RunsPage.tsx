import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '../../components/Button';
import { Checkbox } from '../../components/Checkbox';
import { Dialog, DialogClose, DialogTrigger } from '../../components/Dialog';
import { Field } from '../../components/Field';
import { Icon } from '../../components/Icon';
import { IconButton } from '../../components/IconButton';
import { Input } from '../../components/Input';
import { InputGroup } from '../../components/InputGroup';
import { Menu, MenuItem, MenuSeparator } from '../../components/Menu';
import { Meter } from '../../components/Meter';
import { PageHead } from '../../components/PageHead';
import { Pager } from '../../components/Pager';
import { Panel } from '../../components/Panel';
import { Select } from '../../components/Select';
import { Status } from '../../components/Status';
import { Table, TableCell, TableRow } from '../../components/Table';
import { Tabs, TabsList, TabsTab } from '../../components/Tabs';
import { Text } from '../../components/Text';
import { ToastProvider, useToast } from '../../components/Toast';
import { VisuallyHidden } from '../../components/VisuallyHidden';
import { RUNS, type Run } from './data';
import { Workspace } from './Workspace';

/** Which overlay a story opens on load. */
export type RunsOverlay = 'dialog' | 'menu' | 'toast';

function RowMenu({ id, defaultOpen }: { id: number; defaultOpen: boolean }) {
  return (
    <Menu
      defaultOpen={defaultOpen}
      trigger={<IconButton icon="dots" label={`More actions for run ${id}`} size="sm" />}
    >
      <MenuItem icon="external-link">Open run</MenuItem>
      <MenuItem icon="refresh" shortcut={['R']}>
        Rerun
      </MenuItem>
      <MenuItem icon="copy">Copy run ID</MenuItem>
      <MenuSeparator />
      <MenuItem icon="pause" disabled>
        Cancel run
      </MenuItem>
      <MenuItem icon="trash" tone="danger">
        Delete run
      </MenuItem>
    </Menu>
  );
}

function RunRow({ run, selected, menuOpen }: { run: Run; selected: boolean; menuOpen: boolean }) {
  return (
    <TableRow interactive selected={selected}>
      <TableCell kind="id">#{run.id}</TableCell>
      <TableCell>
        <span className="scr-run-name">
          <Text truncate>{run.name}</Text>
          <Text tone="muted" size="small">
            {run.branch}
          </Text>
        </span>
      </TableCell>
      <TableCell>
        <Status tone={run.status}>{run.statusText}</Status>
      </TableCell>
      <TableCell>
        {run.coverage === null ? (
          '—'
        ) : (
          <Meter
            kind="measure"
            value={run.coverage}
            label={`Coverage of run ${run.id}`}
            showValue
            valueText={`${run.coverage.toFixed(1)}%`}
          />
        )}
      </TableCell>
      <TableCell kind="muted">{run.duration}</TableCell>
      <TableCell kind="muted">{run.started}</TableCell>
      <TableCell align="end">
        <RowMenu id={run.id} defaultOpen={menuOpen} />
      </TableCell>
    </TableRow>
  );
}

/** The column heads. The runs table and its loading state share them. */
export function RunsHead() {
  return (
    <thead>
      <TableRow>
        <TableCell header className="scr-id">
          Run
        </TableCell>
        <TableCell header>Name</TableCell>
        <TableCell header>Status</TableCell>
        <TableCell header>Coverage</TableCell>
        <TableCell header>Duration</TableCell>
        <TableCell header sort="descending">
          Started
        </TableCell>
        <TableCell header align="end" className="scr-act">
          <VisuallyHidden>Actions</VisuallyHidden>
        </TableCell>
      </TableRow>
    </thead>
  );
}

/** Fourteen runs, the second one selected. */
export function RunsTable({ menuRow }: { menuRow?: number }) {
  return (
    <Table>
      <RunsHead />
      <tbody>
        {RUNS.map((run, i) => (
          <RunRow key={run.id} run={run} selected={i === 1} menuOpen={i === menuRow} />
        ))}
      </tbody>
    </Table>
  );
}

function useExportToast() {
  const toast = useToast();
  return () =>
    toast.add({
      text: 'Export ready',
      description: 'runs.csv, 86 rows, saved to Downloads.',
      tone: 'ok',
      timeout: 3_600_000,
    });
}

function NewRun({ defaultOpen }: { defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const toast = useToast();
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.key !== 'n' || event.metaKey || event.ctrlKey || event.altKey) return;
      if (target?.closest('input, textarea, select, [contenteditable]')) return;
      setOpen(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title="New run"
      text="Runs the selected suite against a branch. Results arrive in Ask when it finishes."
      trigger={
        <DialogTrigger
          render={
            <Button variant="primary" shortcut={['N']}>
              <Icon name="plus" />
              New run
            </Button>
          }
        />
      }
      actions={
        <>
          <DialogClose render={<Button />}>Cancel</DialogClose>
          <DialogClose
            render={
              <Button
                variant="primary"
                onClick={() =>
                  toast.add({
                    text: 'Run #1497 queued',
                    description: 'payments-api, main, touched tests',
                    tone: 'ok',
                    action: { label: 'View' },
                    timeout: 3_600_000,
                  })
                }
              />
            }
          >
            Start run
          </DialogClose>
        </>
      }
    >
      <Field label="Project">
        <Select defaultValue="payments-api">
          <option>payments-api</option>
          <option>web-checkout</option>
          <option>ledger-service</option>
        </Select>
      </Field>
      <Field label="Branch">
        <Input defaultValue="main" />
      </Field>
      <Checkbox defaultChecked>Only tests touched by the diff</Checkbox>
    </Dialog>
  );
}

function RunsHeader({ overlay }: { overlay?: RunsOverlay }) {
  const exported = useExportToast();
  const shown = useRef(false);
  useEffect(() => {
    if (overlay !== 'toast' || shown.current) return;
    shown.current = true;
    exported();
  }, [overlay, exported]);
  return (
    <PageHead
      className="scr-head"
      title="Runs"
      subtitle="86"
      actions={
        <>
          <Button onClick={exported}>
            <Icon name="download" />
            Export
          </Button>
          <NewRun defaultOpen={overlay === 'dialog'} />
        </>
      }
    />
  );
}

type RunsPageProps = {
  /** What fills the panel: the table, or the state that stands in for it. */
  children: ReactNode;
  /** The row under the table. */
  foot?: ReactNode;
  /** The overlay the page opens on load. */
  overlay?: RunsOverlay;
};

/** The runs page frame: head, filters and the table. Layout only. */
export function RunsPage({ children, foot, overlay }: RunsPageProps) {
  return (
    <ToastProvider>
      <Workspace current="Runs" width="wide">
        <div className="scr-runs">
          <RunsHeader overlay={overlay} />
          <div className="scr-filters">
            <InputGroup
              type="search"
              className="scr-search"
              placeholder="Filter runs"
              aria-label="Filter runs"
              start={<Icon name="search" />}
            />
            <Select className="scr-select" aria-label="Branch" defaultValue="all">
              <option value="all">All branches</option>
              <option value="main">main</option>
              <option value="release/4.2">release/4.2</option>
              <option value="fix/*">fix/*</option>
            </Select>
            <Tabs defaultValue="all" variant="segmented">
              <TabsList label="Status filter">
                <TabsTab value="all">All</TabsTab>
                <TabsTab value="running">Running</TabsTab>
                <TabsTab value="failed">Failed</TabsTab>
                <TabsTab value="passed">Passed</TabsTab>
              </TabsList>
            </Tabs>
          </div>
          <Panel aria-label="All runs" foot={foot}>
            {children}
          </Panel>
        </div>
      </Workspace>
    </ToastProvider>
  );
}

type RunsScreenProps = { overlay?: RunsOverlay };

/** The runs page as it is when data has arrived. */
export function RunsScreen({ overlay }: RunsScreenProps) {
  return (
    <RunsPage
      overlay={overlay}
      foot={<Pager buttons="icon" label="1–14 of 86" hasPrevious={false} />}
    >
      <RunsTable menuRow={overlay === 'menu' ? 3 : undefined} />
    </RunsPage>
  );
}
