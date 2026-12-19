import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Button } from '../Button';
import { EmptyState } from '../EmptyState';
import { Icon } from '../Icon';
import { List, ListItem } from '../List';
import { Text } from '../Text';
import { ListDetail } from './ListDetail';

const RUNS = [
  {
    title: 'Partial refund on checkout orders',
    summary: 'Needs a decision on the shipping fee.',
    meta: '40 min',
  },
  { title: 'Dependency sweep', summary: '4 pull requests opened.', meta: '1 h' },
  { title: 'Search index rebuild', summary: 'Finished in 24 minutes.', meta: 'Thu' },
  { title: 'Nightly backup check', summary: 'Every snapshot restored.', meta: 'Wed' },
];

const runs = (label: string, current?: number) => (
  <List aria-label={label}>
    {RUNS.map((run, index) => (
      <ListItem
        key={run.title}
        href={`#run-${index}`}
        current={index === current ? 'page' : undefined}
        {...run}
      />
    ))}
  </List>
);

const back = (
  <Button variant="quiet" size="sm">
    <Icon name="chevron-left" />
    Back
  </Button>
);
const head = <Text weight="head">Partial refund on checkout orders</Text>;
const foot = <Button size="sm">Mark as handled</Button>;
const placeholder = (
  <EmptyState
    glyph="inbox"
    title="No run chosen"
    text="Choose a run from the list to read it here."
  />
);
const emptyPlaceholder = (
  <EmptyState glyph="inbox" title="No runs yet" text="Runs appear here when a pipeline starts." />
);

const paragraphs = (count: number) => (
  <div className="specimen-split-text">
    {Array.from({ length: count }, (_, index) => (
      <Text as="p" key={index}>
        The refund path was rebuilt after the cart service split. It adds the shipping fee back,
        returns gift cards as store credit, and keeps one receipt per order. Step {index + 1} of the
        plan checks that the totals still add up.
      </Text>
    ))}
  </div>
);

const framed: Meta<typeof ListDetail>['decorators'] = [
  (Story) => (
    <div className="specimen-split">
      <Story />
    </div>
  ),
];

const meta = {
  title: 'Base Components/Navigation/ListDetail',
  component: ListDetail,
  args: {
    list: runs('Runs', 0),
    head,
    back,
    foot,
    placeholder,
    children: paragraphs(12),
    open: true,
    listLabel: 'Runs',
    detailLabel: 'Run',
  },
  argTypes: {
    list: { control: false },
    head: { control: false },
    back: { control: false },
    foot: { control: false },
    placeholder: { control: false },
    children: { control: false },
    open: { control: 'boolean' },
    empty: { control: 'boolean' },
    listWidth: { control: 'number' },
    listLabel: { control: 'text' },
    detailLabel: { control: 'text' },
  },
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ListDetail>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An item is open: the list column, and beside it the detail with a head, a long body that scrolls on its own, and a foot pinned under it. Below 900px wide only the detail shows, with a back control in the head. */
export const Default: Story = { decorators: framed };

/** Nothing is chosen: the detail shows the placeholder in place of the head, body and foot. Below 900px wide the list shows alone. */
export const NothingChosen: Story = { args: { open: false }, decorators: framed };

/** There is nothing to list, such as an empty inbox: no list column, and the placeholder takes the whole width at every width. */
export const Empty: Story = {
  args: { empty: true, open: false, list: undefined, placeholder: emptyPlaceholder },
  decorators: framed,
};

/** An item is open on a narrow screen: one column, the detail with the back control. Use a phone-width viewport to see it, since the layout follows the window. */
export const NarrowOpen: Story = { decorators: framed };

/** An item open with a foot, one open with no foot, nothing chosen, and an empty list. Below 900px wide each is one column. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-splits">
      <div className="specimen-split">
        <ListDetail
          list={runs('Runs, with a foot', 0)}
          head={head}
          back={back}
          foot={foot}
          placeholder={placeholder}
          open
          listLabel="Runs, with a foot"
          detailLabel="Run, with a foot"
        >
          {paragraphs(12)}
        </ListDetail>
      </div>
      <div className="specimen-split">
        <ListDetail
          list={runs('Runs, no foot', 1)}
          head={head}
          back={back}
          placeholder={placeholder}
          open
          listLabel="Runs, no foot"
          detailLabel="Run, no foot"
        >
          {paragraphs(2)}
        </ListDetail>
      </div>
      <div className="specimen-split">
        <ListDetail
          list={runs('Runs, none chosen')}
          placeholder={placeholder}
          listLabel="Runs, none chosen"
          detailLabel="Run, none chosen"
        />
      </div>
      <div className="specimen-split">
        <ListDetail empty placeholder={emptyPlaceholder} detailLabel="Runs, empty" />
      </div>
    </div>
  ),
  parameters: { controls: { disable: true } },
};
