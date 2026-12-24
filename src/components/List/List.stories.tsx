import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Avatar } from '../Avatar';
import { Badge } from '../Badge';
import { Icon } from '../Icon';
import { IconButton } from '../IconButton';
import { Skeleton } from '../Skeleton';
import { Status } from '../Status';
import { VisuallyHidden } from '../VisuallyHidden';
import { List, ListItem } from './List';

const meta = {
  title: 'Base Components/Data Display/List',
  component: List,
  args: { 'aria-label': 'Recent runs' },
  argTypes: {
    'aria-label': { control: 'text', description: 'Accessible name of the list.' },
    children: { control: false, description: 'The ListItem rows.' },
  },
} satisfies Meta<typeof List>;

export default meta;
type Story = StoryObj<typeof meta>;

const mark = (tone: 'ok' | 'warn' | 'bad') => (
  <Icon
    name={`status-${tone}`}
    label={tone === 'ok' ? 'Passed' : tone === 'warn' ? 'Needs review' : 'Failed'}
  />
);

/** Play with the list name via controls. */
export const Default: Story = {
  render: (args) => (
    <div className="specimen-list">
      <List {...args}>
        <ListItem
          href="#one"
          leading={mark('warn')}
          title="Partial refund on checkout orders"
          summary="Needs a decision on the shipping fee, and whether gift cards are refunded as cash."
          meta="40 min"
        />
        <ListItem
          href="#two"
          leading={mark('ok')}
          title="Dependency sweep"
          summary="4 pull requests opened. 2 upgrades left for you."
          meta="1 h"
        />
        <ListItem
          href="#three"
          leading={mark('ok')}
          title="Search index rebuild"
          summary="Finished in 24 minutes."
          meta="Thu"
        />
      </List>
    </div>
  ),
};

/** Static, link and button rows, a long title and summary that are cut, a Badge and an Avatar at the lead, a stacked item for comments, two inbox rows with a mark, a time and row actions, one row per forced state, and the current row in the selection fill. Only a link or a button row fills on hover and press. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-list">
      <List {...args}>
        <ListItem
          data-state="rest"
          href="#rest"
          leading={<Icon name="status-ok" />}
          title="Rest"
          summary="A link row at rest."
          meta="09:12"
        />
        <ListItem
          data-state="hover"
          href="#hover"
          leading={<Icon name="status-warn" />}
          title="Hover"
          summary="A link row with the pointer on it."
          meta="09:06"
        />
        <ListItem
          data-state="pressed"
          href="#pressed"
          leading={<Icon name="status-bad" />}
          title="Pressed"
          summary="A link row while it is pressed."
          meta="Sun"
        />
        <ListItem
          data-state="focus"
          href="#focus"
          leading={<Icon name="status-ok" />}
          title="Focus"
          summary="A link row with keyboard focus."
          meta="Fri"
        />
        <ListItem
          data-state="current"
          current="page"
          href="#current"
          leading={<Icon name="status-ok" />}
          title="Current"
          summary="The open row, in the soft selection fill."
          meta="Thu"
        />
        <ListItem
          onClick={() => {}}
          leading={mark('ok')}
          title="Button row"
          summary="The whole row is one button."
          meta={<Badge tone="ok">Ready</Badge>}
        />
        <ListItem
          leading={mark('ok')}
          title="Static row with a long title that does not fit on one line at this width"
          summary="Its summary is cut first, and the time stays."
          meta="Thu"
        />
        <ListItem
          leading={<Avatar name="Priya Nair" size="sm" />}
          title="Priya Nair"
          summary="A row that leads with an avatar and ends with a count."
          meta="12"
        />
        <ListItem title={<Skeleton length="long" />} />
        <ListItem title={<Skeleton length="short" />} summary={<Skeleton length="long" />} />
        <ListItem
          layout="stacked"
          leading={<Avatar name="Jordan Alvarez" size="sm" />}
          title="Jordan Alvarez"
          summary="Counter says 1, but tiles 2 and 3 both look saved after hover. This one is long enough to wrap onto a second line of the item."
          meta="2 h ago"
        />
        <ListItem
          layout="inbox"
          unread
          href="#inbox-1"
          leading={
            <Avatar name="Ines Varga" badge={{ glyph: 'at-sign', label: 'mentioned you' }} />
          }
          title="Review the ledger migration plan"
          summary="Ines Varga mentioned you: can you confirm the rollback step?"
          status={
            <Status tone="warn">
              <VisuallyHidden>Waiting</VisuallyHidden>
            </Status>
          }
          meta="4m ago"
          actions={
            <>
              <IconButton
                icon="archive"
                label="Archive: Review the ledger migration plan"
                size="sm"
              />
              <IconButton icon="clock" label="Snooze: Review the ledger migration plan" size="sm" />
            </>
          }
        />
        <ListItem
          layout="inbox"
          href="#inbox-2"
          leading={
            <Avatar
              name="Review agent"
              initials="AG"
              badge={{ glyph: 'close', label: 'failed', tone: 'bad' }}
            />
          }
          title="Refund webhooks failed on retry"
          summary="2 of 38 tests fail after the timeout change; reverting one line is proposed"
          status={
            <Status tone="bad">
              <VisuallyHidden>Failed</VisuallyHidden>
            </Status>
          }
          meta="12m ago"
          actions={
            <>
              <IconButton
                icon="archive"
                label="Archive: Refund webhooks failed on retry"
                size="sm"
              />
              <IconButton icon="clock" label="Snooze: Refund webhooks failed on retry" size="sm" />
            </>
          }
        />
      </List>
      <List aria-label="Steps">
        <ListItem
          href="#step-1"
          layout="step"
          leading={
            <Status tone="ok">
              <VisuallyHidden>Passed</VisuallyHidden>
            </Status>
          }
          code="#1508.1"
          title="Install dependencies and build"
          meta={
            <>
              <Badge glyph="clock">48s</Badge>
              <Badge>cache hit</Badge>
            </>
          }
          trailing={<Avatar name="Review agent" initials="AG" size="sm" />}
        />
        <ListItem
          href="#step-2"
          layout="step"
          leading={
            <Status tone="bad">
              <VisuallyHidden>Failed</VisuallyHidden>
            </Status>
          }
          code="#1508.2"
          title="Contract tests, ledger-service"
          meta={<Badge glyph="rotate-ccw">2 retries</Badge>}
          trailing={<Avatar name="Dov Almeida" initials="DA" size="sm" />}
        />
      </List>
    </div>
  ),
  parameters: {
    controls: { disable: true },
    pseudo: {
      hover: '[data-state="hover"]',
      active: '[data-state="pressed"]',
      focusVisible: '[data-state="focus"]',
    },
  },
};
