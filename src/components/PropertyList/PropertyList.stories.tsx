import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Icon } from '../Icon';
import { MenuItem } from '../Menu';
import { Status } from '../Status';
import { Property, PropertyList } from './PropertyList';

const meta = {
  title: 'Base Components/Data Display/PropertyList',
  component: PropertyList,
  args: { 'aria-label': 'Properties' },
  argTypes: {
    'aria-label': { control: 'text', description: 'Accessible name of the list.' },
    children: { control: false, description: 'The Property rows.' },
  },
} satisfies Meta<typeof PropertyList>;

export default meta;
type Story = StoryObj<typeof meta>;

const status = (
  <>
    <MenuItem>Queued</MenuItem>
    <MenuItem>Running</MenuItem>
    <MenuItem>Passed</MenuItem>
  </>
);

/** A 248px list in a 280px details sidebar. Its labels are wide, 84px, for Published by. In holds a link, underlined at rest in the accent. Published by is one line, and the address takes at most two, breaking inside its path. The whole text of a cut value is its title. */
const sidebar = (
  <div className="specimen-props-sidebar">
    <PropertyList aria-label="Details" labels="wide">
      <Property label="Kind">Report</Property>
      <Property label="Size">2.4 MB</Property>
      <Property label="Visibility">Organisation</Property>
      <Property label="Published by" lines={1}>
        Dev Arora (GitHub Actions)
      </Property>
      <Property label="Updated">2 hours ago</Property>
      <Property label="In">
        <a href="#site">site</a>
      </Property>
      <Property label="Address" lines={2}>
        checkout-web/research/conversion-dashboard-2026-q4
      </Property>
    </PropertyList>
  </div>
);

/** Play with the list via controls. */
export const Default: Story = {
  render: (args) => (
    <div className="specimen-props">
      <PropertyList {...args}>
        <Property label="Status" menu={status}>
          <Icon name="status-run" />
          Running
        </Property>
        <Property label="Branch">
          <Icon name="git-branch" />
          main
        </Property>
      </PropertyList>
    </div>
  ),
};

/** Four values that open a menu, at rest, hover, pressed and focus, then plain values. The caret shows on hover, focus and while the menu is open. */
export const AllVariants: Story = {
  render: () => (
    <>
      <div className="specimen-props">
        <PropertyList aria-label="Run properties">
          <Property label="Status" menu={status}>
            <Icon name="status-run" />
            Running
          </Property>
          <Property
            label="Priority"
            menu={
              <>
                <MenuItem>Low</MenuItem>
                <MenuItem>High</MenuItem>
              </>
            }
            triggerProps={{ 'data-state': 'hover' }}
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
            triggerProps={{ 'data-state': 'pressed' }}
          >
            <Icon name="user" />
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
            triggerProps={{ 'data-state': 'focus' }}
          >
            <Icon name="git-branch" />
            main
          </Property>
          <Property label="Trigger">
            <Icon name="zap" />
            Push to main
          </Property>
          <Property label="Result">
            <Status tone="ok">Passed</Status>
          </Property>
        </PropertyList>
      </div>
      {sidebar}
    </>
  ),
  parameters: {
    controls: { disable: true },
    pseudo: {
      hover: '[data-state="hover"]',
      active: '[data-state="pressed"]',
      focusVisible: '[data-state="focus"]',
    },
  },
};

/** The list in a 280px details sidebar. */
export const InASidebar: Story = {
  name: 'In a 280px sidebar',
  render: () => sidebar,
  parameters: { controls: { disable: true } },
};
