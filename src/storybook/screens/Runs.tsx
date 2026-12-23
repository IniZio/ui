import { useMemo, useState, type ReactNode } from 'react';
import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { Checkbox } from '../../components/Checkbox';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { Dialog, DialogClose, DialogTrigger } from '../../components/Dialog';
import { Field } from '../../components/Field';
import { FilterBar } from '../../components/FilterBar';
import { FilterChip } from '../../components/FilterChip';
import { GroupHeader } from '../../components/GroupHeader';
import { Icon } from '../../components/Icon';
import { IconButton } from '../../components/IconButton';
import { Input } from '../../components/Input';
import { InputGroup } from '../../components/InputGroup';
import { Kbd } from '../../components/Kbd';
import {
  Menu,
  MenuCheckboxItem,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSubmenu,
} from '../../components/Menu';
import { Meter } from '../../components/Meter';
import { Popover, PopoverSection } from '../../components/Popover';
import { Priority } from '../../components/Priority';
import { SaveBar } from '../../components/SaveBar';
import { Select } from '../../components/Select';
import { Skeleton } from '../../components/Skeleton';
import { Status, type StatusTone } from '../../components/Status';
import { Switch } from '../../components/Switch';
import { Table, TableCell, TableRow, TableTitle, type TableColumn } from '../../components/Table';
import { Tabs, TabsList, TabsTab } from '../../components/Tabs';
import { Tag } from '../../components/Tag';
import { Text } from '../../components/Text';
import { ToggleChip, ToggleChips } from '../../components/ToggleChips';
import { VisuallyHidden } from '../../components/VisuallyHidden';
import {
  ago,
  duration,
  LABEL_HUE,
  ME,
  PEOPLE,
  PRIORITIES,
  SAMPLE_RUNS,
  STATUS_TEXT,
  type PersonKey,
  type RunLabel,
  type RunStatus,
  type SampleRun,
} from './sample';
import { useNarrow } from '../../narrow';
import { Shell } from './Shell';

/** Which overlay a story opens on load. */
export type RunsOverlay = 'menu' | 'display' | 'dialog';

export const TONE: Record<RunStatus, StatusTone> = {
  passed: 'ok',
  failed: 'bad',
  running: 'run',
  queued: 'info',
  canceled: 'neutral',
  waiting: 'wait',
};

/** Select, priority, id, status, title, branch, coverage, duration, assignee, updated, actions: priority, coverage and duration give way below 1200px wide, where the full sidebar leaves the title too little room. */
const COLUMNS: readonly TableColumn[] = [
  {},
  { hide: 'below-1200' },
  {},
  {},
  {},
  {},
  { hide: 'below-1200' },
  { hide: 'below-1200' },
  {},
  {},
  {},
];

const PRIORITY_GLYPH = ['pr-0', 'pr-1', 'pr-2', 'pr-3'] as const;
const PRIORITY_NAME = ['No priority', 'Low', 'Medium', 'High'] as const;

type Tab = 'all' | 'running' | 'failed' | 'mine';
type Grouping = 'status' | 'assignee' | 'branch' | 'none';

const inTab = (run: SampleRun, tab: Tab) =>
  tab === 'all' ||
  (tab === 'running' && (run.status === 'running' || run.status === 'queued')) ||
  (tab === 'failed' && run.status === 'failed') ||
  (tab === 'mine' && run.who === ME);

type Group = { id: string; name: string; glyph: ReactNode; runs: SampleRun[] };

function groupsOf(runs: SampleRun[], by: Grouping): Group[] {
  const sorted = [...runs].sort((a, b) => a.minutes - b.minutes || b.id - a.id);
  if (by === 'none') return [{ id: 'all', name: '', glyph: null, runs: sorted }];
  if (by === 'status') {
    const parts: [string, string, StatusTone, (r: SampleRun) => boolean][] = [
      ['progress', 'In progress', 'run', (r) => r.status === 'running' || r.status === 'queued'],
      [
        'attention',
        'Needs attention',
        'bad',
        (r) => r.status === 'failed' || r.status === 'canceled',
      ],
      ['passed', 'Passed', 'ok', (r) => r.status === 'passed'],
    ];
    return parts.flatMap(([id, name, tone, test]) => {
      const runs = sorted.filter(test);
      return runs.length > 0 ? [{ id, name, glyph: <Status tone={tone} />, runs }] : [];
    });
  }
  if (by === 'assignee') {
    return (Object.keys(PEOPLE) as PersonKey[]).flatMap((key) => {
      const who = PEOPLE[key];
      const runs = sorted.filter((r) => r.who === key);
      if (runs.length === 0) return [];
      const glyph = <Avatar name={who.name} initials={who.initials} hue={who.hue} size="sm" />;
      return [{ id: `a-${key}`, name: who.name, glyph, runs }];
    });
  }
  return [...new Set(sorted.map((r) => r.branch))].sort().map((branch) => ({
    id: `b-${branch}`,
    name: branch,
    glyph: <Icon name="git-branch" />,
    runs: sorted.filter((r) => r.branch === branch),
  }));
}

function RowMenu({ run, defaultOpen }: { run: SampleRun; defaultOpen: boolean }) {
  return (
    <Menu
      defaultOpen={defaultOpen}
      trigger={<IconButton icon="dots" label={`More actions for run ${run.id}`} size="sm" />}
    >
      <MenuItem icon="external-link" shortcut={['⏎']}>
        Open run
      </MenuItem>
      <MenuItem icon="refresh" shortcut={['R']}>
        Re-run
      </MenuItem>
      <MenuItem icon="link" shortcut={['⌘', 'L']}>
        Copy link
      </MenuItem>
      <MenuItem icon="copy" shortcut={['⌘', '⇧', 'C']}>
        Copy run ID
      </MenuItem>
      <MenuSeparator />
      <MenuSubmenu label="Assign to" icon="user">
        <MenuRadioGroup defaultValue={run.who}>
          {(Object.keys(PEOPLE) as PersonKey[]).map((key) => (
            <MenuRadioItem
              key={key}
              value={key}
              icon={
                <Avatar
                  name={PEOPLE[key].name}
                  initials={PEOPLE[key].initials}
                  hue={PEOPLE[key].hue}
                  size="xs"
                />
              }
            >
              {PEOPLE[key].name}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuSubmenu>
      <MenuSubmenu label="Set priority" icon="pr-3">
        <MenuRadioGroup defaultValue={PRIORITIES[run.priority]}>
          {([3, 2, 1, 0] as const).map((level) => (
            <MenuRadioItem key={level} value={PRIORITIES[level]} icon={PRIORITY_GLYPH[level]}>
              {PRIORITY_NAME[level]}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuSubmenu>
      <MenuSubmenu label="Add labels" icon="tag">
        {(Object.keys(LABEL_HUE) as RunLabel[]).map((label) => (
          <MenuCheckboxItem key={label} defaultChecked={run.labels.includes(label)}>
            <Tag hue={LABEL_HUE[label]}>{label}</Tag>
          </MenuCheckboxItem>
        ))}
      </MenuSubmenu>
      <MenuSeparator />
      <MenuItem icon="close" shortcut={['⌥', 'X']} disabled>
        Cancel run
      </MenuItem>
      <MenuItem icon="trash" tone="danger" shortcut={['⌘', '⌫']}>
        Delete run
      </MenuItem>
    </Menu>
  );
}

type RowProps = {
  run: SampleRun;
  picked: boolean;
  onPick: (on: boolean) => void;
  id: string;
  hidden: boolean;
  menuOpen: boolean;
};

function RunRow({ run, picked, onPick, id, hidden, menuOpen }: RowProps) {
  const who = PEOPLE[run.who];
  return (
    <TableRow id={id} hidden={hidden} interactive selected={picked}>
      <TableCell kind="select">
        <Checkbox
          aria-label={`Select run ${run.id}`}
          checked={picked}
          onChange={(event) => onPick(event.currentTarget.checked)}
        />
      </TableCell>
      <TableCell kind="mark">
        <Priority level={PRIORITIES[run.priority] ?? 'none'} />
      </TableCell>
      <TableCell kind="id" part="meta">
        #{run.id}
      </TableCell>
      <TableCell kind="mark" part="lead">
        <Status tone={TONE[run.status]}>
          <VisuallyHidden>{STATUS_TEXT[run.status]}</VisuallyHidden>
        </Status>
      </TableCell>
      <TableCell part="title">
        <TableTitle
          labels={run.labels.map((label) => (
            <Tag key={label} hue={LABEL_HUE[label]}>
              {label}
            </Tag>
          ))}
        >
          <a className="scr-link" href={`#run-${run.id}`}>
            {run.name}
          </a>
        </TableTitle>
      </TableCell>
      <TableCell part="meta" truncate>
        <Tag glyph="git-branch">{run.branch}</Tag>
      </TableCell>
      <TableCell align="end">
        {run.coverage === null ? (
          <Text tone="muted">—</Text>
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
      <TableCell kind="muted" align="end" part="meta">
        {duration(run.seconds)}
      </TableCell>
      <TableCell kind="mark" part="trailing">
        <Avatar name={who.name} initials={who.initials} hue={who.hue} size="sm" />
      </TableCell>
      <TableCell kind="muted" align="end" part="meta">
        <time>{ago(run.minutes)}</time>
      </TableCell>
      <TableCell kind="actions">
        <RowMenu run={run} defaultOpen={menuOpen} />
      </TableCell>
    </TableRow>
  );
}

function Display({
  defaultOpen,
  grouping,
  onGrouping,
  showPassed,
  onShowPassed,
}: {
  defaultOpen: boolean;
  grouping: Grouping;
  onGrouping: (value: Grouping) => void;
  showPassed: boolean;
  onShowPassed: (value: boolean) => void;
}) {
  return (
    <Popover
      defaultOpen={defaultOpen}
      align="end"
      label="Display options"
      trigger={
        <Button>
          <Icon name="sliders" />
          Display
        </Button>
      }
      footer={
        <Button variant="quiet" size="sm">
          Reset to default
        </Button>
      }
    >
      <PopoverSection>
        <Tabs defaultValue="list" variant="segmented" fill>
          <TabsList label="Layout">
            <TabsTab value="list">
              <Icon name="list" />
              List
            </TabsTab>
            <TabsTab value="board">
              <Icon name="columns" />
              Board
            </TabsTab>
          </TabsList>
        </Tabs>
        <div className="scr-between">
          <Text>Grouping</Text>
          <Select
            aria-label="Grouping"
            value={grouping}
            onChange={(event) => onGrouping(event.currentTarget.value as Grouping)}
          >
            <option value="status">Status</option>
            <option value="assignee">Assignee</option>
            <option value="branch">Branch</option>
            <option value="none">None</option>
          </Select>
        </div>
        <div className="scr-between">
          <Text>Ordering</Text>
          <span className="scr-cluster">
            <Select aria-label="Ordering" defaultValue="updated">
              <option value="updated">Updated</option>
              <option value="priority">Priority</option>
              <option value="duration">Duration</option>
              <option value="coverage">Coverage</option>
            </Select>
            <IconButton icon="arrow-down" label="Descending" />
          </span>
        </div>
      </PopoverSection>
      <PopoverSection>
        <Switch
          track="end"
          checked={showPassed}
          onChange={(event) => onShowPassed(event.currentTarget.checked)}
        >
          Show passed runs
        </Switch>
        <Switch track="end">Show empty groups</Switch>
      </PopoverSection>
      <PopoverSection>
        <Text tone="muted" size="small">
          Display properties
        </Text>
        <ToggleChips aria-label="Display properties">
          {[
            'Priority',
            'ID',
            'Status',
            'Labels',
            'Branch',
            'Coverage',
            'Duration',
            'Assignee',
            'Updated',
          ].map((name) => (
            <ToggleChip key={name} defaultPressed>
              {name}
            </ToggleChip>
          ))}
        </ToggleChips>
      </PopoverSection>
    </Popover>
  );
}

function NewRun({ defaultOpen }: { defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title="New run"
      hint
      text="Runs the selected suite against a branch. Results arrive in your inbox when it finishes."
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
          <DialogClose render={<Button variant="primary" shortcut={['⌘', '⏎']} />}>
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

type FilterKey = 'created' | 'branch';

const PLACEHOLDERS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];

function LoadingRows() {
  return (
    <Table density="compact" className="scr-fixed" aria-label="Runs" aria-busy="true">
      <tbody>
        {PLACEHOLDERS.map((row) => (
          <TableRow key={row}>
            <TableCell kind="select">
              <Skeleton variant="circle" size="sm" />
            </TableCell>
            <TableCell kind="mark" />
            <TableCell className="scr-c-id">
              <Skeleton length="short" />
            </TableCell>
            <TableCell kind="mark" />
            <TableCell>
              <Skeleton length={row < 'e' ? 'long' : 'full'} />
            </TableCell>
            <TableCell className="scr-c-branch">
              <Skeleton length="long" />
            </TableCell>
            <TableCell className="scr-c-cov">
              <Skeleton />
            </TableCell>
            <TableCell className="scr-c-dur">
              <Skeleton length="short" />
            </TableCell>
            <TableCell kind="mark">
              <Skeleton variant="circle" size="sm" />
            </TableCell>
            <TableCell className="scr-c-upd">
              <Skeleton length="short" />
            </TableCell>
            <TableCell kind="actions" />
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}

export type RunsScreenProps = {
  overlay?: RunsOverlay;
  /** What stands in for the table: placeholders while loading, an empty result, or a failed request. */
  state?: 'loading' | 'empty' | 'error';
};

/** The Runs screen: header bar, tabs with counts, a filter bar, and a grouped table with row selection. */
export function RunsScreen({ overlay, state }: RunsScreenProps) {
  const [tab, setTab] = useState<Tab>('all');
  const [filters, setFilters] = useState<FilterKey[]>(['created', 'branch']);
  const [query, setQuery] = useState('');
  const [grouping, setGrouping] = useState<Grouping>('status');
  const [showPassed, setShowPassed] = useState(true);
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set());
  const [picked, setPicked] = useState<ReadonlySet<number>>(new Set());
  const [selecting, setSelecting] = useState(false);
  const narrow = useNarrow();

  const base = useMemo(
    () =>
      SAMPLE_RUNS.filter(
        (run) =>
          (!filters.includes('created') || run.minutes <= 10080) &&
          (!filters.includes('branch') || run.branch !== 'release/4.1') &&
          (showPassed || run.status !== 'passed') &&
          (query === '' ||
            `${run.name} ${run.branch} ${run.id} ${run.labels.join(' ')} ${PEOPLE[run.who].name}`
              .toLowerCase()
              .includes(query.toLowerCase())),
      ),
    [filters, showPassed, query],
  );
  const shown = base.filter((run) => inTab(run, tab));
  const groups = groupsOf(shown, grouping);
  const count = (t: Tab) => base.filter((run) => inTab(run, t)).length;
  const every = shown.length > 0 && shown.every((run) => picked.has(run.id));
  const some = shown.some((run) => picked.has(run.id));
  const pick = (id: number, on: boolean) =>
    setPicked((now) => {
      const next = new Set(now);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const menuRow = overlay === 'menu' ? 1505 : undefined;

  const actions = (
    <>
      <InputGroup
        type="search"
        className="scr-hsearch"
        aria-label="Search runs"
        placeholder="Search runs"
        value={query}
        onChange={(event) => setQuery(event.currentTarget.value)}
        start={<Icon name="search" />}
        end={<Kbd>/</Kbd>}
      />
      <Display
        defaultOpen={overlay === 'display'}
        grouping={grouping}
        onGrouping={setGrouping}
        showPassed={showPassed}
        onShowPassed={setShowPassed}
      />
      <NewRun defaultOpen={overlay === 'dialog'} />
    </>
  );

  return (
    <Shell
      menu={
        narrow && (
          <MenuItem icon="circle-check" onClick={() => setSelecting(true)}>
            Select runs
          </MenuItem>
        )
      }
      current="Runs"
      trail={[{ label: 'Northwind', href: '#northwind' }]}
      page="Runs"
      actions={actions}
    >
      <div className="scr-tabbar">
        <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)} variant="segmented">
          <TabsList label="Run views">
            <TabsTab value="all" count={count('all')}>
              All
            </TabsTab>
            <TabsTab value="running" count={count('running')}>
              Running
            </TabsTab>
            <TabsTab value="failed" count={count('failed')}>
              Failed
            </TabsTab>
            <TabsTab value="mine" count={count('mine')}>
              Mine
            </TabsTab>
          </TabsList>
        </Tabs>
      </div>
      <FilterBar
        label="Filters"
        count={shown.length}
        add={
          <Button variant="quiet" size="sm">
            <Icon name="plus" />
            Filter
          </Button>
        }
        mode={
          <Select size="sm" aria-label="Match filters" defaultValue="all">
            <option value="all">Match all</option>
            <option value="any">Match any</option>
          </Select>
        }
      >
        {filters.includes('created') && (
          <FilterChip
            property="Created"
            glyph="calendar"
            operator="in last"
            value="7 days"
            onRemove={() => setFilters((now) => now.filter((f) => f !== 'created'))}
          />
        )}
        {filters.includes('branch') && (
          <FilterChip
            property="Branch"
            glyph="git-branch"
            operator="is not"
            value="release/4.1"
            onRemove={() => setFilters((now) => now.filter((f) => f !== 'branch'))}
          />
        )}
      </FilterBar>
      {state === 'loading' ? (
        <LoadingRows />
      ) : state === 'empty' ? (
        <div className="scr-state-body">
          <EmptyState
            glyph="search"
            headingLevel={2}
            title="No runs match these filters"
            text="Nothing ran for payments-api in the last 7 days. Widen the project or the status, or start a run."
            action={<Button variant="primary">Clear filters</Button>}
          />
        </div>
      ) : state === 'error' ? (
        <div className="scr-state-body">
          <ErrorState
            headingLevel={2}
            title="Runs could not be loaded"
            text="The runs service did not answer. Your filters are kept, so retrying shows the same list."
            detail={'GET /v1/runs?window=7d 503 Service Unavailable\nrequest id req_8f3a2c19'}
            retryLabel="Retrying"
            retrying
            onRetry={() => {}}
          />
        </div>
      ) : (
        <Table
          density="compact"
          className="scr-fixed"
          aria-label="Runs, grouped by status"
          columns={COLUMNS}
          phone="list"
          selecting={selecting}
        >
          <thead>
            <tr>
              <TableCell header kind="select">
                <Checkbox
                  aria-label="Select all runs shown"
                  checked={every}
                  indeterminate={some && !every}
                  onChange={(event) =>
                    setPicked(
                      event.currentTarget.checked ? new Set(shown.map((r) => r.id)) : new Set(),
                    )
                  }
                />
              </TableCell>
              <TableCell header kind="mark">
                <VisuallyHidden>Priority</VisuallyHidden>
              </TableCell>
              <TableCell header className="scr-c-id">
                Run
              </TableCell>
              <TableCell header kind="mark">
                <VisuallyHidden>Status</VisuallyHidden>
              </TableCell>
              <TableCell header>Title</TableCell>
              <TableCell header className="scr-c-branch">
                Branch
              </TableCell>
              <TableCell header align="end" className="scr-c-cov">
                Coverage
              </TableCell>
              <TableCell header align="end" className="scr-c-dur">
                Duration
              </TableCell>
              <TableCell header kind="mark" className="scr-c-who">
                <VisuallyHidden>Assignee</VisuallyHidden>
              </TableCell>
              <TableCell header align="end" className="scr-c-upd" sort="descending">
                Updated
              </TableCell>
              <TableCell header kind="actions">
                <VisuallyHidden>Actions</VisuallyHidden>
              </TableCell>
            </tr>
          </thead>
          {groups.map((group) => {
            const open = !folded.has(group.id);
            const rows = group.runs.map((run) => `run-${run.id}`).join(' ');
            return (
              <tbody key={group.id}>
                {group.name !== '' && (
                  <GroupHeader
                    as="row"
                    colSpan={11}
                    name={group.name}
                    glyph={group.glyph ?? undefined}
                    count={group.runs.length}
                    expanded={open}
                    controls={rows}
                    onExpandedChange={(next) =>
                      setFolded((now) => {
                        const copy = new Set(now);
                        if (next) copy.delete(group.id);
                        else copy.add(group.id);
                        return copy;
                      })
                    }
                    actions={
                      <IconButton icon="plus" label={`Add run to ${group.name}`} size="sm" />
                    }
                  />
                )}
                {group.runs.map((run) => (
                  <RunRow
                    key={run.id}
                    id={`run-${run.id}`}
                    run={run}
                    hidden={!open}
                    picked={picked.has(run.id)}
                    onPick={(on) => pick(run.id, on)}
                    menuOpen={run.id === menuRow}
                  />
                ))}
              </tbody>
            );
          })}
        </Table>
      )}
      <div className="scr-foot">
        <Text tone="muted" size="small">
          {shown.length} of {SAMPLE_RUNS.length} runs
          {shown.length === SAMPLE_RUNS.length ? '' : ' match the view'}
        </Text>
        <Button variant="quiet" size="sm">
          <Icon name="download" />
          Export CSV
        </Button>
      </div>
      {(picked.size > 0 || selecting) && (
        <SaveBar
          variant="selection"
          label="Selection"
          glyph={null}
          message={
            <>
              <Text weight="strong">{picked.size}</Text> selected
            </>
          }
          actions={
            <>
              <Button size="sm" shortcut={['R']}>
                <Icon name="refresh" />
                Re-run
              </Button>
              <Button size="sm" shortcut={['E']}>
                <Icon name="archive" />
                Archive
              </Button>
              <IconButton
                icon="close"
                label="Clear selection"
                size="sm"
                onClick={() => {
                  setPicked(new Set());
                  setSelecting(false);
                }}
              />
            </>
          }
        />
      )}
    </Shell>
  );
}
