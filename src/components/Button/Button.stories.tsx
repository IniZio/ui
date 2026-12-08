import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from './Button';

const VARIANTS = ['default', 'quiet', 'primary', 'danger', 'destructive'] as const;
const SIZES = ['sm', 'md'] as const;
const STATES = ['rest', 'hover', 'focus', 'disabled'] as const;

const meta = {
  title: 'Base Components/Forms/Button',
  component: Button,
  args: { children: 'Save', variant: 'default', size: 'md', disabled: false },
  argTypes: {
    children: { description: 'Button label.' },
    disabled: { control: 'boolean', description: 'Blocks interaction and dims the button.' },
    variant: { control: 'inline-radio', options: VARIANTS },
    size: { control: 'inline-radio', options: SIZES },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Every variant and size in rest, hover, focus and disabled states. Leave review comments here. */
export const AllVariants: Story = {
  render: (args) => (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `max-content repeat(${STATES.length}, max-content)`,
        gap: 12,
        alignItems: 'center',
      }}
    >
      <span />
      {STATES.map((state) => (
        <span key={state}>{state}</span>
      ))}
      {VARIANTS.flatMap((variant) =>
        SIZES.flatMap((size) => [
          <span key={`${variant}-${size}`}>
            {variant} · {size}
          </span>,
          ...STATES.map((state) => (
            <Button
              key={`${variant}-${size}-${state}`}
              {...args}
              variant={variant}
              size={size}
              disabled={state === 'disabled'}
              data-state={state}
            >
              Save
            </Button>
          )),
        ]),
      )}
    </div>
  ),
  parameters: {
    controls: { disable: true },
    pseudo: { hover: '[data-state="hover"]', focusVisible: '[data-state="focus"]' },
  },
};
