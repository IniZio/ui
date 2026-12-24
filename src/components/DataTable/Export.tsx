import { Button } from '../Button';
import { Icon } from '../Icon';
import { Menu, MenuGroup, MenuItem } from '../Menu';
import { ProgressRing } from '../ProgressRing';
import type { ExportTool, ExportWork } from './use-export-tool.ts';
import s from './DataTable.module.css';

const figure = (count: number) => count.toLocaleString('en');
const rowsOf = (count: number) => `${figure(count)} ${count === 1 ? 'row' : 'rows'}`;

type ExportMenuProps = {
  tool: ExportTool;
  /** How many rows match, when it is known, and how many are selected. */
  total: number | undefined;
  selected: number;
};

/** The Export button with its menu: a file of every row that matches, and one of the selected rows. */
export function ExportMenu({ tool, total, selected }: ExportMenuProps) {
  const busy = tool.work?.status === 'running';
  const items = (rows: 'all' | 'selected') => (
    <>
      <MenuItem disabled={busy} onClick={() => tool.start({ kind: 'csv', rows })}>
        CSV
      </MenuItem>
      <MenuItem disabled={busy} onClick={() => tool.start({ kind: 'xlsx', rows })}>
        Excel
      </MenuItem>
    </>
  );
  return (
    <Menu
      trigger={
        <Button variant="quiet" collapse data-export="">
          <Icon name="download" />
          Export
        </Button>
      }
    >
      <MenuGroup label={total === undefined ? 'All rows' : `All ${rowsOf(total)}`}>
        {items('all')}
      </MenuGroup>
      {selected > 0 && (
        <MenuGroup label={`${figure(selected)} selected`}>{items('selected')}</MenuGroup>
      )}
    </Menu>
  );
}

function progressText({ progress }: ExportWork & { status: 'running' }): string {
  if (!progress) return 'Exporting';
  const { done, total } = progress;
  if (total === undefined) return `${rowsOf(done)} read`;
  return done < total ? `${figure(done)} of ${rowsOf(total)}` : 'Writing the file';
}

type ExportStateProps = {
  tool: ExportTool;
  /** Puts focus on the Export button before the control that has it goes. */
  onLeave: () => void;
};

/** How far a long export is, or why it failed. */
export function ExportState({ tool, onLeave }: ExportStateProps) {
  const { work } = tool;
  if (!work || (work.status === 'running' && !work.shows)) return null;
  const leave = (action: () => void) => () => {
    onLeave();
    action();
  };
  if (work.status === 'failed')
    return (
      <div className={s.exporting} data-failed="">
        <Icon name="status-bad" />
        <span>The export failed. {work.message}</span>
        <Button size="sm" onClick={leave(() => tool.start(work.again))}>
          Try again
        </Button>
        <Button size="sm" variant="quiet" aria-label="Dismiss" onClick={leave(tool.dismiss)}>
          <Icon name="close" />
        </Button>
      </div>
    );
  const { progress } = work;
  return (
    <div className={s.exporting}>
      <ProgressRing
        label="Rows exported"
        value={progress?.total === undefined ? undefined : progress.done}
        max={progress?.total}
      />
      <span>{progressText(work)}</span>
      <Button size="sm" variant="quiet" onClick={leave(tool.cancel)}>
        Cancel
      </Button>
    </div>
  );
}
