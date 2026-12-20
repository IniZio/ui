import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import '../../storybook/specimen.css';
import { Button } from '../Button/Button';
import { SearchSelect, type SearchSelectItem, type SearchSelectProps } from './SearchSelect';

const BRANCHES: SearchSelectItem[] = [
  'main',
  'release/2026-12',
  'feature/search-select',
  'fix/sheet-focus',
  'docs/readme',
].map((name) => ({ value: name, label: name }));

const LONG = 'example-org/platform-services-deployment-config-archive-eu1';

const NAMES = [
  'shop-web',
  'shop-api',
  'docs',
  'design-system',
  'billing',
  'mobile-app',
  'infra-config',
  'search-index',
  'status-page',
  'email-templates',
];

/** Repositories of one organisation: a read-only one, an archived one that cannot be chosen, and a long name. */
const repositories = (count: number): SearchSelectItem[] =>
  Array.from({ length: count }, (_, index) => {
    const name = NAMES[index] ?? `service-${index + 1}`;
    const item: SearchSelectItem = { value: name, label: `example-org/${name}` };
    if (name === 'docs') item.note = 'Read-only';
    if (name === 'infra-config') item.disabled = true;
    return item;
  });

const MANY = [{ value: 'long', label: LONG }, ...repositories(64)];

/** A SearchSelect that keeps its own choice, as a page does with state. */
function Picked({
  initial = null,
  ...props
}: Omit<SearchSelectProps, 'value' | 'onValueChange'> & { initial?: string | null }) {
  const [value, setValue] = useState(initial);
  return <SearchSelect {...props} value={value} onValueChange={setValue} />;
}

const meta = {
  title: 'Base Components/Forms/SearchSelect',
  component: SearchSelect,
  args: {
    items: BRANCHES,
    value: null,
    onValueChange: () => undefined,
    label: 'Branch',
    placeholder: 'Select branch',
    searchPlaceholder: 'Search',
    searchFrom: 8,
    loading: false,
    empty: 'No matches.',
    size: 'md',
    disabled: false,
  },
  argTypes: {
    items: { control: false },
    value: { control: false },
    onValueChange: { control: false },
    label: { control: 'text' },
    placeholder: { control: 'text' },
    searchPlaceholder: { control: 'text' },
    searchFrom: { control: 'number' },
    onSearchChange: { control: false },
    loading: { control: 'boolean' },
    status: { control: 'text' },
    empty: { control: 'text' },
    footer: { control: false },
    size: { control: 'inline-radio', options: ['sm', 'md'] },
    disabled: { control: 'boolean' },
  },
  parameters: { docs: { story: { inline: false, iframeHeight: 360 } } },
} satisfies Meta<typeof SearchSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Five branches, so there is no search field. The row of the current choice has a tick. Press the button, or ArrowDown on it, to open the list; Up and Down wrap, Enter picks, Escape closes. */
export const Default: Story = {
  render: (args) => <Picked {...args} />,
};

/** Sixty-five repositories, so the search field shows and narrows the list as you type. One row has a note, one is archived and cannot be picked, and one name is 59 characters long and ends in an ellipsis. */
export const Searchable: Story = {
  args: {
    label: 'Repository',
    placeholder: 'Select repository',
    searchPlaceholder: 'Find a repository',
  },
  render: (args) => <Picked {...args} items={MANY} initial="shop-web" />,
};

/** The search matched nothing. The caller supplies the items here, so the part does not filter, and the empty line shows under the search field. */
export const Empty: Story = {
  args: {
    label: 'Repository',
    placeholder: 'Select repository',
    searchPlaceholder: 'Find a repository',
    onSearchChange: () => undefined,
  },
  render: (args) => <Picked {...args} items={[]} />,
};

/** The caller is fetching the next page of matches: the rows are dimmed and the list is marked busy, with a line under it. */
export const Loading: Story = {
  args: {
    label: 'Repository',
    placeholder: 'Select repository',
    searchPlaceholder: 'Find a repository',
    onSearchChange: () => undefined,
    loading: true,
    status: 'Searching…',
  },
  render: (args) => <Picked {...args} items={repositories(5)} />,
};

/** Sixty of sixty-five matches are listed, so a status line says to type to narrow them, and a footer under a hairline holds an action for the list. */
export const WithFooter: Story = {
  args: {
    label: 'Repository',
    placeholder: 'Select repository',
    searchPlaceholder: 'Find a repository',
    onSearchChange: () => undefined,
    status: 'Showing 60 of 65. Type to narrow.',
    footer: (
      <Button variant="quiet" size="sm" href="#manage">
        Manage repositories
      </Button>
    ),
  },
  render: (args) => <Picked {...args} items={MANY.slice(0, 60)} initial="shop-web" />,
};

/** A choice with a 59-character name in a box 160px wide: the name ends in an ellipsis and the chevron stays. */
export const LongValue: Story = {
  args: { label: 'Repository', placeholder: 'Select repository' },
  render: (args) => (
    <div className="specimen-select-narrow">
      <Picked {...args} items={MANY} initial="long" />
    </div>
  ),
};

/** Below 640px wide the list is a bottom sheet over a scrim, at most 62dvh high, with rows and the search field 44px high. The search field is not focused on open. Focusing it lifts the sheet to var(--os-sheet-gap) from the top, so the list stays above an on-screen keyboard. Use a phone-width viewport and press the button to see it, since the layout follows the window. */
export const Sheet: Story = {
  args: {
    label: 'Repository',
    placeholder: 'Select repository',
    searchPlaceholder: 'Find a repository',
  },
  render: (args) => <Picked {...args} items={MANY} initial="shop-web" />,
};

/** A searchable list with a status line and a footer, one with no search field and nothing chosen, a small one, and a disabled one. The gates open the first and drive its keys. */
export const AllVariants: Story = {
  render: () => (
    <div className="specimen-overlay specimen-bar">
      <Picked
        label="Repository"
        items={repositories(10)}
        initial="shop-web"
        searchPlaceholder="Find a repository"
        status="Showing 10 of 65. Type to narrow."
        footer={
          <Button variant="quiet" size="sm" href="#manage">
            Manage repositories
          </Button>
        }
      />
      <Picked label="Branch" items={BRANCHES} placeholder="Select branch" />
      <Picked
        label="Region"
        size="sm"
        items={[
          { value: 'eu-west', label: 'eu-west' },
          { value: 'us-east', label: 'us-east' },
          { value: 'ap-south', label: 'ap-south' },
        ]}
        initial="eu-west"
      />
      <Picked label="Environment" items={BRANCHES} initial="main" disabled />
    </div>
  ),
  parameters: { controls: { disable: true } },
};
