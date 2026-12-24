import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Checkbox } from './Checkbox';

const ROWS = [
  { label: 'unchecked', checked: false, indeterminate: false, invalid: false },
  { label: 'checked', checked: true, indeterminate: false, invalid: false },
  { label: 'indeterminate', checked: false, indeterminate: true, invalid: false },
  { label: 'invalid', checked: false, indeterminate: false, invalid: true },
  { label: 'description', checked: false, indeterminate: false, invalid: false, note: true },
] as const;
const STATES = ['rest', 'hover', 'pressed', 'focus', 'disabled'] as const;

const meta = {
  title: 'Base Components/Forms/Checkbox',
  component: Checkbox,
  args: {
    children: 'Only mine',
    defaultChecked: false,
    indeterminate: false,
    invalid: false,
    disabled: false,
  },
  argTypes: {
    children: { description: 'Label text.' },
    defaultChecked: {
      control: 'boolean',
      description: 'Whether the box starts checked, when React does not hold the state.',
    },
    indeterminate: { control: 'boolean' },
    invalid: { control: 'boolean' },
    disabled: { control: 'boolean', description: 'Blocks interaction and drops the fill.' },
  },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {
  render: (args) => <Checkbox key={String(args.defaultChecked)} {...args} />,
};

/** Unchecked, checked, indeterminate and invalid, and one with a description under the label, in rest, hover, pressed, focus and disabled states. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-grid">
      <span />
      {STATES.map((state) => (
        <span key={state}>{state}</span>
      ))}
      {ROWS.flatMap(({ label, checked, indeterminate, invalid, ...more }) => [
        <span key={label}>{label}</span>,
        ...STATES.map((state) => (
          <Checkbox
            key={`${label}-${state}`}
            {...args}
            defaultChecked={checked}
            indeterminate={indeterminate}
            invalid={invalid}
            disabled={state === 'disabled'}
            description={'note' in more ? 'Shown under the label.' : undefined}
            data-state={state}
          >
            Label
          </Checkbox>
        )),
      ])}
    </div>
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
