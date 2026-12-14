import type { Meta, StoryObj } from '@storybook/react-vite';
import { useRef } from 'react';
import '../../storybook/specimen.css';
import { Text } from '../Text';
import { DropOverlay } from './DropOverlay';
import { useFileDrag } from './useFileDrag';

const LABEL = 'Drop to upload to Reports';
const DESCRIPTION = 'A file with the same name gets a new version';

const files = ['Q3 report.pdf', 'Roadmap.key', 'Budget.xlsx'].map((name) => (
  <Text key={name} as="div">
    {name}
  </Text>
));

const meta = {
  title: 'Base Components/Feedback/DropOverlay',
  component: DropOverlay,
  args: { active: true, label: LABEL, description: undefined, glyph: 'upload', fixed: false },
  argTypes: {
    active: {
      control: 'boolean',
      description: 'Whether files are being dragged over. useFileDrag reports it.',
    },
    label: { control: 'text' },
    description: { control: 'text' },
    glyph: { control: false },
    fixed: {
      control: 'boolean',
      description:
        'Cover the window instead of the positioned container. Over a story it covers the canvas.',
    },
    onDrop: { control: false },
  },
} satisfies Meta<typeof DropOverlay>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {
  render: (args) => (
    <div className="specimen-drop">
      {files}
      <DropOverlay {...args} />
    </div>
  ),
  parameters: { layout: 'padded' },
};

/** Idle, where it is transparent and the container works as it did; active over its container; with a description under the label; and fixed, which covers the window (here a box that stands in for it). */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-well specimen-well-fluid">
      <span>idle</span>
      <div className="specimen-drop">
        {files}
        <DropOverlay {...args} active={false} />
      </div>
      <span>active</span>
      <div className="specimen-drop">
        {files}
        <DropOverlay {...args} active />
      </div>
      <span>active · description</span>
      <div className="specimen-drop">
        {files}
        <DropOverlay {...args} active description={DESCRIPTION} />
      </div>
      <span>fixed · active</span>
      <div className="specimen-drop">
        {files}
        <DropOverlay {...args} active fixed />
      </div>
    </div>
  ),
  parameters: { controls: { disable: true }, layout: 'padded' },
};

function Dragging() {
  const ref = useRef<HTMLDivElement>(null);
  const active = useFileDrag(ref);
  return (
    <div ref={ref} className="specimen-drop">
      {files}
      <DropOverlay active={active} label={LABEL} onDrop={() => {}} />
    </div>
  );
}

/** Drag files from your desktop onto the box. useFileDrag reports the drag, and only for files. */
export const WithFileDrag: Story = {
  render: () => <Dragging />,
  parameters: { controls: { disable: true }, layout: 'padded' },
};
