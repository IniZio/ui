import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { PageHead } from './PageHead';

const meta = {
  title: 'Base Components/Navigation/PageHead',
  component: PageHead,
  parameters: { layout: 'padded' },
  args: { title: 'Runs', subtitle: '24 runs in the last 7 days' },
  argTypes: {
    title: { control: 'text', description: 'The page title.' },
    subtitle: { control: 'text', description: 'Muted line beside the title.' },
    actions: { control: false },
  },
} satisfies Meta<typeof PageHead>;

export default meta;
type Story = StoryObj<typeof meta>;

const actions = (
  <>
    <Button variant="quiet">
      <Icon name="export" />
      Export
    </Button>
    <Button>
      <Icon name="funnel" />
      Filter
    </Button>
    <Button disabled>
      <Icon name="pause" />
      Pause
    </Button>
    <Button variant="danger">
      <Icon name="stop" />
      Cancel all
    </Button>
    <Button variant="primary">
      <Icon name="play" />
      New run
    </Button>
  </>
);

/** Play with every prop via controls. */
export const Default: Story = { args: { actions } };

/** Title with subtitle and actions, title with subtitle, and title alone. The title takes focus from code. No interactive states. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-stack">
      <PageHead {...args} actions={actions} />
      <PageHead {...args} title="Releases" />
      <PageHead {...args} title="Settings" subtitle={undefined} />
    </div>
  ),
  parameters: { controls: { disable: true } },
};
