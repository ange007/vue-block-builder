// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

import InsertModal from '../../editor/InsertModal.vue';
import ElementSidebar from '../../editor/ElementSidebar.vue';
import pbMessages from '../../locales';
import { usePageBuilderStore } from '../../store/usePageBuilderStore';
import { PB_ADAPTER_KEY } from '../../adapters/base/UIAdapter';
import type { UIAdapter } from '../../adapters/base/UIAdapter';
import { createBootstrapVue3Adapter } from '../../adapters/vue3/bootstrap-vue3';
import { createNativeAdapter } from '../../adapters/base/native';
import { loadVue3Stack } from './vue3Stack';

/**
 * Adapter conformance: the editor's own overlays, mounted with each adapter of the
 * supported list, on the Vue 3 line with the REAL bootstrap-vue-next, vue-i18n 9 and pinia 4.
 *
 * The contract is typed in `adapters/base/UIAdapter.ts` (PbModalContract, PbSidebarContract); this
 * spec is its runtime half:
 *   - the modal is in the DOM and visible when `insertModal.isShow` is set (it is not before);
 *   - the element that holds it has `role="dialog"`;
 *   - Escape closes it (the store flag goes back to false);
 *   - the options sidebar (drawer mode) is in the DOM and visible when the panel is open.
 *
 * `bootstrap-vue3` is the one adapter production runs: it is REQUIRED to pass. `native` is the
 * minimum the other specs and the playground run on. The experimental `tailwind-vue3` adapter is not
 * covered: it names BSidebar and BIcon, which bootstrap-vue-next 1.x does not have, so it cannot pass
 * until it is verified against the contract (see PbAdapterSupport in adapters/base/UIAdapter.ts).
 */
interface AdapterCase {
  name: string;
  create: () => UIAdapter;
}

const CONFORMANCE_ADAPTERS: AdapterCase[] = [
  { name: 'bootstrap-vue3', create: createBootstrapVue3Adapter },
  { name: 'native', create: createNativeAdapter }
];

const MOUNT_TIMEOUT = 30000;
const WAIT = { timeout: 10000 };

/** In the document and not hidden by an inline `display: none` on itself or an ancestor. */
const isVisible = (el: Element | null): boolean => {
  if (!el || !el.isConnected) {
    return false;
  }

  for (let node: Element | null = el; node; node = node.parentElement) {
    if ((node as HTMLElement).style?.display === 'none' || (node as HTMLElement).hidden) {
      return false;
    }
  }

  return true;
};

let wrapper: ReturnType<typeof mount> | undefined;

const mountWith = async (component: unknown, adapter: UIAdapter) => {
  const pinia = createPinia();

  setActivePinia(pinia);

  const stack = await loadVue3Stack(pinia, pbMessages.en as Record<string, unknown>);

  wrapper = mount(component as any, {
    attachTo: document.body,
    global: {
      plugins: stack.plugins,
      components: stack.components,
      mocks: stack.mocks,
      provide: { [PB_ADAPTER_KEY as symbol]: adapter }
    } as any
  });
  await flushPromises();

  return usePageBuilderStore();
};

const findDialog = () => document.body.querySelector('[role="dialog"]');

const defineConformance = (adapterCase: AdapterCase) => {
  describe(adapterCase.name, () => {
    beforeEach(() => {
      window.localStorage.clear();
      // The options sidebar only goes through the adapter in drawer mode (narrow viewport).
      window.innerWidth = 800;
    });

    afterEach(() => {
      wrapper?.unmount();
      wrapper = undefined;
      document.body.innerHTML = '';
    });

    it(
      'InsertModal is in the DOM and visible when isShow is set, and not before',
      async () => {
        const store = await mountWith(InsertModal, adapterCase.create());

        expect(isVisible(document.body.querySelector('.pb-insert-toolbar'))).toBe(false);

        store.insertModal.isShow = true;

        await vi.waitFor(() => expect(isVisible(document.body.querySelector('.pb-insert-toolbar'))).toBe(true), WAIT);
      },
      MOUNT_TIMEOUT
    );

    it(
      'the modal element has role="dialog"',
      async () => {
        const store = await mountWith(InsertModal, adapterCase.create());

        store.insertModal.isShow = true;
        await vi.waitFor(() => expect(findDialog()).not.toBeNull(), WAIT);

        expect(findDialog()!.contains(document.body.querySelector('.pb-insert-toolbar'))).toBe(true);
      },
      MOUNT_TIMEOUT
    );

    it(
      'Escape closes the modal (the store flag goes back to false)',
      async () => {
        const store = await mountWith(InsertModal, adapterCase.create());

        store.insertModal.isShow = true;
        await vi.waitFor(() => expect(findDialog()).not.toBeNull(), WAIT);

        findDialog()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));

        await vi.waitFor(() => expect(store.insertModal.isShow).toBe(false), WAIT);
      },
      MOUNT_TIMEOUT
    );

    it(
      'ElementSidebar is visible when the options panel is open, and not before (drawer mode)',
      async () => {
        const store = await mountWith(ElementSidebar, adapterCase.create());

        store.setLayoutMode('drawer');
        await flushPromises();

        expect(isVisible(document.body.querySelector('.pb-sidebar__body'))).toBe(false);

        store.showOptionsPanel();

        await vi.waitFor(() => expect(isVisible(document.body.querySelector('.pb-sidebar__body'))).toBe(true), WAIT);
      },
      MOUNT_TIMEOUT
    );
  });
};

describe('adapter conformance', () => {
  CONFORMANCE_ADAPTERS.forEach(defineConformance);
});
