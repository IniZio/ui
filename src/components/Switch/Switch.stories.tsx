import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Switch } from './Switch';

const ROWS = [
  { label: 'off', checked: false },
  { label: 'on', checked: true },
  { label: 'description', checked: false, note: true },
  { label: 'trailing', checked: false, end: true },
] as const;
const STATES = ['rest', 'hover', 'pressed', 'focus', 'disabled'] as const;

const meta = {
  title: 'Base Components/Forms/Switch',
  component: Switch,
  args: { children: 'Notify me', defaultChecked: false, disabled: false },
  argTypes: {
    children: { description: 'Label text.' },
    defaultChecked: {
      control: 'boolean',
      description: 'Whether the switch starts on, when React does not hold the state.',
    },
    disabled: { control: 'boolean', description: 'Blocks interaction and drops the fill.' },
  },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {
  render: (args) => <Switch key={String(args.defaultChecked)} {...args} />,
};

/** Off and on, one with a description under the label, and one with the track at the end of the row, in rest, hover, pressed, focus and disabled states. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-grid">
      <span />
      {STATES.map((state) => (
        <span key={state}>{state}</span>
      ))}
      {ROWS.flatMap(({ label, checked, ...more }) => [
        <span key={label}>{label}</span>,
        ...STATES.map((state) => (
          <Switch
            key={`${label}-${state}`}
            {...args}
            defaultChecked={checked}
            disabled={state === 'disabled'}
            description={'note' in more ? 'Shown under the label.' : undefined}
            track={'end' in more ? 'end' : undefined}
            data-state={state}
          >
            Label
          </Switch>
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
