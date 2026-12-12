import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Avatar } from '../Avatar/Avatar';
import { Button } from '../Button/Button';
import {
  Menu,
  MenuCheckboxItem,
  MenuGroup,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSubmenu,
} from './Menu';

const items = (
  <>
    <MenuItem icon="play" shortcut={['R']}>
      Rerun
    </MenuItem>
    <MenuItem icon="pause">Pause</MenuItem>
    <MenuItem icon="upload" shortcut={['E']}>
      Export logs
    </MenuItem>
    <MenuSeparator />
    <MenuSubmenu label="Assign to" icon="user">
      <MenuRadioGroup defaultValue="sam">
        <MenuRadioItem value="sam" icon={<Avatar name="Sam Kade" size="xs" />}>
          Sam Kade
        </MenuRadioItem>
        <MenuRadioItem value="ines" icon={<Avatar name="Ines Varga" size="xs" hue="red" />}>
          Ines Varga
        </MenuRadioItem>
        <MenuRadioItem value="dov" icon={<Avatar name="Dov Almeida" size="xs" hue="green" />}>
          Dov Almeida
        </MenuRadioItem>
      </MenuRadioGroup>
    </MenuSubmenu>
    <MenuItem icon="clock" value="10 min">
      Timeout
    </MenuItem>
    <MenuCheckboxItem defaultChecked>Show passed</MenuCheckboxItem>
    <MenuCheckboxItem>Show empty groups</MenuCheckboxItem>
    <MenuRadioGroup label="Sort by" defaultValue="updated">
      <MenuRadioItem value="updated" description="Most recent first">
        Updated
      </MenuRadioItem>
      <MenuRadioItem value="priority" description="Urgent first">
        Priority
      </MenuRadioItem>
    </MenuRadioGroup>
    <MenuSeparator />
    <MenuGroup label="Move to">
      <MenuItem icon="box">Archive</MenuItem>
      <MenuItem icon="upload" disabled>
        Publish
      </MenuItem>
    </MenuGroup>
    <MenuSeparator />
    <MenuItem tone="danger">Delete run</MenuItem>
  </>
);

const meta = {
  title: 'Base Components/Overlays/Menu',
  component: Menu,
  args: {
    trigger: <Button>Run actions</Button>,
    children: items,
  },
  argTypes: {
    trigger: { control: false },
    children: { control: false },
    open: { control: 'boolean' },
    defaultOpen: { control: false },
    onOpenChange: { control: false },
  },
  parameters: { docs: { story: { inline: false, iframeHeight: 360 } } },
} satisfies Meta<typeof Menu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with the props via controls. */
export const Default: Story = {};

/** The trigger with the menu closed, as a page shows it. The gates open it from the trigger. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-overlay">
      <Menu {...args} />
    </div>
  ),
  parameters: { controls: { disable: true } },
};
