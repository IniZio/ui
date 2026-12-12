import { useState } from 'react';
import { Button } from '../../components/Button';
import { FilterBar } from '../../components/FilterBar';
import { FilterChip } from '../../components/FilterChip';
import { GroupHeader } from '../../components/GroupHeader';
import { Icon, type GlyphName } from '../../components/Icon';
import { IconButton } from '../../components/IconButton';
import { MenuItem } from '../../components/Menu';
import { PageHead } from '../../components/PageHead';
import { Panel } from '../../components/Panel';
import { Priority, type PriorityLevel } from '../../components/Priority';
import { Select } from '../../components/Select';
import { Status } from '../../components/Status';
import { Table, TableCell, TableRow } from '../../components/Table';
import { Tag, type TagHue } from '../../components/Tag';
import { Text } from '../../components/Text';
import { RUNS, type Run } from './data';
import { Workspace } from './Workspace';

const LEVELS: readonly PriorityLevel[] = ['none', 'low', 'medium', 'high'];

const TAGS = new Map<number, readonly { hue: TagHue; label: string }[]>([
  [1496, [{ hue: 'amber', label: 'flaky' }]],
  [1495, [{ hue: 'red', label: 'regression' }]],
  [1494, [{ hue: 'green', label: 'infra' }]],
  [1491, [{ hue: 'teal', label: 'mobile' }]],
  [1486, [{ hue: 'blue', label: 'perf' }]],
  [
    1484,
    [
      { hue: 'red', label: 'regression' },
      { hue: 'purple', label: 'security' },
    ],
  ],
]);

const GROUPS: readonly { name: string; glyph: GlyphName }[] = [
  { name: 'Running', glyph: 'circle-dot' },
  { name: 'Failed', glyph: 'circle-x' },
  { name: 'Queued', glyph: 'circle-dashed' },
  { name: 'Passed', glyph: 'circle-check' },
  { name: 'Canceled', glyph: 'circle-x' },
];

const rowId = (run: Run) => `rt-run-${run.id}`;

function RunRow({ run, hidden }: { run: Run; hidden: boolean }) {
  return (
    <TableRow id={rowId(run)} hidden={hidden} interactive>
      <TableCell width="xs">
        <Priority level={LEVELS[run.id % LEVELS.length] ?? 'none'} />
      </TableCell>
      <TableCell kind="id">#{run.id}</TableCell>
      <TableCell>
        <span className="scr-run-name">
          <Text truncate>{run.name}</Text>
          {(TAGS.get(run.id) ?? []).map((tag) => (
            <Tag key={tag.label} hue={tag.hue}>
              {tag.label}
            </Tag>
          ))}
        </span>
      </TableCell>
      <TableCell>
        <Status tone={run.status}>{run.statusText}</Status>
      </TableCell>
      <TableCell kind="muted">{run.branch}</TableCell>
      <TableCell kind="muted" align="end">
        {run.started}
      </TableCell>
    </TableRow>
  );
}

/** The runs toolbar: filter chips with an add action and a match mode, over a table whose rows are grouped by status. */
export function RunsToolbarScreen() {
  const [filters, setFilters] = useState({ branch: true, status: true });
  const [closed, setClosed] = useState<readonly string[]>(['Canceled']);
  const shown = RUNS.filter(
    (run) =>
      (!filters.branch || run.branch === 'main') &&
      (!filters.status || run.statusText !== 'Canceled'),
  );
  const groups = GROUPS.flatMap((group) => {
    const runs = shown.filter((run) => run.statusText === group.name);
    return runs.length > 0 ? [{ ...group, runs }] : [];
  });
  return (
    <Workspace current="Runs" width="wide">
      <div className="scr-runs">
        <PageHead className="scr-head" title="Runs" subtitle="86" />
        <Panel aria-label="All runs">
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
            {filters.status && (
              <FilterChip
                property="Status"
                glyph="circle-dot"
                operator="is not"
                value="Canceled"
                valueMenu={
                  <>
                    <MenuItem>Canceled</MenuItem>
                    <MenuItem>Queued</MenuItem>
                  </>
                }
                onRemove={() => setFilters((now) => ({ ...now, status: false }))}
              />
            )}
            {filters.branch && (
              <FilterChip
                property="Branch"
                glyph="git-branch"
                operator="is"
                value="main"
                onRemove={() => setFilters((now) => ({ ...now, branch: false }))}
              />
            )}
          </FilterBar>
          <Table aria-label="Runs grouped by status">
            <thead>
              <TableRow>
                <TableCell header width="xs">
                  Priority
                </TableCell>
                <TableCell header width="xs">
                  Run
                </TableCell>
                <TableCell header>Name</TableCell>
                <TableCell header>Status</TableCell>
                <TableCell header>Branch</TableCell>
                <TableCell header align="end">
                  Updated
                </TableCell>
              </TableRow>
            </thead>
            {groups.map((group) => {
              const open = !closed.includes(group.name);
              return (
                <tbody key={group.name}>
                  <GroupHeader
                    as="row"
                    colSpan={6}
                    name={group.name}
                    count={group.runs.length}
                    glyph={group.glyph}
                    actions={
                      <IconButton icon="plus" label={`Add run to ${group.name}`} size="sm" />
                    }
                    expanded={open}
                    onExpandedChange={(next) =>
                      setClosed((now) =>
                        next ? now.filter((name) => name !== group.name) : [...now, group.name],
                      )
                    }
                    controls={group.runs.map(rowId).join(' ')}
                  />
                  {group.runs.map((run) => (
                    <RunRow key={run.id} run={run} hidden={!open} />
                  ))}
                </tbody>
              );
            })}
          </Table>
        </Panel>
      </div>
    </Workspace>
  );
}
