import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Button } from '../Button';
import { Icon } from '../Icon';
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

const meta = {
  title: 'Base Components/Data Display/SelectionBar',
  component: SelectionBar,
  args: { count: 3, onClear: () => {}, children: actions },
  argTypes: {
    count: { control: 'number' },
    label: { control: 'text' },
    countLabel: { control: 'text' },
    clearLabel: { control: 'text' },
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

/** The bar as it takes a filter row's place: clear, the count, then quiet actions with the danger action last. Below 640px wide each action keeps its glyph alone. It has no states of its own. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-stack specimen-stack-fluid">
      <SelectionBar count={3} onClear={() => {}}>
        {actions}
      </SelectionBar>
    </div>
  ),
  parameters: { controls: { disable: true }, layout: 'padded' },
};
