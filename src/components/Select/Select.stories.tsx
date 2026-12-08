import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Select } from './Select';

const SIZES = ['sm', 'md'] as const;
const ROWS = [
  { label: 'md', size: 'md', invalid: false },
  { label: 'sm', size: 'sm', invalid: false },
  { label: 'invalid', size: 'md', invalid: true },
] as const;
const STATES = ['rest', 'hover', 'pressed', 'focus', 'disabled'] as const;

const options = [
  <option key="all">All statuses</option>,
  <option key="passed">Passed</option>,
  <option key="failed">Failed</option>,
  <option key="running">Running</option>,
];

const meta = {
  title: 'Base Components/Forms/Select',
  component: Select,
  args: { children: options, size: 'md', invalid: false, disabled: false, 'aria-label': 'Status' },
  argTypes: {
    children: { control: false, description: 'The option elements.' },
    size: { control: 'inline-radio', options: SIZES },
    invalid: { control: 'boolean' },
    disabled: { control: 'boolean', description: 'Blocks interaction and drops the fill.' },
  },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Both heights, the invalid boundary, and rest, hover, pressed, focus and disabled states. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-grid">
      <span />
      {STATES.map((state) => (
        <span key={state}>{state}</span>
      ))}
      {ROWS.flatMap(({ label, size, invalid }) => [
        <span key={label}>{label}</span>,
        ...STATES.map((state) => (
          <Select
            key={`${label}-${state}`}
            {...args}
            size={size}
            invalid={invalid}
            disabled={state === 'disabled'}
            data-state={state}
          >
            {options}
          </Select>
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
