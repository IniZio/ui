import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import '../../storybook/specimen.css';
import { Breadcrumb } from '../Breadcrumb';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { IconButton } from '../IconButton';
import { List, ListItem } from '../List';
import { TopBar } from '../TopBar';
import { SelectionBar } from './SelectionBar';

const actions = (
  <>
    <Button variant="quiet" size="sm" collapse>
      <Icon name="link" />
      Copy links
    </Button>
    <Button variant="quiet" size="sm" collapse>
      <Icon name="download" />
      Download
    </Button>
    <Button variant="danger" size="sm" collapse>
      <Icon name="trash" />
      Move to Trash
    </Button>
  </>
);

const barActions = (
  <>
    <Button variant="quiet" size="sm" collapse>
      <Icon name="link" />
      Share
    </Button>
    <Button variant="quiet" size="sm" collapse>
      <Icon name="download" />
      Export
    </Button>
    <Button variant="danger" size="sm" collapse>
      <Icon name="trash" />
      Delete
    </Button>
  </>
);

const files = ['Launch plan', 'Roadmap', 'Pricing', 'Interviews', 'Brand notes', 'Budget'];

const meta = {
  title: 'Base Components/Data Display/SelectionBar',
  component: SelectionBar,
  args: { count: 3, onClear: () => {}, children: actions },
  argTypes: {
    count: { control: 'number' },
    label: { control: 'text' },
    countLabel: { control: 'text' },
    clearLabel: { control: 'text' },
    variant: { control: 'inline-radio', options: ['row', 'bar'] },
    start: { control: false },
    onClear: { control: false },
    children: { control: false },
  },
} satisfies Meta<typeof SelectionBar>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {
  decorators: [
    (Story) => (
      <div className="specimen-stack specimen-stack-fluid">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: 'padded' },
};

/** The row form as it takes a filter row's place: clear, the count, then quiet actions with the danger action last. Below 640px wide each action keeps its glyph alone. Then the bar form, which takes the page header's place and keeps its sidebar toggle in the start slot. It has no states of its own. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-stack specimen-stack-fluid">
      <SelectionBar count={3} onClear={() => {}}>
        {actions}
      </SelectionBar>
      <SelectionBar
        variant="bar"
        label="Header selection"
        clearLabel="Clear all"
        count={3}
        onClear={() => {}}
        start={<IconButton label="Toggle sidebar" icon="panel-left" />}
      >
        {barActions}
      </SelectionBar>
    </div>
  ),
  parameters: { controls: { disable: true }, layout: 'padded' },
};

function InHeaderPlace() {
  const [selected, setSelected] = useState(false);
  return (
    <div className="specimen-stack specimen-stack-fluid">
      <div>
        <Button onClick={() => setSelected((on) => !on)}>
          {selected ? 'Show the page header' : 'Select 3 rows'}
        </Button>
      </div>
      <div>
        {selected ? (
          <SelectionBar
            variant="bar"
            count={3}
            onClear={() => setSelected(false)}
            start={<IconButton label="Toggle sidebar" icon="panel-left" />}
          >
            {actions}
          </SelectionBar>
        ) : (
          <TopBar
            variant="pane"
            edge="always"
            start={
              <>
                <IconButton label="Toggle sidebar" icon="panel-left" />
                <Breadcrumb items={[{ label: 'Artifacts', href: '#' }]} current="Planning" />
              </>
            }
          />
        )}
        <List>
          {files.map((name, at) => (
            <ListItem
              key={name}
              title={name}
              aria-selected={selected && at < 3 ? true : undefined}
            />
          ))}
        </List>
      </div>
    </div>
  );
}

/** The bar in the page header's place. The button swaps the pane TopBar for the bar over the same list: the rows stay where they are, the sidebar toggle stays under the pointer and the hairline stays where it was. The row form would push every row down by its own height. */
export const InTheHeadersPlace: Story = {
  name: "In the header's place",
  render: () => <InHeaderPlace />,
  parameters: { controls: { disable: true }, layout: 'padded' },
};
