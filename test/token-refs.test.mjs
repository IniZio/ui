import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { checkTokenRefs } from '../scripts/check-token-refs.mjs';

async function tree(files) {
  const root = await mkdtemp(join(tmpdir(), 'token-refs-'));
  for (const [path, text] of Object.entries(files)) {
    await mkdir(join(root, path, '..'), { recursive: true });
    await writeFile(join(root, path), text);
  }
  return root;
}

const TOKENS = '@layer os.tokens {\n  :root {\n    --os-text: red;\n    --os-bg: blue;\n  }\n}\n';

test('a declared token passes and an undeclared one names file and line', async () => {
  const root = await tree({
    'src/styles/tokens.css': TOKENS,
    'src/a.module.css': '.a {\n  color: var(--os-text);\n  fill: var(--os-nope);\n}\n',
    'src/Page.mdx': "<TokenTable tokens={['--os-bg', '--os-gone']} />\n",
    'src/B.tsx': 'export const b = "var(--os-missing)";\n',
    'docs/x.md': 'Use `var(--os-text)`.\n',
    'README.md': 'No tokens here.\n',
  });
  try {
    const r = await checkTokenRefs(root);
    const found = r.missing.map((m) => `${m.file}:${m.line} ${m.name}`).sort();
    assert.deepEqual(found, [
      'src/B.tsx:1 --os-missing',
      'src/Page.mdx:1 --os-gone',
      'src/a.module.css:3 --os-nope',
    ]);
  } finally {
    await rm(root, { recursive: true });
  }
});

test('a run-time name resolves through a literal array in the same file', async () => {
  const root = await tree({
    'src/styles/tokens.css': TOKENS,
    'src/ok.ts': "const names = ['text', 'bg'];\nfor (const n of names) use(`var(--os-${n})`);\n",
    'src/bad.ts': "['text', 'zzz'].map((n) => `var(--os-${n}-x)`);\n",
    'src/open.ts': 'export const f = (n: string) => `var(--os-${n})`;\n',
    'docs/.keep': '',
    'README.md': '',
  });
  try {
    const r = await checkTokenRefs(root);
    assert.deepEqual(
      r.missing.map((m) => m.name),
      ['--os-text-x', '--os-zzz-x'],
    );
    assert.deepEqual(
      r.uncovered.map((u) => u.file),
      ['src/open.ts'],
    );
  } finally {
    await rm(root, { recursive: true });
  }
});
