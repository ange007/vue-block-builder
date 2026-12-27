import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { resolve } from 'path';

/**
 * The library build: `vite build --config vite.config.lib.ts`. Vue 3 only.
 *
 * The templates are compiled to render functions at build time. Everything a host already has
 * (Vue, Pinia, the edit-form inputs, the draggable and code-editor packages) stays external, so the
 * host's single copy is the one used. lodash is NOT external: it is imported from `lodash-es` and
 * bundled, so only the functions the builder calls ship (a few KB) and the package needs no lodash.
 *
 * File names: an ES module is `.mjs` and CommonJS `.cjs` - the chunks too - so Node loads either one
 * the way the `exports` map says (the package is `"type": "module"`, so a plain `.js` is ESM).
 */
export default defineConfig({
  plugins: [vue()],

  esbuild: {
    pure: ['console.log', 'console.debug', 'console.info']
  },

  css: {
    postcss: { plugins: [] }
  },

  build: {
    outDir: 'dist',
    emptyOutDir: true,

    lib: {
      entry: {
        'page-builder': resolve(__dirname, 'src/index.ts'),
        editor: resolve(__dirname, 'src/entries/editor.ts'),
        renderer: resolve(__dirname, 'src/entries/renderer.ts'),
        'register-all': resolve(__dirname, 'src/entries/register-all.ts'),
        'adapters/bootstrap-vue3': resolve(__dirname, 'src/adapters/vue3/bootstrap-vue3.ts'),
        'adapters/native': resolve(__dirname, 'src/adapters/base/native.ts')
      }
    },

    cssCodeSplit: false,

    rollupOptions: {
      external: [
        /^vue($|\/)/,
        'pinia',
        'uuid',
        'vuedraggable',
        'sortablejs',
        'vue-codemirror',
        /^vue-edit-form-inputs($|\/)/
      ],

      // One output per format, so each names its own files: the entries at the top, the chunks
      // they share or load lazily (one per template) in chunks/.
      output: (['es', 'cjs'] as const).map(format => {
        const ext = format === 'es' ? 'mjs' : 'cjs';

        return {
          format,
          exports: 'named' as const,
          entryFileNames: `[name].${ext}`,
          chunkFileNames: `chunks/[name]-[hash].${ext}`,
          assetFileNames: (assetInfo: { name?: string }) => {
            if (assetInfo.name?.endsWith('.css')) {
              return 'style.css';
            }

            return 'assets/[name][extname]';
          }
        };
      })
    }
  }
});
