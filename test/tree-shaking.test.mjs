import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const ENTRY = fileURLToPath(import.meta.resolve('@iniz/ui'));
const REACT = [/^react(\/|$)/, /^react-dom(\/|$)/];

async function bundle(imports) {
  const source = `import { ${imports.join(', ')} } from ${JSON.stringify(ENTRY)};\nconsole.log(${imports.join(', ')});`;
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    build: {
      write: false,
      minify: true,
      cssCodeSplit: false,
      rollupOptions: { input: 'virtual:consumer', external: REACT, output: { format: 'es' } },
    },
    plugins: [
      {
        name: 'consumer-entry',
        resolveId: (id) => (id === 'virtual:consumer' ? '\0consumer' : undefined),
        load: (id) => (id === '\0consumer' ? source : undefined),
      },
    ],
  });
  const outputs = (Array.isArray(result) ? result : [result]).flatMap((r) => r.output);
  const code = outputs
    .filter((o) => o.type === 'chunk')
    .map((o) => o.code)
    .join('\n');
  return { code, gzip: gzipSync(code).length };
}

const OVERLAYS = [
  { name: 'Menu', pattern: /os-menu/ },
  { name: 'Dialog', pattern: /os-dialog/ },
  { name: 'Toast', pattern: /os-toast/ },
  { name: 'Base UI', pattern: /base-ui/ },
];

test('an entry that imports only Button bundles no Menu, Dialog or Toast code', async (t) => {
  const { code, gzip } = await bundle(['Button']);
  t.diagnostic(
    `Button-only bundle: ${code.length} bytes minified, ${gzip} bytes gzip, React left external`,
  );
  assert.match(code, /os-button/, 'the entry lost Button itself');
  for (const { name, pattern } of OVERLAYS) {
    assert.doesNotMatch(code, pattern, `${name} code is in a bundle that imports only Button`);
  }
});

test('the export writers bundle no component, and Button bundles no writer', async () => {
  const { code } = await bundle(['toCsv', 'toXlsx']);
  assert.match(code, /spreadsheetml/, 'the entry lost toXlsx itself');
  assert.doesNotMatch(code, /os-(data-table|button|menu)|base-ui/);
  assert.doesNotMatch((await bundle(['Button'])).code, /spreadsheetml/);
});

test('the same check finds overlay code when the entry imports it', async () => {
  const { code } = await bundle(['Menu', 'Dialog', 'ToastProvider']);
  for (const { name, pattern } of OVERLAYS) assert.match(code, pattern, `${name} not found`);
});
