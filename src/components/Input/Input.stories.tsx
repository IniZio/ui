import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Input } from './Input';

const SIZES = ['sm', 'md'] as const;
const STATES = ['rest', 'hover', 'pressed', 'focus', 'invalid', 'disabled'] as const;
const ROWS = [
  { label: 'sm', size: 'sm', value: 'Fix flaky login test' },
  { label: 'md', size: 'md', value: 'Fix flaky login test' },
  { label: 'md · placeholder', size: 'md', value: '' },
] as const;

const meta = {
  title: 'Base Components/Forms/Input',
  component: Input,
  args: { size: 'md', invalid: false, disabled: false, placeholder: 'Search runs' },
  argTypes: {
    size: { control: 'inline-radio', options: SIZES },
    invalid: { control: 'boolean', description: 'Marks the value as wrong.' },
    disabled: { control: 'boolean', description: 'Blocks interaction and dims the input.' },
    placeholder: { description: 'Hint shown while the input is empty.' },
  },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Both sizes in rest, hover, pressed, focus, invalid and disabled states, with and without a value. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid specimen-fields">
      <span />
      {STATES.map((state) => (
        <span key={state}>{state}</span>
      ))}
      {ROWS.flatMap(({ label, size, value }) => [
        <span key={label}>{label}</span>,
        ...STATES.map((state) => (
          <Input
            key={`${label}-${state}`}
            aria-label={`${label} ${state}`}
            size={size}
            invalid={state === 'invalid'}
            disabled={state === 'disabled'}
            defaultValue={value}
            placeholder="Search runs"
            data-state={state}
          />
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
