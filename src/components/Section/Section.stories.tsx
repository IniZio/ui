import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Button } from '../Button';
import { Input } from '../Input';
import { SettingRow } from '../SettingRow';
import { Switch } from '../Switch';
import { Section } from './Section';

const meta = {
  title: 'Base Components/Data Display/Section',
  component: Section,
  args: {
    title: 'Workspace',
    level: 3,
    tone: 'default',
    children: (
      <SettingRow
        label="Name"
        description="Shown in the sidebar and in emails."
        controlSize="field"
      >
        <Input defaultValue="Northwind" />
      </SettingRow>
    ),
  },
  argTypes: {
    title: { control: 'text' },
    description: { control: 'text' },
    actions: { control: false },
    level: { control: 'inline-radio', options: [2, 3, 4] },
    tone: { control: 'inline-radio', options: ['default', 'danger'] },
    children: { control: false },
  },
} satisfies Meta<typeof Section>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {
  decorators: [
    (Story) => (
      <div className="specimen-section">
        <Story />
      </div>
    ),
  ],
};

/** A section with a title, one with a description and an action, and a danger section. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-section">
      <Section title="Workspace">
        <SettingRow
          label="Name"
          description="Shown in the sidebar and in emails."
          controlSize="field"
        >
          <Input defaultValue="Northwind" />
        </SettingRow>
        <SettingRow label="Weekly summary" description="Pass rate and slowest tests, every Monday.">
          <Switch defaultChecked />
        </SettingRow>
      </Section>
      <Section
        title="Notifications"
        description="Choose what reaches your inbox."
        actions={<Button size="sm">Mute all</Button>}
      >
        <SettingRow label="Failed runs" description="One email per failed run.">
          <Switch defaultChecked />
        </SettingRow>
      </Section>
      <Section title="Danger zone" tone="danger">
        <SettingRow
          label="Delete workspace"
          description="Removes 36 runs, their artifacts and all members."
        >
          <Button variant="danger">Delete workspace…</Button>
        </SettingRow>
      </Section>
    </div>
  ),
  parameters: { controls: { disable: true } },
};
