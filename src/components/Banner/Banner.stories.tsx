import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Banner } from './Banner';

const TONES = ['warn', 'bad', 'info', 'ok'] as const;
const STATES = ['rest', 'hover', 'pressed', 'focus'] as const;

const MESSAGE = {
  warn: '2 runs are waiting for approval.',
  bad: 'The deploy to production failed.',
  info: 'Maintenance starts at 22:00 UTC.',
  ok: 'Settings saved.',
} as const;

const ACTION = { warn: 'Review', bad: 'View log', info: 'Details', ok: 'Undo' } as const;

const meta = {
  title: 'Base Components/Feedback/Banner',
  component: Banner,
  args: {
    tone: 'warn',
    children: MESSAGE.warn,
    action: <a href="#review">Review</a>,
  },
  argTypes: {
    tone: { control: 'inline-radio', options: TONES },
    children: { control: 'text' },
    action: { control: false },
  },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof Banner>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Every tone as text only, then with an action link in rest, hover, pressed and focus. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-surfaces">
      {TONES.flatMap((tone) => [
        <span key={`${tone}-label`}>{`${tone} · text`}</span>,
        <Banner key={tone} tone={tone}>
          {MESSAGE[tone]}
        </Banner>,
        ...STATES.flatMap((state) => [
          <span key={`${tone}-${state}-label`}>{`${tone} · ${state}`}</span>,
          <Banner
            key={`${tone}-${state}`}
            tone={tone}
            action={
              <a href="#action" data-state={state}>
                {ACTION[tone]}
              </a>
            }
          >
            {MESSAGE[tone]}
          </Banner>,
        ]),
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
