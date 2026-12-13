import { useState } from 'react';
import { Avatar } from '../../components/Avatar';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Composer } from '../../components/Composer';
import { Icon } from '../../components/Icon';
import { IconButton } from '../../components/IconButton';
import { PageActions } from '../../components/PageActions';
import { PageHead } from '../../components/PageHead';
import { List, ListItem } from '../../components/List';
import { MenuItem } from '../../components/Menu';
import { Meter } from '../../components/Meter';
import { Panel } from '../../components/Panel';
import { Priority } from '../../components/Priority';
import { ProgressRing } from '../../components/ProgressRing';
import { Property, PropertyList } from '../../components/PropertyList';
import { SplitView } from '../../components/SplitView';
import { Status } from '../../components/Status';
import { Tag } from '../../components/Tag';
import { Text } from '../../components/Text';
import { Timeline, TimelineItem } from '../../components/Timeline';
import { VisuallyHidden } from '../../components/VisuallyHidden';
import { TONE } from './Runs';
import {
  ago,
  duration,
  FEED,
  LABEL_HUE,
  PEOPLE,
  PRIORITIES,
  SAMPLE_RUNS,
  STATUS_TEXT,
  STEP_FLOW,
  STEPS,
  type PersonKey,
} from './sample';
import { Shell } from './Shell';

const RUN = SAMPLE_RUNS[0]!;
const PRIORITY_NAME = ['No priority', 'Low', 'Medium', 'High'] as const;
const FEED_TONE = {
  passed: 'ok',
  failed: 'bad',
  running: 'info',
  queued: 'info',
  canceled: 'neutral',
  waiting: 'warn',
} as const;
const DONE = STEP_FLOW.filter((status) => status === 'passed').length;

function Steps() {
  const [open, setOpen] = useState(true);
  return (
    <section className="scr-block" aria-labelledby="run-steps-title">
      <div className="scr-block-head">
        <div className="scr-block-title">
          <IconButton
            icon="chevron-down"
            label="Collapse steps"
            size="sm"
            aria-expanded={open}
            aria-controls="run-steps"
            onClick={() => setOpen(!open)}
          />
          <Text as="h2" weight="strong" id="run-steps-title">
            Steps{' '}
            <Text tone="muted">
              {DONE} of {STEPS.length}
            </Text>
          </Text>
        </div>
        <span className="scr-block-actions">
          <IconButton icon="plus" label="Add step" size="sm" />
          <IconButton icon="dots" label="Step options" size="sm" />
        </span>
      </div>
      <Panel variant="well" aria-label="Steps" id="run-steps" hidden={!open}>
        <List aria-label="Steps of run 1508">
          {STEPS.map((step, index) => {
            const status = STEP_FLOW[index] ?? 'queued';
            const who = PEOPLE[step.who];
            const chips =
              status === 'canceled'
                ? [{ text: 'skipped, dependency failed' }]
                : status === 'queued'
                  ? []
                  : step.chips;
            return (
              <ListItem
                key={step.name}
                href={`#step-${index + 1}`}
                layout="step"
                leading={
                  <Status tone={TONE[status]}>
                    <VisuallyHidden>{STATUS_TEXT[status]}</VisuallyHidden>
                  </Status>
                }
                code={`#${RUN.id}.${index + 1}`}
                title={step.name}
                meta={
                  chips.length > 0 ? (
                    <>
                      {chips.map((chip) => (
                        <Badge key={chip.text} glyph={'glyph' in chip ? chip.glyph : undefined}>
                          {chip.text}
                        </Badge>
                      ))}
                    </>
                  ) : undefined
                }
                trailing={
                  <Avatar name={who.name} initials={who.initials} hue={who.hue} size="sm" />
                }
              />
            );
          })}
        </List>
      </Panel>
    </section>
  );
}

function Activity() {
  const [text, setText] = useState('');
  return (
    <Panel
      headingLevel={2}
      title="Activity"
      actions={
        <>
          <span className="scr-stack-avatars">
            {(['sk', 'iv', 'da'] as const).map((key) => (
              <Avatar
                key={key}
                name={PEOPLE[key].name}
                initials={PEOPLE[key].initials}
                hue={PEOPLE[key].hue}
                size="sm"
              />
            ))}
          </span>
          <Button size="sm">
            <Icon name="bell" />
            Subscribe
          </Button>
        </>
      }
    >
      <div className="scr-stack-3">
        <Timeline aria-label="Run activity">
          {FEED.map((event) => {
            const time = ago(event.minutes);
            if (event.lead === 'person') {
              const who = PEOPLE[event.who as PersonKey];
              return (
                <TimelineItem
                  key={event.text}
                  avatar={
                    <Avatar name={who.name} initials={who.initials} hue={who.hue} size="sm" />
                  }
                  time={time}
                >
                  <Text weight="strong">{event.text}</Text>
                  {event.rest}
                  {event.code ? <Text as="code">{event.code}</Text> : null}
                </TimelineItem>
              );
            }
            if (event.lead === 'retry') {
              return (
                <TimelineItem key={event.text} glyph="rotate-ccw" time={time}>
                  {event.text}
                </TimelineItem>
              );
            }
            return (
              <TimelineItem
                key={event.text}
                glyph={`status-${TONE[event.status]}`}
                tone={FEED_TONE[event.status]}
                time={time}
              >
                <Text weight="strong">{event.text}</Text>
                {event.rest}
              </TimelineItem>
            );
          })}
        </Timeline>
        <Composer
          label="Leave a comment"
          placeholder="Leave a comment"
          value={text}
          onChange={(event) => setText(event.currentTarget.value)}
          start={
            <>
              <IconButton icon="paperclip" label="Attach files" size="sm" />
              <IconButton icon="at-sign" label="Mention someone" size="sm" />
            </>
          }
          end={
            <Button
              type="submit"
              variant="primary"
              size="sm"
              shortcut={['⌘', '⏎']}
              disabled={text.trim() === ''}
            >
              Comment
            </Button>
          }
        />
      </div>
    </Panel>
  );
}

function Properties() {
  const who = PEOPLE[RUN.who];
  return (
    <Panel
      headingLevel={2}
      title="Properties"
      aria-label="Properties"
      actions={
        <>
          <IconButton icon="link" label="Copy link" size="sm" />
          <IconButton icon="copy" label="Copy run ID" size="sm" />
          <IconButton icon="git-branch" label="Copy branch name" size="sm" />
        </>
      }
    >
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
          <Status tone={TONE[RUN.status]}>{STATUS_TEXT[RUN.status]}</Status>
        </Property>
        <Property
          label="Priority"
          menu={
            <>
              {PRIORITY_NAME.map((name) => (
                <MenuItem key={name}>{name}</MenuItem>
              ))}
            </>
          }
        >
          <Priority level={PRIORITIES[RUN.priority]} />
          {PRIORITY_NAME[RUN.priority]}
        </Property>
        <Property
          label="Assignee"
          menu={
            <>
              {(Object.keys(PEOPLE) as PersonKey[]).map((key) => (
                <MenuItem key={key}>{PEOPLE[key].name}</MenuItem>
              ))}
            </>
          }
        >
          <Avatar name={who.name} initials={who.initials} hue={who.hue} size="sm" />
          {who.name}
        </Property>
        <Property label="Branch" menu={<MenuItem>main</MenuItem>}>
          <Icon name="git-branch" />
          {RUN.branch}
        </Property>
        <Property label="Labels">
          {RUN.labels.map((label) => (
            <Tag key={label} hue={LABEL_HUE[label]}>
              {label}
            </Tag>
          ))}
          <IconButton icon="plus" label="Add label" size="sm" />
        </Property>
        <Property label="Trigger">
          <Icon name="zap" />
          Push to {RUN.branch}
        </Property>
        <Property label="Duration">
          <Icon name="clock" />
          {duration(RUN.seconds)}
        </Property>
        <Property label="Coverage">
          <Icon name="gauge" />
          {RUN.coverage === null ? (
            '—'
          ) : (
            <Meter kind="measure" value={RUN.coverage} label="Coverage" showValue />
          )}
        </Property>
      </PropertyList>
    </Panel>
  );
}

function RunChips() {
  const who = PEOPLE[RUN.who];
  return (
    <>
      <Badge tone={FEED_TONE[RUN.status]} glyph={`status-${TONE[RUN.status]}`}>
        {STATUS_TEXT[RUN.status]}
      </Badge>
      <Badge glyph={<Priority level={PRIORITIES[RUN.priority]} />}>
        {PRIORITY_NAME[RUN.priority]}
      </Badge>
      <Badge glyph={<Avatar name={who.name} initials={who.initials} hue={who.hue} size="xs" />}>
        {who.name}
      </Badge>
      <Badge glyph="git-branch">{RUN.branch}</Badge>
    </>
  );
}

/** A run: header actions, the title and status line, a description, a steps list in a framed well, an activity timeline with a comment box, and the properties in a side pane. */
export function RunDetailScreen() {
  const [subscribed, setSubscribed] = useState(false);
  return (
    <Shell
      trail={[
        { label: 'Northwind', href: '#northwind' },
        { label: 'payments-api', href: '#payments-api' },
      ]}
      page={`Run #${RUN.id}`}
      current="Runs"
      actions={
        <>
          <PageActions label="Run actions">
            <Button shortcut={['R']}>
              <Icon name="refresh" />
              Re-run
            </Button>
            <Button>
              <Icon name="close" />
              Cancel
            </Button>
          </PageActions>
          <IconButton
            icon="bell"
            label="Subscribe to this run"
            aria-pressed={subscribed}
            onClick={() => setSubscribed(!subscribed)}
          />
        </>
      }
    >
      <SplitView
        phone="collapse"
        head={<PageHead title={RUN.name} />}
        summary={<RunChips />}
        main={
          <>
            <div className="scr-dov">
              <p className="scr-parent">
                <ProgressRing label="Runs passed" value={3} max={5} />
                <Text>Part of</Text>
                <a className="scr-link" href="#ring">
                  Release 4.2 smoke ring
                </a>
                <Text tone="muted">3 of 5 runs passed</Text>
              </p>
              <div className="scr-stack-2">
                <Text as="p">
                  Full purchase path on <Text as="code">main</Text> after the cart service split:
                  add to cart, apply a coupon, pay with a stored card, receive the receipt. Fails
                  fast on the first payment error and attaches a trace.
                </Text>
                <Text as="p">
                  Triggered by the merge of #3187. Watch the contract step; it failed twice on the
                  same fixture last night.
                </Text>
              </div>
            </div>
            <Steps />
            <Activity />
          </>
        }
        side={<Properties />}
        sideLabel="Properties"
      />
    </Shell>
  );
}
