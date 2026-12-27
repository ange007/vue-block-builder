import type { Pinia } from 'pinia';

/**
 * The production stack of the Vue 3 line, for specs that mount the editor: the REAL
 * bootstrap-vue-next and vue-i18n 9, plus whatever pinia the caller made.
 */
const load = (name: string): Promise<any> => import(/* @vite-ignore */ name);

export interface Vue3Stack {
  /** `global.plugins` for `mount()`: pinia, vue-i18n, bootstrap-vue-next's plugin. */
  plugins: unknown[];
  /** `global.components` for `mount()`: every bootstrap-vue-next component, by name. */
  components: Record<string, unknown>;
  /** The `global.mocks` that switch the suite's `$t` stand-in off, so vue-i18n answers. */
  mocks: Record<string, undefined>;
}

export async function loadVue3Stack(pinia: Pinia, messages: Record<string, unknown> = {}): Promise<Vue3Stack> {
  const { createI18n } = await load('vue-i18n');
  const bvn = await load('bootstrap-vue-next');

  // bootstrap-vue-next 1.x does not register its components on the app (createBootstrap only
  // installs the registries and the orchestrator): the host registers them, because the adapter
  // names them as strings ('BModal', 'BOffcanvas') and Vue resolves those at render time.
  const components = Object.fromEntries(
    Object.entries(bvn).filter(([name, value]) => /^B[A-Z]/.test(name) && value && typeof value === 'object')
  );

  return {
    plugins: [
      pinia,
      createI18n({ legacy: true, locale: 'en', fallbackLocale: 'en', messages: { en: messages } }),
      bvn.createBootstrap()
    ],
    components,
    // The global `$t` stand-in of the test setup must not hide vue-i18n here.
    mocks: { $t: undefined, $i18n: undefined }
  };
}
