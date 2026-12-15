import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import '../../storybook/specimen.css';
import { Button } from '../Button/Button';
import { Sheet, SheetClose, SheetTrigger, type SheetProps } from './Sheet';

const SIDES = ['end', 'start', 'bottom'] as const;
const SIZES = ['sm', 'md', 'lg'] as const;

const FACTS = [
  ['Run', '4182'],
  ['Branch', 'fix/login-timeout'],
  ['Commit', '9f3c2ab'],
  ['Runner', 'linux-x64'],
  ['Started', 'Today 09:41'],
  ['Duration', '3 min 12 s'],
  ['Started by', 'Ada'],
];

const LOG = [
  '09:41:02  checkout      ok',
  '09:41:05  install       ok',
  '09:41:08  build         ok',
  '09:41:11  lint          ok',
  '09:41:14  unit tests    ok',
  '09:41:17  browser tests ok',
  '09:41:20  package       ok',
  '09:41:23  upload        ok',
  '09:41:26  checkout      ok',
  '09:41:29  install       ok',
  '09:41:32  build         ok',
  '09:41:35  lint          ok',
  '09:41:38  unit tests    ok',
  '09:41:41  browser tests ok',
  '09:41:44  package       ok',
  '09:41:47  upload        ok',
  '09:41:50  checkout      ok',
  '09:41:53  install       ok',
  '09:41:56  build         ok',
  '09:41:59  lint          ok',
  '09:42:02  unit tests    ok',
  '09:42:05  browser tests ok',
  '09:42:08  package       ok',
  '09:42:11  upload        ok',
  '09:42:14  checkout      ok',
  '09:42:17  install       ok',
  '09:42:20  build         ok',
  '09:42:23  lint          ok',
  '09:42:26  unit tests    ok',
  '09:42:29  browser tests ok',
  '09:42:32  package       ok',
  '09:42:35  upload        ok',
  '09:42:38  checkout      ok',
  '09:42:41  install       ok',
  '09:42:44  build         ok',
  '09:42:47  lint          ok',
  '09:42:50  unit tests    ok',
  '09:42:53  browser tests failed: exit 1',
  '09:42:56  package       ok',
  '09:42:59  upload        ok',
].join('\n');

/** The viewer page follows the scheme of the page around it and sets its own text face and margin. */
const VIEWER =
  '<!doctype html><meta name="color-scheme" content="light dark">' +
  '<style>body{margin:0;padding:16px;font:13px/20px Inter,system-ui,sans-serif}</style>' +
  '<p>Run 4182 passed.</p>';

const meta = {
  title: 'Base Components/Overlays/Sheet',
  component: Sheet,
  args: {
    open: true,
    title: 'Run details',
    size: 'md',
    closeLabel: 'Close',
    children: (
      <>
        <dl className="specimen-facts">
          {FACTS.flatMap(([term, value]) => [
            <dt key={`${term}-term`}>{term}</dt>,
            <dd key={`${term}-value`}>{value}</dd>,
          ])}
        </dl>
        <p className="specimen-link">
          <a href="#">Open the full log</a>
        </p>
        <pre className="specimen-log">{LOG}</pre>
      </>
    ),
    actions: (
      <>
        <SheetClose render={<Button />}>Download log</SheetClose>
        <SheetClose render={<Button variant="primary" />}>Rerun</SheetClose>
      </>
    ),
    trigger: <SheetTrigger render={<Button />}>Run details</SheetTrigger>,
    onOpenChange: () => {},
  },
  argTypes: {
    open: { control: 'boolean' },
    title: { control: 'text' },
    side: { control: 'inline-radio', options: SIDES },
    size: { control: 'inline-radio', options: SIZES },
    fill: { control: 'boolean' },
    closeLabel: { control: 'text' },
    children: { control: false },
    actions: { control: false },
    trigger: { control: false },
    onOpenChange: { control: false },
  },
  parameters: { docs: { story: { inline: false, iframeHeight: 420 } } },
} satisfies Meta<typeof Sheet>;

export default meta;
type Story = StoryObj<typeof meta>;

function SheetFromArgs(args: SheetProps) {
  const [, updateArgs] = useArgs();
  return <Sheet {...args} onOpenChange={(open) => updateArgs({ open })} />;
}

/** Play with every prop via controls. Closing the sheet sets open to false. */
export const Default: Story = { render: SheetFromArgs };

/** A start sheet is the end sheet's mirror, docked to the start edge, as a phone's file tree slides in. */
export const Start: Story = {
  args: { side: 'start' },
  render: SheetFromArgs,
};

/** A bottom sheet, as a phone shows a pane: full width on the bottom edge, with a grabber. It fits its body and stops 48px short of the top. A desktop window gets a centred 640px card with no grabber. */
export const Bottom: Story = {
  args: { side: 'bottom', size: undefined },
  render: SheetFromArgs,
};

/** A filled sheet holds a viewer: no body padding, and the viewer bleeds to the edges. */
export const Fill: Story = {
  args: {
    fill: true,
    size: 'lg',
    actions: undefined,
    title: 'Preview',
    children: <iframe title="Preview of run 4182" srcDoc={VIEWER} />,
  },
  render: SheetFromArgs,
};

/** The trigger with the sheet closed, as a page shows it. The gates open it from the trigger. */
export const AllVariants: Story = {
  args: { open: false },
  render: SheetFromArgs,
  parameters: { controls: { disable: true } },
};
