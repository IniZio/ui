import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { GLYPH_NAMES } from '../../icons/glyphs';
import { IconButton } from './IconButton';

const SIZES = ['sm', 'md'] as const;
const STATES = ['rest', 'hover', 'pressed', 'focus', 'disabled', 'on'] as const;

const meta = {
  title: 'Base Components/Forms/IconButton',
  component: IconButton,
  args: { label: 'Notifications', icon: 'bell', size: 'md', disabled: false },
  argTypes: {
    label: {
      control: 'text',
      description: 'Accessible name, shown as a tooltip on hover and keyboard focus.',
    },
    icon: { control: 'select', options: GLYPH_NAMES },
    size: { control: 'inline-radio', options: SIZES },
    disabled: { control: 'boolean', description: 'Blocks interaction and dims the glyph.' },
  },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Every size in rest, hover, pressed, focus, disabled and toggled-on states. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-grid" data-cols="7">
      <span />
      {STATES.map((state) => (
        <span key={state}>{state}</span>
      ))}
      {SIZES.flatMap((size) => [
        <span key={size}>{size}</span>,
        ...STATES.map((state) => (
          <IconButton
            key={`${size}-${state}`}
            {...args}
            size={size}
            disabled={state === 'disabled'}
            aria-pressed={state === 'on' ? true : undefined}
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
