import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Icon } from '../Icon';
import { Button } from './Button';

const VARIANTS = ['default', 'quiet', 'primary', 'danger', 'destructive', 'accent'] as const;
const SIZES = ['sm', 'md'] as const;
const INLINE_STATES = ['rest', 'hover', 'pressed', 'focus', 'disabled'] as const;
const STATES = ['rest', 'hover', 'pressed', 'focus', 'disabled', 'busy'] as const;

const meta = {
  title: 'Base Components/Forms/Button',
  component: Button,
  args: { children: 'Save', variant: 'default', size: 'md', disabled: false, busy: false },
  argTypes: {
    children: { description: 'Button label.' },
    disabled: { control: 'boolean', description: 'Blocks interaction and dims the button.' },
    busy: {
      control: 'boolean',
      description:
        'An action is running. Shows a turning glyph and ignores presses, and the button keeps focus.',
    },
    variant: { control: 'inline-radio', options: [...VARIANTS, 'inline'] },
    size: { control: 'inline-radio', options: SIZES },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Every variant and size in rest, hover, pressed, focus, disabled and busy states. Leave review comments here. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-grid" data-cols="7">
      <span />
      {STATES.map((state) => (
        <span key={state}>{state}</span>
      ))}
      {VARIANTS.flatMap((variant) =>
        SIZES.flatMap((size) => [
          <span key={`${variant}-${size}`}>{`${variant} · ${size}`}</span>,
          ...STATES.map((state) => (
            <Button
              key={`${variant}-${size}-${state}`}
              {...args}
              variant={variant}
              size={size}
              disabled={state === 'disabled'}
              busy={state === 'busy'}
              data-state={state}
            >
              Save
            </Button>
          )),
        ]),
      )}
      <span>collapse · sm</span>
      <Button size="sm" collapse>
        <Icon name="sliders" />
        Display
      </Button>
      <span />
      <span />
      <span />
      <span />
      <span />
      <span>inline</span>
      {INLINE_STATES.map((state) => (
        <span key={state}>
          {'Drop a file, or '}
          <Button variant="inline" disabled={state === 'disabled'} data-state={state}>
            choose…
          </Button>
        </span>
      ))}
      <span />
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
