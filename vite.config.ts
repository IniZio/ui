import react from '@vitejs/plugin-react';
import { basename } from 'node:path';
import { defineConfig } from 'vite';

const kebab = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();

/** Button.module.css: "root" becomes os-button, any other class "x" becomes os-button-x. */
export function scopedName(local: string, filename: string): string {
  const component = kebab(basename(filename).replace(/\.module\.css.*$/, ''));
  return local === 'root' ? `os-${component}` : `os-${component}-${kebab(local)}`;
}

export default defineConfig({
  plugins: [react()],
  css: { modules: { generateScopedName: scopedName } },
  build: {
    lib: { entry: 'src/index.ts', formats: ['es'], fileName: () => 'index.js' },
    outDir: 'dist',
    emptyOutDir: true,
    cssCodeSplit: false,
    cssMinify: false,
    // Keep light-dark() and relative colour as written.
    cssTarget: 'chrome135',
    target: 'es2022',
    rollupOptions: {
      external: [/^react(\/|$)/, /^react-dom(\/|$)/, /^@base-ui\/react(\/|$)/],
      output: {
        assetFileNames: (asset) =>
          (asset.names?.[0] ?? '').endsWith('.css') ? 'os.css' : 'assets/[name][extname]',
      },
    },
  },
});
