import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { Button } from '../Button/Button';
import { SaveBar } from '../SaveBar/SaveBar';
import { ToastProvider, useToast, type ToastTone } from './Toast';

const TONES = ['ok', 'info', 'warn', 'bad'] as const satisfies readonly ToastTone[];

type ToastDemoProps = {
  /** The message. */
  text: string;
  /** What the toast reports. */
  tone: ToastTone;
  /** Label of the action button. Empty for no action. */
  action: string;
  /** Milliseconds before the toast dismisses itself. */
  timeout: number;
};

/** Shows one toast from a button. */
function ToastDemo({ text, tone, action, timeout }: ToastDemoProps) {
  const toast = useToast();
  return (
    <Button
      onClick={() =>
        toast.add({ text, tone, action: action ? { label: action } : undefined, timeout })
      }
    >
      Show notification
    </Button>
  );
}

const meta = {
  title: 'Base Components/Feedback/Toast',
  component: ToastDemo,
  args: { text: 'Run queued', tone: 'ok', action: 'Undo', timeout: 5000 },
  argTypes: {
    text: { control: 'text', description: 'The message, in one short sentence.' },
    tone: {
      control: 'inline-radio',
      options: TONES,
      description: 'What the toast reports. Sets the glyph shape and colour.',
      table: { type: { summary: TONES.join(' | ') } },
    },
    action: {
      control: 'text',
      description: 'Label of the action button in this demo. Empty for no action.',
    },
    timeout: {
      control: 'number',
      description:
        'Milliseconds before the toast dismisses itself. 0 keeps it until it is dismissed.',
    },
  },
  decorators: [
    (Story) => (
      <ToastProvider>
        <Story />
      </ToastProvider>
    ),
  ],
  parameters: {
    docs: {
      story: { inline: false, iframeHeight: 240 },
      description: {
        component:
          'A short message in the corner that reports what just happened, with an optional action. Mount `ToastProvider` once, near the root, and call `useToast` to show one.',
      },
    },
  },
} satisfies Meta<typeof ToastDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls, then press the button to show a toast. */
export const Default: Story = {};

const ALL = [
  { tone: 'ok', text: 'Run queued', action: 'Undo' },
  { tone: 'info', text: 'Maintenance starts at 22:00 UTC.', action: null },
  { tone: 'warn', text: '2 runs are waiting for approval.', action: 'Review' },
  { tone: 'bad', text: 'The deploy to production failed.', action: 'View log' },
] as const;

function AllToasts() {
  const toast = useToast();
  return (
    <>
      <SaveBar
        message="Unsaved changes"
        actions={
          <>
            <Button>Discard</Button>
            <Button variant="primary">Save changes</Button>
          </>
        }
      />
      <div className="specimen-buttons">
        <Button
          onClick={() => {
            for (const { tone, text, action } of ALL) {
              toast.add({ text, tone, action: action ? { label: action } : undefined, timeout: 0 });
            }
          }}
        >
          Show notifications
        </Button>
        <Button onClick={() => toast.add({ text: 'Settings saved.', tone: 'ok', timeout: 5000 })}>
          Show timed notification
        </Button>
      </div>
    </>
  );
}

/** A save bar shows, so on a phone the stack sits above it. The first button opens one toast of every tone, with no timer, as a stack. The gates open it, then measure and drive it. The second opens one toast that dismisses itself after 5 s, for the timer rows of the keyboard table. */
export const AllVariants: Story = {
  render: () => <AllToasts />,
  parameters: { controls: { disable: true } },
};
