import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Select } from './Select';

const SIZES = ['sm', 'md'] as const;
const ROWS = [
  { label: 'md', size: 'md', invalid: false, variant: 'default', mono: false },
  { label: 'sm', size: 'sm', invalid: false, variant: 'default', mono: false },
  { label: 'invalid', size: 'md', invalid: true, variant: 'default', mono: false },
  { label: 'quiet', size: 'md', invalid: false, variant: 'quiet', mono: false },
  { label: 'quiet mono', size: 'md', invalid: false, variant: 'quiet', mono: true },
] as const;
const VARIANTS = ['default', 'quiet'] as const;
const STATES = ['rest', 'hover', 'focus', 'disabled'] as const;

const options = [
  <option key="all">All statuses</option>,
  <option key="passed">Passed</option>,
  <option key="failed">Failed</option>,
  <option key="running">Running</option>,
];

const meta = {
  title: 'Base Components/Forms/Select',
  component: Select,
  args: {
    children: options,
    size: 'md',
    invalid: false,
    variant: 'default',
    mono: false,
    disabled: false,
    'aria-label': 'Status',
  },
  argTypes: {
    children: { control: false, description: 'The option elements.' },
    'aria-label': {
      control: 'text',
      description: 'Accessible name of the select, when no label names it.',
    },
    size: { control: 'inline-radio', options: SIZES },
    invalid: { control: 'boolean' },
    variant: { control: 'inline-radio', options: VARIANTS },
    mono: { control: 'boolean', description: 'Sets the value in the mono face.' },
    disabled: { control: 'boolean', description: 'Blocks interaction and drops the fill.' },
  },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Both heights, the invalid boundary, the quiet variant with and without the mono face, and rest, hover, focus and disabled states. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-grid" data-columns="5">
      <span />
      {STATES.map((state) => (
        <span key={state}>{state}</span>
      ))}
      {ROWS.flatMap(({ label, size, invalid, variant, mono }) => [
        <span key={label}>{label}</span>,
        ...STATES.map((state) => (
          <Select
            key={`${label}-${state}`}
            {...args}
            size={size}
            invalid={invalid}
            variant={variant}
            mono={mono}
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
      focusVisible: '[data-state="focus"]',
    },
  },
};
