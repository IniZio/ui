import { useState, type ComponentProps, type ReactNode } from 'react';
import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { Composer } from '../../components/Composer';
import { Icon } from '../../components/Icon';
import { IconButton } from '../../components/IconButton';
import { List, ListItem } from '../../components/List';
import { Menu, MenuRadioGroup, MenuRadioItem } from '../../components/Menu';
import { PageHead } from '../../components/PageHead';
import { Popover, PopoverSection } from '../../components/Popover';
import { Select } from '../../components/Select';
import { Status } from '../../components/Status';
import { Switch } from '../../components/Switch';
import { Tabs, TabsList, TabsTab } from '../../components/Tabs';
import { Text } from '../../components/Text';
import { ToggleChip, ToggleChips } from '../../components/ToggleChips';
import { VisuallyHidden } from '../../components/VisuallyHidden';
import { TONE } from './Runs';
import { ago, INBOX, PEOPLE, STATUS_TEXT, type InboxItem, type InboxKind } from './sample';
import { Shell } from './Shell';

type Tab = 'all' | 'needs' | 'mentions' | 'failures';

type AvatarBadge = NonNullable<ComponentProps<typeof Avatar>['badge']>;

const WHY: Record<InboxKind, AvatarBadge> = {
  mention: { glyph: 'at-sign', label: 'mentioned you' },
  fail: { glyph: 'close', label: 'failed', tone: 'bad' },
  review: { glyph: 'eye', label: 'asks for a review' },
  ask: { glyph: 'circle-help', label: 'asks a question' },
  comment: { glyph: 'message-square', label: 'commented' },
  done: { glyph: 'tick', label: 'finished' },
};

const needs = (item: InboxItem) =>
  item.kind === 'mention' || item.kind === 'ask' || item.kind === 'review';
const inTab = (item: InboxItem, tab: Tab) =>
  tab === 'all' ||
  (tab === 'needs' && needs(item)) ||
  (tab === 'mentions' && item.kind === 'mention') ||
  (tab === 'failures' && item.kind === 'fail');

const PROJECTS = ['payments-api', 'web-checkout', 'ledger-service'];
const MODES = ['Auto', 'Quick', 'Thorough'] as const;
const MODE_NOTES = {
  Auto: 'Picks the depth per task',
  Quick: 'Answers in seconds',
  Thorough: 'Runs tests before answering',
} satisfies Record<(typeof MODES)[number], string>;

function Picker({
  label,
  options,
  value,
  onChange,
  start,
  notes,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  start?: ReactNode;
  notes?: Readonly<Partial<Record<string, string>>>;
}) {
  return (
    <Menu
      trigger={
        <Button variant="quiet" size="sm" aria-label={`${label}: ${value}`}>
          {start}
          {value}
          <Icon name="chevron-down" />
        </Button>
      }
    >
      <MenuRadioGroup label={label} value={value} onValueChange={onChange}>
        {options.map((option) => (
          <MenuRadioItem key={option} value={option} description={notes?.[option]}>
            {option}
          </MenuRadioItem>
        ))}
      </MenuRadioGroup>
    </Menu>
  );
}

export type InboxScreenProps = {
  /** Opens the Display popover on load. */
  overlay?: 'display';
};

/** The Inbox: a greeting, a prompt box with project and mode pickers, tabs with counts, filter and display controls, and rows of what came in. */
export function InboxScreen({ overlay }: InboxScreenProps) {
  const [tab, setTab] = useState<Tab>('all');
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  const [read, setRead] = useState<ReadonlySet<string>>(new Set());
  const [showRead, setShowRead] = useState(true);
  const [order, setOrder] = useState<'new' | 'old'>('new');
  const [project, setProject] = useState(PROJECTS[0] ?? '');
  const [mode, setMode] = useState<string>(MODES[0]);
  const [prompt, setPrompt] = useState('');

  const items = INBOX.filter((item) => !gone.has(item.title));
  const isUnread = (item: InboxItem) => item.unread && !read.has(item.title);
  const count = (t: Tab) => items.filter((item) => inTab(item, t)).length;
  const shown = items
    .filter((item) => inTab(item, tab) && (showRead || isUnread(item)))
    .sort((a, b) => (order === 'new' ? a.minutes - b.minutes : b.minutes - a.minutes));
  const unread = items.filter(isUnread).length;

  const drop = (item: InboxItem) => setGone((now) => new Set(now).add(item.title));

  return (
    <Shell
      current="Inbox"
      trail={[{ label: 'Northwind', href: '#northwind' }]}
      page="Inbox"
      actions={
        <Button
          shortcut={['⇧', '⌘', 'R']}
          disabled={unread === 0}
          onClick={() => setRead(new Set(items.map((item) => item.title)))}
        >
          <Icon name="tick" />
          Mark all read
        </Button>
      }
    >
      <div className="scr-inbox">
        <div className="scr-ask">
          <PageHead title="Good afternoon, Sam" />
          <Composer
            label="Ask for a review, a fix or a run"
            placeholder="Ask for a review, a fix or a run"
            hint
            value={prompt}
            onChange={(event) => setPrompt(event.currentTarget.value)}
            start={
              <>
                <IconButton icon="paperclip" label="Attach files" size="sm" />
                <Picker
                  label="Project"
                  options={PROJECTS}
                  value={project}
                  onChange={setProject}
                  start={<Icon name="folder" />}
                />
                <Picker
                  label="Mode"
                  options={MODES}
                  notes={MODE_NOTES}
                  value={mode}
                  onChange={setMode}
                />
              </>
            }
            end={
              <Button
                type="submit"
                variant="primary"
                size="sm"
                aria-label="Send"
                disabled={prompt.trim() === ''}
              >
                <Icon name="arrow-up" />
              </Button>
            }
          />
        </div>
        <div className="scr-ibar">
          <div className="scr-scroll-x">
            <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)} variant="segmented">
              <TabsList label="Inbox views">
                <TabsTab value="all" count={count('all')}>
                  All
                </TabsTab>
                <TabsTab value="needs" count={count('needs')}>
                  Needs you
                </TabsTab>
                <TabsTab value="mentions" count={count('mentions')}>
                  Mentions
                </TabsTab>
                <TabsTab value="failures" count={count('failures')}>
                  Failures
                </TabsTab>
              </TabsList>
            </Tabs>
          </div>
          <span className="scr-ibar-end">
            <Button size="sm" shortcut={['F']} collapse>
              <Icon name="list-filter" />
              Filter
            </Button>
            <Popover
              defaultOpen={overlay === 'display'}
              align="end"
              label="Inbox display options"
              trigger={
                <Button size="sm" shortcut={['V']} collapse>
                  <Icon name="sliders" />
                  Display
                </Button>
              }
              footer={
                <Button
                  variant="quiet"
                  size="sm"
                  onClick={() => {
                    setOrder('new');
                    setShowRead(true);
                  }}
                >
                  Reset to default
                </Button>
              }
            >
              <PopoverSection>
                <div className="scr-between">
                  <Text>Ordering</Text>
                  <Select
                    aria-label="Ordering"
                    value={order}
                    onChange={(event) => setOrder(event.currentTarget.value as 'new' | 'old')}
                  >
                    <option value="new">Newest first</option>
                    <option value="old">Oldest first</option>
                  </Select>
                </div>
              </PopoverSection>
              <PopoverSection>
                <Switch
                  track="end"
                  checked={showRead}
                  onChange={(event) => setShowRead(event.currentTarget.checked)}
                >
                  Show read items
                </Switch>
              </PopoverSection>
              <PopoverSection>
                <Text tone="muted" size="small">
                  Display properties
                </Text>
                <ToggleChips aria-label="Display properties">
                  {['Reason', 'Status', 'Age'].map((name) => (
                    <ToggleChip key={name} defaultPressed>
                      {name}
                    </ToggleChip>
                  ))}
                </ToggleChips>
              </PopoverSection>
            </Popover>
          </span>
        </div>
        {shown.length === 0 ? (
          <Text as="p" tone="muted" className="scr-empty">
            Nothing here. You are caught up.
          </Text>
        ) : (
          <List aria-label="Notifications">
            {shown.map((item) => {
              const who = PEOPLE[item.who];
              return (
                <ListItem
                  key={item.title}
                  href="#result"
                  layout="inbox"
                  unread={isUnread(item)}
                  leading={
                    <Avatar
                      name={who.name}
                      initials={who.initials}
                      hue={who.hue}
                      size="md"
                      badge={WHY[item.kind]}
                    />
                  }
                  title={item.title}
                  summary={item.reason}
                  status={
                    <Status tone={TONE[item.status]}>
                      <VisuallyHidden>{STATUS_TEXT[item.status]}</VisuallyHidden>
                    </Status>
                  }
                  meta={ago(item.minutes)}
                  actions={
                    <>
                      <IconButton
                        icon="archive"
                        label={`Archive: ${item.title}`}
                        size="sm"
                        onClick={() => drop(item)}
                      />
                      <IconButton
                        icon="clock"
                        label={`Snooze: ${item.title}`}
                        size="sm"
                        onClick={() => drop(item)}
                      />
                    </>
                  }
                />
              );
            })}
          </List>
        )}
      </div>
    </Shell>
  );
}
