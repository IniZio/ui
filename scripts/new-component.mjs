import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import console from 'node:console';
import process from 'node:process';
import { join } from 'node:path';
import { URL, fileURLToPath } from 'node:url';
import * as prettier from 'prettier';
import { scopedName } from '../vite.config.ts';

const CATEGORIES = ['Forms', 'Feedback', 'Overlays', 'Navigation', 'Data Display'];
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
import { cx } from '../../cx';
import s from './${name}.module.css';

export type ${name}Props = ComponentProps<'div'> & {
  /** Visual weight. Each value renders as data-variant and gets a rule in the CSS. */
  variant?: 'default';
};

/** Replace with a one-line summary of what ${name} is for. */
export function ${name}({ variant = 'default', className, ...rest }: ${name}Props) {
  return <div {...rest} className={cx(s.root, className)} data-variant={variant} />;
}
`;

const css = `@layer os.components {
  .root {
    display: inline-flex;
    align-items: center;
    color: var(--os-text);
    font-size: var(--os-text-body);
    line-height: var(--os-lh-body);
  }
}
`;

const stories = `import type { Meta, StoryObj } from '@storybook/react-vite';
import '../../storybook/specimen.css';
import { ${name} } from './${name}';

const VARIANTS = ['default'] as const;

const meta = {
  title: 'Base Components/${category}/${name}',
  component: ${name},
  args: { children: '${name}', variant: 'default' },
  argTypes: {
    children: { description: '${name} content.' },
    variant: { control: 'inline-radio', options: VARIANTS },
  },
} satisfies Meta<typeof ${name}>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Play with every prop via controls. */
export const Default: Story = {};

/** Every variant. Add a column per state the component has, and declare each forced state in ${name}.gates.ts. */
export const AllVariants: Story = {
  render: (args) => (
    <div className="specimen-grid" data-columns="2">
      {VARIANTS.flatMap((variant) => [
        <span key={\`\${variant}-name\`}>{variant}</span>,
        <${name} key={variant} {...args} variant={variant}>
          ${name}
        </${name}>,
      ])}
    </div>
  ),
  parameters: { controls: { disable: true } },
};
`;

const fixture = [
  '<div class="specimen-grid" data-columns="2">',
  '  <span>default</span>',
  `  <div class="${cls}" data-variant="default">${name}</div>`,
  '</div>',
  '',
].join('\n');

const gates = `import type { ComponentGates } from '../../../gates/density.ts';

export default {
  density: [
    {
      name: '${name} root',
      selector: '.${cls}',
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
