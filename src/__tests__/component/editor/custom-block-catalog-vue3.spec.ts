// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

import { PageBuilder } from '../../../index';
import InsertModal from '../../../editor/InsertModal.vue';
import { loadVue3Stack } from '../vue3Stack';
import '../../unit/public-api/example/promoBanner';

/**
 * The editor on the production stack with a custom block and `allowed-blocks` / `hidden-blocks`:
 * the insert modal shows the custom block, and only what the host's lists let through.
 */
let wrapper: ReturnType<typeof mount> | undefined;

const mountEditor = async (props: Record<string, unknown>) => {
  const pinia = createPinia();

  setActivePinia(pinia);

  const stack = await loadVue3Stack(pinia);

  wrapper = mount(PageBuilder as any, {
    props: { mode: 'edit', schema: [], pageKey: 'catalog-spec', ...props },
    attachTo: document.body,
    global: { plugins: stack.plugins, components: stack.components, mocks: stack.mocks } as any
  });
  await flushPromises();
};

const offered = (): string[] => {
  const modal = wrapper!.findComponent(InsertModal as any);

  expect(modal.exists()).toBe(true);

  // The live modal's own catalog filter (what the editor provided from its props), applied by its real getTabs().
  const ctx = {
    pageBuilderStore: { insertModal: { types: ['sections'], atRoot: true } },
    catalog: (modal.vm as any).catalog,
    isOffered: (cls: any) => (modal.vm as any).catalog(cls.getIdentifier()),
    t: (key: string) => key
  };

  return (InsertModal as any).methods.getTabs
    .call(ctx)
    .flatMap((tab: any) => tab.items.map((cls: any) => cls.getIdentifier()));
};

describe('<PageBuilder mode="edit"> insert catalog on Vue 3', () => {
  beforeEach(() => window.localStorage.clear());

  afterEach(() => {
    wrapper?.unmount();
    wrapper = undefined;
    document.body.innerHTML = '';
  });

  it('offers the custom block and the built-ins by default', async () => {
    await mountEditor({});
    expect(offered()).toEqual(expect.arrayContaining(['promo-banner', 'hero', 'cta']));
  }, 30000);

  it('allowed-blocks limits the catalog to the listed blocks', async () => {
    await mountEditor({ allowedBlocks: ['promo-banner'] });
    expect(offered()).toEqual(['promo-banner']);
  }, 30000);

  it("the insert modal opens on its first tab with that tab's blocks shown", async () => {
    await mountEditor({});

    const modal = wrapper!.findComponent(InsertModal as any);

    (modal.vm as any).pageBuilderStore.showAddModal(['sections'], { atRoot: true });
    await flushPromises();

    // The pane's own `active` class arrives with its transition, which jsdom does not run; the tab link is the state.
    await vi.waitFor(() => {
      const links = [...document.body.querySelectorAll('.pb-insert-tabs .nav-link')];
      const pane = document.body.querySelector('.pb-insert-tabs .tab-pane');

      expect(links.length).toBeGreaterThan(0);
      expect(links[0].classList.contains('active')).toBe(true);
      expect(pane?.querySelectorAll('.pb-insert-grid__item').length).toBeGreaterThan(0);
    });
  }, 30000);

  it('hidden-blocks removes one block and keeps the others', async () => {
    await mountEditor({ hiddenBlocks: ['hero'] });

    const ids = offered();

    expect(ids).not.toContain('hero');
    expect(ids).toEqual(expect.arrayContaining(['promo-banner', 'cta']));
  }, 30000);
});
