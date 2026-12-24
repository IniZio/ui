import type { StorybookConfig } from '@storybook/react-vite';
import { dirname, join, relative, sep } from 'node:path';
import { createRequire } from 'node:module';
import process from 'node:process';
import remarkGfm from 'remark-gfm';
import type { Plugin } from 'vite';

const require = createRequire(import.meta.url);

function getAbsolutePath(value: string): string {
  return dirname(require.resolve(join(value, 'package.json')));
}

/** The docgen plugin writes each component's absolute source path into its docs metadata. Nothing reads it, and a published Storybook must not carry the builder's paths, so rewrite it relative to the project root. */
function relativeDocgenPaths(root: string): Plugin {
  const field = /"filePath":("(?:[^"\\]|\\.)*")/g;
  return {
    name: 'relative-docgen-paths',
    enforce: 'post',
    transform(code) {
      if (!code.includes('"filePath":')) return null;
      return code.replace(field, (_, quoted: string) => {
        const path = relative(root, JSON.parse(quoted) as string)
          .split(sep)
          .join('/');
        return `"filePath":${JSON.stringify(path)}`;
      });
    },
  };
}

const config: StorybookConfig = {
  stories: ['../src/**/*.mdx', '../src/**/*.stories.@(ts|tsx)'],
  addons: [
    {
      name: getAbsolutePath('@storybook/addon-docs'),
      options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } },
    },
    getAbsolutePath('@storybook/addon-a11y'),
    getAbsolutePath('storybook-addon-pseudo-states'),
  ],
  framework: { name: getAbsolutePath('@storybook/react-vite'), options: {} },
  typescript: { reactDocgen: 'react-docgen-typescript' },
  core: { disableTelemetry: true },
  viteFinal: (viteConfig) => ({
    ...viteConfig,
    plugins: [...(viteConfig.plugins ?? []), relativeDocgenPaths(viteConfig.root ?? process.cwd())],
  }),
  tags: {
    'non-ds': { defaultFilterSelection: 'exclude' },
  },
};

export default config;
