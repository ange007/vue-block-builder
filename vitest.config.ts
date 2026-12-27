import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';
import tsconfigPaths from 'vite-tsconfig-paths';
import path from 'path';

/**
 * The test suite - `npm test`. Vue 3 only.
 */
export default defineConfig({
  plugins: [
    vue(),
    // Scoped to this project: a root above it makes the plugin walk every directory up there for
    // tsconfig.json files (WSL-mounted drives included) and the run hangs.
    tsconfigPaths({ root: __dirname })
  ],
  resolve: {
    alias: [
      // Vue 3's FULL build, not the runtime-only one.
      //
      // The stubs the specs mount as CHILDREN carry a `template`, and a child's template is
      // compiled by Vue itself - @vue/test-utils 2 does not compile it. With the
      // runtime-only build there is no compiler, and the child rendered as nothing.
      { find: /^vue$/, replacement: path.resolve(__dirname, 'node_modules/vue/dist/vue.esm-bundler.js') },
      // @vue/test-utils imports the renderer as an optional peer, and Vite does not find
      // it from the inlined module: point at the package by path.
      { find: /^@vue\/server-renderer$/, replacement: path.resolve(__dirname, 'node_modules/@vue/server-renderer') },
      // The ESM build, not the package root.
      //
      // The package root resolves to the CommonJS build under the `node` condition - and a
      // CommonJS dependency resolves `vue` by NODE's walk-up, not through the alias above, so
      // it would get a second copy of Vue ("Vue.createApp is not a function" or a store
      // invisible to the component). The ESM build's `import` of Vue goes through Vite, and
      // the alias applies.
      {
        find: /^@vue\/test-utils$/,
        replacement: path.resolve(__dirname, 'node_modules/@vue/test-utils/dist/vue-test-utils.esm-bundler.mjs')
      }
    ],
    dedupe: ['vue', 'pinia']
  },
  css: { postcss: { plugins: [] } },
  test: {
    globals: true,
    environment: 'node',
    include: ['./src/**/*.spec.ts', './src/**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/dist/**'],
    alias: {
      '~': path.resolve(__dirname, 'node_modules')
    },
    setupFiles: ['./src/__tests__/setup.ts'],
    deps: {
      // These bind to the Vue next to them (or import `vue` themselves), so Vite has to
      // process them for the `vue` alias to apply - an externalised module resolves `vue`
      // by Node's walk-up and would get a second copy.
      inline: [
        '@vue/test-utils',
        'vuedraggable',
        'vue-codemirror',
        'pinia',
        'vue-edit-form-inputs',
        // The real bootstrap-vue-next and vue-i18n 9 the production apps run.
        'bootstrap-vue-next',
        'vue-i18n',
        /node_modules\/(reka-ui|@vueuse|@floating-ui|focus-trap|@intlify)\//,
        'vue'
      ]
    }
  }
});
