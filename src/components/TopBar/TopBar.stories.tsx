import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ReactElement } from 'react';
import '../../storybook/specimen.css';
import { Breadcrumb } from '../Breadcrumb';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { IconButton } from '../IconButton';
import { InputGroup } from '../InputGroup';
import { TopBar, type TopBarCanvasProps, type TopBarPaneProps } from './TopBar';

const meta = {
  title: 'Base Components/Navigation/TopBar',
  component: TopBar as (props: TopBarCanvasProps) => ReactElement,
  parameters: { layout: 'fullscreen' },
  args: {
    brand: 'Console',
    navLabel: 'Main',
    links: [
      { label: 'Runs', href: '#', current: true },
      { label: 'Jobs', href: '#' },
      { label: 'Settings', href: '#' },
    ],
    end: <IconButton label="Notifications" icon="bell" />,
  },
  argTypes: {
    brand: { description: 'Product name or logo.' },
    navLabel: { control: 'text' },
    links: { control: 'object' },
    end: { control: false },
  },
} satisfies Meta<TopBarCanvasProps>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

function PaneBar({ edge }: Pick<TopBarPaneProps, 'edge'>) {
  return (
    <TopBar
      variant="pane"
      edge={edge}
      start={
        <>
          <IconButton label="Toggle sidebar" icon="panel-left" />
          <Breadcrumb items={[{ label: 'Runs', href: '#' }]} current="#1505 Refund webhooks" />
          <IconButton label="Favourite" icon="star-fill" aria-pressed />
        </>
      }
      end={
        <>
          <InputGroup
            type="search"
            aria-label="Search runs"
            placeholder="Search runs"
            start={<Icon name="search" />}
          />
          <Button size="md">
            <Icon name="refresh" />
            Rerun
          </Button>
          <IconButton label="More" icon="dots" />
        </>
      }
    />
  );
}

/** The same bar as a page header inside the pane: a sidebar toggle, the breadcrumb and a pressed favourite at the start, an action and a more button at the end. It sticks to the top of the pane that scrolls and draws its hairline once rows have moved under it. */
export const Pane: Story = {
  render: () => <PaneBar />,
  parameters: { controls: { disable: true } },
};

function NoteBar() {
  return (
    <TopBar
      variant="pane"
      start={
        <Breadcrumb
          aria-label="Run breadcrumb"
          items={[
            { label: 'Runs', href: '#' },
            { label: 'Payments service', href: '#' },
          ]}
          current="#1505 Refund webhooks after a provider timeout"
        />
      }
      note="Waiting on the payment provider, 3 of 5 retries used, next attempt in 40 seconds"
      end={
        <>
          <IconButton label="Rerun" icon="refresh" />
          <IconButton label="More" icon="dots" />
        </>
      }
    />
  );
}

/** A pane header with a status `note` beside the end buttons and a long breadcrumb. The note takes only the room the others leave: it is cut with an ellipsis, down to nothing, before the breadcrumb shrinks, and the buttons keep their size. */
export const PaneWithNote: Story = {
  render: () => <NoteBar />,
  parameters: { controls: { disable: true } },
};

/** The pane header over a Stage, with `edge="always"`: opaque pane paper and a ring hairline at every scroll position, so the header stays on the pane while the content sits on the stage. */
export const PaneOverStage: Story = {
  render: () => <PaneBar edge="always" />,
  parameters: { controls: { disable: true } },
};

/** One bar with a link in each state: current, rest, hover, pressed and focus, then the pane header bar, then a pane bar with a status note, then a pane bar with `edge="always"`. */
export const AllVariants: Story = {
  render: (args) => (
    <>
      <TopBar
        {...args}
        links={[
          { label: 'Current', href: '#', current: true, 'data-state': 'current' },
          { label: 'Rest', href: '#', 'data-state': 'rest' },
          { label: 'Hover', href: '#', 'data-state': 'hover' },
          { label: 'Pressed', href: '#', 'data-state': 'pressed' },
          { label: 'Focus', href: '#', 'data-state': 'focus' },
        ]}
        end={
          <>
            <IconButton label="Notifications" icon="bell" />
            <IconButton label="More" icon="dots" />
          </>
        }
      />
      <main>
        <PaneBar />
        <NoteBar />
        <TopBar
          variant="pane"
          edge="always"
          start={
            <Breadcrumb
              aria-label="Artifact breadcrumb"
              items={[{ label: 'Artifacts', href: '#' }]}
              current="Launch plan"
            />
          }
        />
      </main>
    </>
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
