import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Button } from '../Button';
import { Input } from '../Input';
import { Select } from '../Select';
import { Switch } from '../Switch';
import { SettingRow } from './SettingRow';

const meta = {
  title: 'Base Components/Forms/SettingRow',
  component: SettingRow,
  args: {
    label: 'Name',
    description: 'Shown in the sidebar and in emails.',
    layout: 'auto',
    controlSize: 'field',
    children: <Input defaultValue="Northwind" />,
  },
  argTypes: {
    label: { control: 'text' },
    description: { control: 'text' },
    error: { control: 'text' },
    disabled: { control: 'boolean' },
    layout: { control: 'inline-radio', options: ['auto', 'inline', 'stacked'] },
    controlSize: { control: 'inline-radio', options: ['auto', 'field'] },
    group: { control: false },
    children: { control: false },
  },
} satisfies Meta<typeof SettingRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {
  decorators: [
    (Story) => (
      <div className="specimen-rows">
        <Story />
      </div>
    ),
  ],
};

/** A text field, one with an error, a select, a switch, a group of buttons and a disabled switch, then the stacked form: by prop, and by the row's own width. */
export const AllVariants: Story = {
  render: () => (
    <>
      <div className="specimen-rows">
        <SettingRow
          label="Name"
          description="Shown in the sidebar and in emails."
          layout="inline"
          controlSize="field"
        >
          <Input defaultValue="Northwind" />
        </SettingRow>
        <SettingRow
          label="URL"
          description="Lowercase letters, numbers and dashes."
          error="No underscores allowed."
          layout="inline"
          controlSize="field"
        >
          <Input defaultValue="northwind_labs" invalid />
        </SettingRow>
        <SettingRow
          label="Region"
          description="Runs and artifacts stay in this region."
          layout="inline"
          controlSize="field"
        >
          <Select defaultValue="eu">
            <option value="eu">Frankfurt, eu-central-1</option>
            <option value="us">Virginia, us-east-1</option>
          </Select>
        </SettingRow>
        <SettingRow
          label="Weekly summary"
          description="Pass rate and slowest tests, every Monday."
          layout="inline"
        >
          <Switch defaultChecked />
        </SettingRow>
        <SettingRow
          label="Theme"
          description="Follows your system unless you pick one."
          layout="inline"
          group
        >
          <Button>Light</Button>
          <Button>Dark</Button>
        </SettingRow>
        <SettingRow
          label="Single sign-on"
          description="Available on the Business plan."
          layout="inline"
          disabled
        >
          <Switch />
        </SettingRow>
        <SettingRow
          label="Description"
          description="Optional. Markdown is fine."
          layout="stacked"
          controlSize="field"
        >
          <Input defaultValue="Test runs and reviews." />
        </SettingRow>
      </div>
      <div className="specimen-row-narrow">
        <SettingRow label="Name" description="Stacks below 448px." controlSize="field">
          <Input defaultValue="Northwind" />
        </SettingRow>
        <SettingRow label="Weekly summary" description="Keeps its switch inline.">
          <Switch />
        </SettingRow>
      </div>
    </>
  ),
  parameters: { controls: { disable: true } },
};
