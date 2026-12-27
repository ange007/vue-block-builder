// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { PageBuilder } from '../../../index';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';
import { loadVue3Stack } from '../vue3Stack';

/**
 * `<PageBuilder mode="edit">` on the Vue 3 line with the production stack: the REAL
 * bootstrap-vue-next (the default adapter's components), the REAL vue-i18n 9 (no `$t` mock) and
 * pinia 4 - what host apps run.
 *
 * It catches what no other spec could: a template entry drawn as `[object Promise]`, a tree the
 * draggable left empty, a component the adapter names that bootstrap-vue-next does not have.
 */
const stories = JSON.parse(readFileSync(resolve(__dirname, '../../../../fixtures/stories.json'), 'utf-8'));

let wrapper: ReturnType<typeof mount> | undefined;

const mountEditor = async () => {
  const pinia = createPinia();

  setActivePinia(pinia);

  const stack = await loadVue3Stack(pinia);

  wrapper = mount(PageBuilder as any, {
    props: { mode: 'edit', schema: stories, pageKey: 'vue3-mount-spec' },
    attachTo: document.body,
    global: { plugins: stack.plugins, components: stack.components, mocks: stack.mocks } as any
  });
  await flushPromises();
  await flushPromises();

  return wrapper;
};

describe('<PageBuilder mode="edit"> on Vue 3 (real bootstrap-vue-next, vue-i18n 9, pinia 4)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    wrapper?.unmount();
    wrapper = undefined;
    document.body.innerHTML = '';
  });

  // The first mount loads bootstrap-vue-next, vue-i18n and every async template through Vite.
  const FIRST_MOUNT_TIMEOUT = 30000;

  it(
    'renders the editor chrome and the page content, with no [object Promise]',
    async () => {
      const w = await mountEditor();

      expect(w.find('[class*="pb-"]').exists()).toBe(true);
      // The page's own content is drawn by the real adapter templates.
      await vi.waitFor(() => expect(document.body.innerHTML).toContain('Join thousands using our platform.'), {
        timeout: 10000
      });
      await vi.waitFor(() => expect(document.body.innerHTML).toContain('My Hero Title'), { timeout: 10000 });
      expect(document.body.innerHTML).not.toContain('[object Promise]');
    },
    FIRST_MOUNT_TIMEOUT
  );

  it(
    'draws one layers-tree node per page section',
    async () => {
      await mountEditor();

      usePageBuilderStore().layersPanel.isShow = true;
      await vi.waitFor(
        () =>
          expect(document.body.querySelectorAll('.pb-layers-panel__tree > .pb-layer-node').length).toBe(stories.length),
        { timeout: 10000 }
      );
    },
    FIRST_MOUNT_TIMEOUT
  );

  it(
    'translates through the real vue-i18n: only the known keys are missing',
    async () => {
      const missing = new Set<string>();
      const spy = vi.spyOn(console, 'warn').mockImplementation((...args: unknown[]) => {
        const match = typeof args[0] === 'string' ? args[0].match(/^\[intlify\] Not found '([^']+)' key/) : null;

        if (match) {
          missing.add(match[1]);
        }
      });

      try {
        const w = await mountEditor();

        usePageBuilderStore().layersPanel.isShow = true;
        await vi.waitFor(() => expect(document.body.querySelector('.pb-layer-node')).not.toBeNull(), {
          timeout: 10000
        });

        // No translation key may be missing on the real vue-i18n (LayerNode used to ask for a key
        // that did not exist; its `|| 'Insert'` fallback never ran because vue-i18n returns the key).
        expect([...missing].sort()).toEqual([]);
        expect(w.text().length).toBeGreaterThan(0);
      } finally {
        spy.mockRestore();
      }
    },
    FIRST_MOUNT_TIMEOUT
  );
});
