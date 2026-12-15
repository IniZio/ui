import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Pin, type PinState } from './Pin';

const STATES: readonly PinState[] = [
  'open',
  'selected',
  'draft',
  'resolved',
  'outdated',
  'page-gone',
  'hollow',
];
const GROUNDS = ['light', 'dark', 'photo'] as const;
const FORCED = ['hover', 'pressed', 'focus'] as const;

const meta = {
  title: 'Base Components/Data Display/Pin',
  component: Pin,
  args: { state: 'open', number: 3, label: 'Thread 3', placement: 'overlay' },
  argTypes: {
    state: { control: 'inline-radio', options: STATES },
    number: { control: 'number', description: '1 to 99 shows as digits.' },
    count: { control: 'number', description: 'A stack marker for this many threads.' },
    label: { control: 'text', description: 'The accessible name.' },
    placement: { control: 'inline-radio', options: ['overlay', 'inline'] },
    highlighted: { control: 'boolean', description: 'Lit as if under the pointer.' },
  },
} satisfies Meta<typeof Pin>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Every state as an overlay over a light, a dark and a photo-like ground, with a stack, a pin with no number, the forced states and a highlighted pin, then every state inline. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-pins">
      {GROUNDS.flatMap((ground) => [
        <span key={`${ground}-name`}>{ground}</span>,
        <div key={ground} className="specimen-pin-ground" data-ground={ground}>
          {STATES.map((state) => (
            <Pin key={state} state={state} number={3} label={`Thread 3, ${state}`} />
          ))}
          <Pin state="open" count={12} label="12 threads" />
          <Pin state="open" label="Thread" />
          {FORCED.map((forced) => (
            <Pin key={forced} state="open" number={8} label="Thread 8" data-state={forced} />
          ))}
          <Pin state="open" number={8} label="Thread 8, highlighted" highlighted />
        </div>,
      ])}
      <span>inline</span>
      <div className="specimen-pin-row">
        {STATES.map((state) => (
          <Pin
            key={state}
            state={state}
            number={3}
            label={`Thread 3, ${state}`}
            placement="inline"
          />
        ))}
        <Pin state="open" number={42} label="Thread 42" placement="inline" />
        <Pin state="open" label="Thread" placement="inline" />
        <Pin state="open" count={4} label="4 threads" placement="inline" />
        <Pin state="open" number={8} label="Thread 8, highlighted" placement="inline" highlighted />
      </div>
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
