import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import tsconfigPaths from 'vite-tsconfig-paths';
import { resolve } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

export const REPO_ROOT = resolve(__dirname, '../..');

export default defineConfig({
  plugins: [vue(), tsconfigPaths({ root: REPO_ROOT })],
  root: __dirname,
  resolve: {
    alias: {
      '~': resolve(REPO_ROOT, 'node_modules')
    }
  },
  css: { postcss: { plugins: [] } },
  server: {
    host: '0.0.0.0',
    port: 5174,
    strictPort: true
  }
});
