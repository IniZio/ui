import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Checkbox } from '../Checkbox';
import { Input } from '../Input';
import { Textarea } from '../Textarea';
import { Field } from './Field';

const meta = {
  title: 'Base Components/Forms/Field',
  component: Field,
  args: {
    label: 'Timeout',
    help: 'Minutes before the run is cancelled.',
    error: undefined,
    disabled: false,
    children: <Input defaultValue="30" />,
  },
  argTypes: {
    label: { description: 'Text of the label.' },
    help: { description: 'Muted hint under the control.' },
    error: { description: 'Error message. Marks the control invalid.' },
    disabled: { control: 'boolean', description: 'Disables the control and dims the label.' },
    children: { control: false, description: 'The one control to label.' },
    group: { control: false, description: 'Labels several controls as a fieldset.' },
  },
} satisfies Meta<typeof Field>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** A form of five fields: rest, with help, invalid with an error, disabled, and a group of checkboxes under one legend. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-form">
      <Field label="Name">
        <Input defaultValue="Fix flaky login test" />
      </Field>
      <Field label="Notes" help="Shown in the run summary.">
        <Textarea rows={3} placeholder="Why this run?" />
      </Field>
      <Field label="Timeout" error="Enter a number of minutes.">
        <Input defaultValue="abc" />
      </Field>
      <Field label="Runner" disabled>
        <Input defaultValue="linux-x64" />
      </Field>
      <Field group label="Notify when" help="Sent to the address on your account.">
        <Checkbox defaultChecked>A run fails</Checkbox>
        <Checkbox defaultChecked>A run needs review</Checkbox>
        <Checkbox>Someone mentions me</Checkbox>
      </Field>
    </div>
  ),
  parameters: { controls: { disable: true } },
};
