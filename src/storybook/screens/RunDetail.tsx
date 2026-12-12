import { Avatar } from '../../components/Avatar';
import { Breadcrumb } from '../../components/Breadcrumb';
import { Button } from '../../components/Button';
import { Checkbox } from '../../components/Checkbox';
import { Icon } from '../../components/Icon';
import { List, ListItem } from '../../components/List';
import { MenuItem } from '../../components/Menu';
import { PageHead } from '../../components/PageHead';
import { Popover, PopoverSection } from '../../components/Popover';
import { ProgressRing } from '../../components/ProgressRing';
import { Property, PropertyList } from '../../components/PropertyList';
import { Status } from '../../components/Status';
import { StatusDot } from '../../components/StatusDot';
import { Switch } from '../../components/Switch';
import { Text } from '../../components/Text';
import { Timeline, TimelineItem } from '../../components/Timeline';
import { Workspace } from './Workspace';

const STEPS = [
  { name: 'Install dependencies', tone: 'ok', took: '14s' },
  { name: 'Lint and format', tone: 'ok', took: '9s' },
  { name: 'Contract tests, ledger-service', tone: 'bad', took: '41s' },
  { name: 'Browser tests, checkout flow', tone: 'run', took: '3m' },
  { name: 'Publish report', tone: 'neutral', took: '' },
] as const;

const DONE = STEPS.filter((step) => step.tone === 'ok' || step.tone === 'bad').length;

function DisplayOptions() {
  return (
    <Popover
      trigger={<Button>Display</Button>}
      title="Display"
      footer={<Button variant="quiet">Reset to default</Button>}
    >
      <PopoverSection>
        <Switch defaultChecked>Show passed steps</Switch>
        <Switch>Show skipped steps</Switch>
      </PopoverSection>
      <PopoverSection>
        <Checkbox defaultChecked>Show durations</Checkbox>
        <Checkbox defaultChecked>Show activity</Checkbox>
      </PopoverSection>
    </Popover>
  );
}

function Steps() {
  return (
    <section className="scr-stack-2" aria-labelledby="rd-steps">
      <div className="scr-between">
        <Text as="h2" size="section" weight="strong" id="rd-steps">
          Steps
        </Text>
        <span className="scr-cluster">
          <ProgressRing label="Steps finished" value={DONE} max={STEPS.length} />
          <Text size="small" tone="muted">
            {DONE} of {STEPS.length} finished
          </Text>
        </span>
      </div>
      <List aria-label="Steps">
        {STEPS.map((step) => (
          <ListItem
            key={step.name}
            title={<Status tone={step.tone}>{step.name}</Status>}
            meta={step.took || undefined}
          />
        ))}
      </List>
    </section>
  );
}

function Activity() {
  return (
    <section className="scr-stack-2" aria-labelledby="rd-activity">
      <Text as="h2" size="section" weight="strong" id="rd-activity">
        Activity
      </Text>
      <Timeline aria-label="Run activity">
        <TimelineItem avatar={<Avatar name="Sam Kade" size="sm" />} time="12m ago">
          <Text weight="strong">Sam Kade</Text> started this run on main
        </TimelineItem>
        <TimelineItem glyph="status-bad" tone="bad" time="9m ago">
          <Text weight="strong">Contract tests</Text> failed on the first attempt
        </TimelineItem>
        <TimelineItem glyph="rotate-ccw" time="8m ago">
          Review agent retried the step twice
        </TimelineItem>
        <TimelineItem avatar={<Avatar name="Ines Varga" size="sm" />} time="6m ago">
          <Text weight="strong">Ines Varga</Text> commented: the schema change probably broke the
          fixture
        </TimelineItem>
        <TimelineItem glyph="status-run" tone="info" time="3m ago">
          <Text weight="strong">Browser tests</Text> started on 4 shards
        </TimelineItem>
      </Timeline>
    </section>
  );
}

function Properties() {
  return (
    <aside className="scr-detail-side scr-stack-2" aria-labelledby="rd-props">
      <Text as="h2" size="section" weight="strong" id="rd-props">
        Properties
      </Text>
      <PropertyList>
        <Property
          label="Status"
          menu={
            <>
              <MenuItem>Queued</MenuItem>
              <MenuItem>Running</MenuItem>
              <MenuItem>Canceled</MenuItem>
            </>
          }
        >
          <Icon name="status-run" />
          Running
        </Property>
        <Property
          label="Priority"
          menu={
            <>
              <MenuItem>Low</MenuItem>
              <MenuItem>Medium</MenuItem>
              <MenuItem>High</MenuItem>
            </>
          }
        >
          <Icon name="pr-3" />
          High
        </Property>
        <Property
          label="Assignee"
          menu={
            <>
              <MenuItem>Sam Kade</MenuItem>
              <MenuItem>Ines Varga</MenuItem>
            </>
          }
        >
          <Avatar name="Sam Kade" size="sm" />
          Sam Kade
        </Property>
        <Property
          label="Branch"
          menu={
            <>
              <MenuItem>main</MenuItem>
              <MenuItem>release</MenuItem>
            </>
          }
        >
          <Icon name="git-branch" />
          main
        </Property>
        <Property label="Trigger">
          <Icon name="zap" />
          Push to main
        </Property>
        <Property label="Duration">
          <Icon name="clock" />
          2m 14s
        </Property>
        <Property label="Review">
          <StatusDot tone="warn" label="Needs attention" />
          Needs attention
        </Property>
      </PropertyList>
    </aside>
  );
}

/** A run: breadcrumb, title and Display options, the steps with a progress ring, the activity timeline, and the properties in a side pane. */
export function RunDetailScreen() {
  return (
    <Workspace current="Runs" width="wide">
      <div className="scr-detail">
        <div className="scr-detail-main">
          <Breadcrumb
            aria-label="Run location"
            items={[
              { label: 'Northwind', href: '#northwind' },
              { label: 'payments-api', href: '#payments-api' },
            ]}
            current="Run #1508"
          />
          <PageHead
            title="Checkout flow regression"
            subtitle="#1508"
            actions={
              <>
                <DisplayOptions />
                <Button variant="primary">Re-run</Button>
              </>
            }
          />
          <Steps />
          <Activity />
        </div>
        <Properties />
      </div>
    </Workspace>
  );
}
