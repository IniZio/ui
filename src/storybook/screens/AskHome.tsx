import { Button } from '../../components/Button';
import { Composer } from '../../components/Composer';
import { Icon } from '../../components/Icon';
import { IconButton } from '../../components/IconButton';
import { List, ListItem } from '../../components/List';
import { Menu, MenuItem } from '../../components/Menu';
import { PageHead } from '../../components/PageHead';
import { Panel } from '../../components/Panel';
import { Status, type StatusTone } from '../../components/Status';
import { Text } from '../../components/Text';
import { VisuallyHidden } from '../../components/VisuallyHidden';
import { Workspace } from './Workspace';

type Item = { title: string; summary: string; time: string; tone: StatusTone; mark: string };

const NEEDS_YOU: Item[] = [
  {
    title: 'Approve a schema change in ledger-service',
    summary: 'Adds a nullable currency column. It wants a yes before migrating staging.',
    time: '4 min',
    tone: 'warn',
    mark: 'Question',
  },
  {
    title: 'Refund webhooks failed on retry',
    summary: '2 of 38 tests fail after the timeout change; it proposes reverting one line.',
    time: '12 min',
    tone: 'bad',
    mark: 'Failed',
  },
  {
    title: 'Review the checkout copy changes',
    summary: 'Nine strings changed in web-checkout, with before and after screenshots.',
    time: '1 h',
    tone: 'info',
    mark: 'Review',
  },
];

const CAME_BACK: Item[] = [
  {
    title: 'Upgrade Playwright to 1.58',
    summary: 'All 412 tests pass. One flaky test is quarantined with a note.',
    time: '2 h',
    tone: 'ok',
    mark: 'Done',
  },
  {
    title: 'Explain the coverage drop in payments-api',
    summary: 'Generated clients are now counted; it suggests an ignore rule.',
    time: '3 h',
    tone: 'ok',
    mark: 'Done',
  },
  {
    title: 'Draft release notes for 4.2',
    summary: 'Eleven changes grouped by area, ready to paste.',
    time: 'Yesterday',
    tone: 'ok',
    mark: 'Done',
  },
  {
    title: 'Find slow tests in web-checkout',
    summary: 'Five tests take 61% of the time; all wait on a fixed sleep.',
    time: 'Yesterday',
    tone: 'ok',
    mark: 'Done',
  },
];

function Items({ items, label }: { items: Item[]; label: string }) {
  return (
    <List aria-label={label}>
      {items.map((item) => (
        <ListItem
          key={item.title}
          href="#result"
          layout="stacked"
          leading={
            item.tone === 'ok' ? (
              <Icon name="tick" label={item.mark} className="scr-done" />
            ) : (
              <Status tone={item.tone}>
                <VisuallyHidden>{item.mark}</VisuallyHidden>
              </Status>
            )
          }
          title={item.title}
          summary={item.summary}
          meta={item.time}
        />
      ))}
    </List>
  );
}

function Picker({ icon, label, options }: { icon?: 'folder'; label: string; options: string[] }) {
  return (
    <Menu
      trigger={
        <Button variant="quiet" size="sm">
          {icon && <Icon name={icon} />}
          {label}
          <Icon name="chevron-down" />
        </Button>
      }
    >
      {options.map((option) => (
        <MenuItem key={option}>{option}</MenuItem>
      ))}
    </Menu>
  );
}

/** The home page: ask for something, then see what is waiting and what came back. */
export function AskHome() {
  return (
    <Workspace current="Ask" width="wide">
      <div className="scr-ask">
        <PageHead title="Good afternoon, Sam" align="center" />
        <Composer
          label="Ask for a review, a fix or a run"
          placeholder="Ask for a review, a fix or a run"
          hint
          start={
            <>
              <IconButton icon="paperclip" label="Attach files" size="sm" />
              <Picker
                icon="folder"
                label="payments-api"
                options={['payments-api', 'web-checkout', 'ledger-service']}
              />
              <Picker label="Auto" options={['Auto', 'Quick', 'Thorough']} />
            </>
          }
          end={
            <Button type="submit" variant="primary" size="sm" aria-label="Send" disabled>
              <Icon name="arrow-up" />
            </Button>
          }
        />
        <div className="scr-ask-lists">
          <Panel
            title={
              <>
                Needs you <span>3</span>
              </>
            }
            headingLevel={2}
          >
            <Items items={NEEDS_YOU} label="Needs you" />
          </Panel>
          <Panel
            title={
              <>
                Came back <span>4</span>
              </>
            }
            headingLevel={2}
          >
            <Items items={CAME_BACK} label="Came back" />
          </Panel>
          <Text as="p" tone="muted" size="small" className="scr-wip">
            <Status tone="run">
              <VisuallyHidden>Running</VisuallyHidden>
            </Status>
            Working on 2: refactor ledger client, update payment snapshots
          </Text>
        </div>
      </div>
    </Workspace>
  );
}
