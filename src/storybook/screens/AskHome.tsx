import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { Panel } from '../../components/Panel';
import { Select } from '../../components/Select';
import { Status } from '../../components/Status';
import { Table, TableCell, TableRow } from '../../components/Table';
import { Textarea } from '../../components/Textarea';
import { PlainShell } from './Shell';

type Item = { title: string; summary: string; time: string };

const NEEDS_YOU: Item[] = [
  {
    title: 'Partial refund on checkout orders',
    summary: 'Needs a decision on the shipping fee, and whether gift cards are refunded as cash.',
    time: '40 min',
  },
  {
    title: 'Dependency sweep',
    summary: 'Jordan updated this recipe. Take the change for Harbor shop?',
    time: '1 h',
  },
];

const CAME_BACK: Item[] = [
  {
    title: 'Where does staging get its TLS certificate?',
    summary: 'cert-manager, with a Let’s Encrypt DNS challenge on the staging zone.',
    time: '09:12',
  },
  {
    title: 'Dependency sweep · Mon 7 Dec',
    summary: '4 pull requests opened. 2 upgrades left for you.',
    time: '09:06',
  },
  {
    title: 'Proof for pull request #488',
    summary: 'Passed 5 of 5 steps. Posted on the pull request.',
    time: 'Sun',
  },
  {
    title: 'Wishlist button, kept after sign-in',
    summary: 'v3: saved items merge on sign-in. 2 comments are waiting for an answer.',
    time: 'Fri',
  },
  {
    title: 'Search index rebuild',
    summary: 'Finished in 24 minutes. Product search now includes archived items.',
    time: 'Thu',
  },
];

function ItemList({
  items,
  glyph,
  label,
}: {
  items: Item[];
  glyph: 'status-warn' | 'status-ok';
  label: string;
}) {
  return (
    <Table className="scr-fixed">
      <colgroup>
        <col className="scr-col-mark" />
        <col className="scr-col-title" />
        <col />
        <col className="scr-col-short" />
      </colgroup>
      <tbody>
        {items.map((item) => (
          <TableRow key={item.title} interactive>
            <TableCell>
              <Icon name={glyph} label={label} />
            </TableCell>
            <TableCell>
              <strong>{item.title}</strong>
            </TableCell>
            <TableCell kind="muted">{item.summary}</TableCell>
            <TableCell kind="muted" align="end">
              {item.time}
            </TableCell>
          </TableRow>
        ))}
      </tbody>
    </Table>
  );
}

/** The home page: ask for something, then see what is waiting and what came back. */
export function AskHome() {
  return (
    <PlainShell>
      <div className="scr-prompt">
        <Textarea
          rows={3}
          aria-label="Ask or describe a change"
          placeholder="Ask your workspace, or describe a change…"
        />
        <div className="scr-between">
          <Select aria-label="Repository" defaultValue="harbor-shop">
            <option value="harbor-shop">example-org/harbor-shop</option>
            <option value="ferry-tickets">example-org/ferry-tickets</option>
            <option value="docs-site">example-org/docs-site</option>
          </Select>
          <Button variant="primary">Start</Button>
        </div>
      </div>
      <Panel title="Needs you">
        <ItemList items={NEEDS_YOU} glyph="status-warn" label="Needs you" />
      </Panel>
      <Panel title="Came back">
        <ItemList items={CAME_BACK} glyph="status-ok" label="Done" />
      </Panel>
      <p className="scr-cluster scr-muted">
        <Status tone="run">Working on 2</Status>
        <span>Proof for pull request #491 · Why is the product feed slow on Mondays?</span>
      </p>
    </PlainShell>
  );
}
