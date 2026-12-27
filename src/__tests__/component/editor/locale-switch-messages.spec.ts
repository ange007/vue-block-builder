// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { defineComponent, h } from 'vue';

import { PageBuilder } from '../../../index';
import ukMessages from '../../../locales/uk.json';
import { loadVue3Stack } from '../vue3Stack';

/**
 * A host that loads its locales lazily replaces a whole locale tree when the user switches language
 * (`setLocaleMessage`). The messages the editor merged into the host's i18n when it was created are
 * then gone for the new locale, and every schema label (tabs, field labels) falls back to English.
 */
const PAGE = () => [{ identifier: 'section', id: 's1', props: {}, data: {}, items: [] }];

let wrapper: ReturnType<typeof mount> | undefined;

afterEach(() => {
  wrapper?.unmount();
  wrapper = undefined;
});

async function mountEditorInEnglish() {
  const pinia = createPinia();

  setActivePinia(pinia);

  const stack = await loadVue3Stack(pinia);
  const i18n = (stack.plugins[1] as any).global;
  const Host = defineComponent({
    render: () => h(PageBuilder as any, { mode: 'edit', schema: PAGE(), pageKey: 'locale-switch-spec' })
  });

  wrapper = mount(Host, {
    attachTo: document.body,
    global: { plugins: stack.plugins, components: stack.components, mocks: stack.mocks } as any
  });
  await flushPromises();

  return i18n;
}

describe('editor messages after the host switches locale', () => {
  // Mounting the whole editor loads most of the library lazily; on a loaded machine that passes the default 5 s.
  it(
    'the schema labels are translated when the host replaces the new locale tree before switching',
    { timeout: 30000 },
    async () => {
      const i18n = await mountEditorInEnglish();
      const mainTab = ukMessages['page-builder'].elements.labels.Main;

      // What a lazy-loading host does: install the new locale's own tree (without the editor's keys),
      // then flip the locale.
      i18n.setLocaleMessage('uk', { 'host-only': { greeting: 'Привіт' } });
      i18n.locale = 'uk';
      await flushPromises();

      expect(i18n.t('page-builder.elements.labels.Main')).toBe(mainTab);
      expect(i18n.t('host-only.greeting')).toBe('Привіт');
    }
  );
});
