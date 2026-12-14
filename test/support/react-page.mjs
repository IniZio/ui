import { build } from 'vite';

/**
 * Bundles a module source that imports from @iniz/ui into one script a page can run, so a test
 * renders a live React tree with state and refs in a real browser.
 */
export async function bundle(source) {
  const virtual = '\0react-page-entry';
  const out = await build({
    configFile: false,
    logLevel: 'silent',
    define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [
      {
        name: 'react-page-entry',
        resolveId: (id) => (id.endsWith('react-page-entry') ? virtual : null),
        load: (id) => (id === virtual ? source : null),
      },
    ],
    build: {
      write: false,
      minify: false,
      lib: { entry: 'react-page-entry', formats: ['iife'], name: 'Page', fileName: 'page' },
    },
  });
  return [out].flat()[0].output[0].code;
}
