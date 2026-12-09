import { Button } from '../../components/Button';
import { Composer } from '../../components/Composer';
import { List, ListItem } from '../../components/List';
import { PageHead } from '../../components/PageHead';
import { Panel } from '../../components/Panel';
import { Select } from '../../components/Select';
import { Status, type StatusTone } from '../../components/Status';
import { Text } from '../../components/Text';
import { VisuallyHidden } from '../../components/VisuallyHidden';
import { Screen } from './Shell';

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

function Items({ items, tone, label }: { items: Item[]; tone: StatusTone; label: string }) {
  return (
    <List aria-label={label}>
      {items.map((item) => (
        <ListItem
          key={item.title}
          href="#result"
          leading={
            <Status tone={tone}>
              <VisuallyHidden>{label}</VisuallyHidden>
            </Status>
          }
          title={item.title}
          summary={item.summary}
          meta={item.time}
        />
      ))}
    </List>
  );
}

/** The home page: ask for something, then see what is waiting and what came back. */
export function AskHome() {
  return (
    <Screen width="narrow">
      <PageHead title="Hi Priya, what should we work on?" />
      <Composer
        label="Ask or describe a change"
        placeholder="Ask your workspace, or describe a change…"
        hint
        start={
          <Select aria-label="Repository" defaultValue="harbor-shop">
            <option value="harbor-shop">example-org/harbor-shop</option>
            <option value="ferry-tickets">example-org/ferry-tickets</option>
            <option value="docs-site">example-org/docs-site</option>
          </Select>
        }
        end={
          <Button type="submit" variant="primary">
            Start
          </Button>
        }
      />
      <Panel title="Needs you" headingLevel={2}>
        <Items items={NEEDS_YOU} tone="warn" label="Needs you" />
      </Panel>
      <Panel title="Came back" headingLevel={2}>
        <Items items={CAME_BACK} tone="ok" label="Done" />
      </Panel>
      <Text as="p" tone="muted" size="small">
        <Status tone="run">
          <VisuallyHidden>Running</VisuallyHidden>
        </Status>{' '}
        Working on 2 · Proof for pull request #491 · Why is the product feed slow on Mondays?
      </Text>
    </Screen>
  );
}
