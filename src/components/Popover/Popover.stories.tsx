import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Button } from '../Button/Button';
import { Checkbox } from '../Checkbox';
import { Switch } from '../Switch';
import { Popover, PopoverSection } from './Popover';

const meta = {
  title: 'Base Components/Overlays/Popover',
  component: Popover,
  args: {
    trigger: <Button>Display</Button>,
    title: 'Display',
    align: 'start',
    children: (
      <PopoverSection>
        <Switch defaultChecked>Show passed runs</Switch>
      </PopoverSection>
    ),
  },
  argTypes: {
    trigger: { control: false },
    children: { control: false },
    footer: { control: false },
    title: { control: 'text' },
    label: { control: false },
    align: { control: 'inline-radio', options: ['start', 'center', 'end'] },
    open: { control: 'boolean' },
    defaultOpen: { control: false },
    onOpenChange: { control: false },
  },
  parameters: { docs: { story: { inline: false, iframeHeight: 360 } } },
} satisfies Meta<typeof Popover>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with the props via controls. */
export const Default: Story = {};

/** The trigger with the panel closed, as a page shows it. The gates open it from the trigger. The panel has a title, two sections split by a hairline and an action row. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-overlay">
      <Popover
        trigger={<Button>Display</Button>}
        title="Display"
        footer={
          <>
            <Button variant="quiet">Reset to default</Button>
            <Button>Done</Button>
          </>
        }
      >
        <PopoverSection>
          <Switch defaultChecked>Show passed runs</Switch>
          <Switch>Show empty groups</Switch>
        </PopoverSection>
        <PopoverSection>
          <Checkbox defaultChecked>Show ids</Checkbox>
          <Checkbox>Show branches</Checkbox>
        </PopoverSection>
      </Popover>
    </div>
  ),
  parameters: { controls: { disable: true } },
};
