import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { useState } from 'react';
import { Separator, SeparatorHandle } from './Separator';

const ORIENTATIONS = ['horizontal', 'vertical'] as const;
const RANKS = ['line', 'strong', 'rule'] as const;

const meta = {
  title: 'Base Components/Data Display/Separator',
  component: Separator,
  args: { orientation: 'horizontal', rank: 'line', decorative: false },
  argTypes: {
    orientation: { control: 'inline-radio', options: ORIENTATIONS },
    rank: { control: 'inline-radio', options: RANKS },
    decorative: {
      control: 'boolean',
      description: 'Hides the separator from assistive technology.',
    },
  },
} satisfies Meta<typeof Separator>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {
  render: (args) => (
    <div className={args.orientation === 'vertical' ? 'specimen-bar' : 'specimen-frame'}>
      <span>Runs</span>
      <Separator {...args} />
      <span>Jobs</span>
    </div>
  ),
};

/** A handle between two panes: drag it, move it with the arrow keys, press Home or End, or double-click to put the list back to 240px. */
export const Handle: Story = {
  render: function Render(args) {
    const [width, setWidth] = useState(240);
    return (
      <div className="specimen-bar">
        <span>List {width}px</span>
        <SeparatorHandle
          aria-label="Resize the list"
          rank={args.rank}
          value={width}
          min={160}
          max={480}
          pane="before"
          onValueChange={setWidth}
          onReset={() => setWidth(240)}
        />
        <span>Preview</span>
      </div>
    );
  },
};

/** Both orientations at every rank, between two pieces of content, and the handle that resizes a pane at every rank and with focus. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-grid">
      <span />
      {RANKS.map((rank) => (
        <span key={rank}>{rank}</span>
      ))}
      <span>focus</span>
      <span />
      <span>horizontal</span>
      {RANKS.map((rank) => (
        <div key={rank} className="specimen-cell specimen-frame">
          <span>Runs</span>
          <Separator orientation="horizontal" rank={rank} />
          <span>Jobs</span>
        </div>
      ))}
      <span />
      <span />
      <span>vertical</span>
      {RANKS.map((rank) => (
        <div key={rank} className="specimen-cell specimen-bar">
          <span>Runs</span>
          <Separator orientation="vertical" rank={rank} />
          <span>Jobs</span>
        </div>
      ))}
      <span />
      <span />
      <span>handle</span>
      {[
        ...RANKS.map((rank) => ({ rank, state: 'rest' })),
        { rank: 'line', state: 'focus' } as const,
      ].map(({ rank, state }) => (
        <div key={rank + state} className="specimen-cell specimen-bar">
          <span>List</span>
          <SeparatorHandle
            aria-label="Resize the list"
            data-state={state}
            rank={rank}
            value={240}
            min={160}
            max={480}
            pane="before"
            onValueChange={() => {}}
          />
          <span>Preview</span>
        </div>
      ))}
      <span />
    </div>
  ),
  parameters: {
    controls: { disable: true },
    pseudo: { focusVisible: '[data-state="focus"]' },
  },
};
