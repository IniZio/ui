import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import console from 'node:console';
import process from 'node:process';
import { join } from 'node:path';
import { URL, fileURLToPath } from 'node:url';
import * as prettier from 'prettier';
import { scopedName } from '../vite.config.ts';

const CATEGORIES = ['Forms', 'Feedback', 'Overlays', 'Navigation', 'Data Display'];
const STATES = ['rest', 'hover', 'pressed', 'focus', 'disabled'];
const root = fileURLToPath(new URL('..', import.meta.url));
const ENTRY = join(root, 'src/index.ts');
const EXPORT_PREFIX = "export * from './components/";

function usage(problem) {
  console.error(problem);
  console.error('usage: pnpm new-component <Name> <Category>');
  console.error('  Name is PascalCase. Category is one of: ' + CATEGORIES.join(', '));
  process.exit(2);
}

const [name, category] = process.argv.slice(2);
if (!name || !/^[A-Z][A-Za-z0-9]*$/.test(name))
  usage('Name must be PascalCase, such as DatePicker.');
if (!CATEGORIES.includes(category)) usage('Category must be one of the five sidebar groups.');
const dir = join(root, 'src/components', name);
if (existsSync(dir)) usage('src/components/' + name + ' already exists.');

const cls = scopedName('root', name + '.module.css');

const component = `import type { ComponentProps } from 'react';
import s from './${name}.module.css';

export type ${name}Props = ComponentProps<'div'> & {
  /** Visual weight. Each value renders as data-variant and gets a rule in the CSS. */
  variant?: 'default';
  /** Blocks interaction and dims the ${name}. */
  disabled?: boolean;
};

/** Replace with a one-line summary of what ${name} is for. */
export function ${name}({ variant = 'default', disabled = false, ...rest }: ${name}Props) {
  return (
    <div
      {...rest}
      className={s.root}
      data-variant={variant}
      data-disabled={disabled ? '' : undefined}
    />
  );
}
`;

const css = `@layer components {
  .root {
    display: inline-flex;
    align-items: center;
    color: var(--text);
    font-size: var(--text-body);
    line-height: var(--lh-body);
  }
  .root:hover {
    background: var(--hover);
  }
  .root:active {
    background: var(--pressed);
  }
  .root:disabled,
  .root[aria-disabled='true'],
  .root[data-disabled] {
    background: transparent;
  }
}
`;

const stories = `import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { ${name} } from './${name}';

const VARIANTS = ['default'] as const;
const STATES = ['rest', 'hover', 'pressed', 'focus', 'disabled'] as const;

const meta = {
  title: 'Base Components/${category}/${name}',
  component: ${name},
  args: { children: '${name}', variant: 'default', disabled: false },
  argTypes: {
    children: { description: '${name} content.' },
    variant: { control: 'inline-radio', options: VARIANTS },
    disabled: { control: 'boolean' },
  },
} satisfies Meta<typeof ${name}>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Every variant in rest, hover, pressed, focus and disabled states. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-grid">
      <span />
      {STATES.map((state) => (
        <span key={state}>{state}</span>
      ))}
      {VARIANTS.flatMap((variant) => [
        <span key={variant}>{variant}</span>,
        ...STATES.map((state) => (
          <${name}
            key={\`\${variant}-\${state}\`}
            {...args}
            variant={variant}
            disabled={state === 'disabled'}
            data-state={state}
          >
            ${name}
          </${name}>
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
`;

const cells = STATES.map((state) => {
  const disabled = state === 'disabled' ? ' data-disabled=""' : '';
  return `  <div class="${cls}" data-variant="default" data-state="${state}"${disabled}>${name}</div>`;
});
const fixture = [
  '<div class="specimen-grid">',
  '  <span></span>',
  ...STATES.map((state) => `  <span>${state}</span>`),
  '  <span>default</span>',
  ...cells,
  '</div>',
  '',
].join('\n');

const gates = `import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: '${name} default',
      selector: '[data-variant="default"][data-state="rest"]',
      fontSize: 13,
      lineHeight: 18,
    },
  ],
} satisfies ComponentGates;
`;

const index = `export { ${name}, type ${name}Props } from './${name}';
`;

async function emit(file, text) {
  const path = join(dir, file);
  const options = await prettier.resolveConfig(path);
  const pretty = file.endsWith('.html')
    ? text
    : await prettier.format(text, { ...options, filepath: path });
  await writeFile(path, pretty);
  console.log('wrote src/components/' + name + '/' + file);
}

function withExport(source) {
  const lines = source.trimEnd().split('\n');
  const exports = lines.filter((l) => l.startsWith(EXPORT_PREFIX));
  const rest = lines.filter((l) => !l.startsWith(EXPORT_PREFIX));
  while (rest.at(-1) === '') rest.pop();
  const sorted = [...new Set([...exports, EXPORT_PREFIX + name + "';"])].sort();
  return [...rest, '', ...sorted, ''].join('\n');
}

await mkdir(dir);
await emit(name + '.tsx', component);
await emit(name + '.module.css', css);
await emit(name + '.stories.tsx', stories);
await emit(name + '.html', fixture);
await emit(name + '.gates.ts', gates);
await emit('index.ts', index);
await writeFile(ENTRY, withExport(await readFile(ENTRY, 'utf8')));
console.log('added ' + name + ' to src/index.ts');
console.log('next: make update-public-api, then make ci');
