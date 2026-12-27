// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

import '../../../entries/register-all';
import LayersPanel from '../../../editor/LayersPanel.vue';
import { SchemaElementList } from '../../../core/SchemaParser';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

/**
 * The multi-select bulk delete of the layers panel against the REAL store.
 *
 * The message is built with `t('page-builder.notice.removed-items', { count })`, and the library's
 * own translator is not installed here - the bundled fallback ignores the arguments and hands the
 * raw template back, so an unpatched template showed a literal "{count}" to the user.
 */
const structureWith = (...identifiers: string[]) => {
  const list = new SchemaElementList(null);

  list.parse(identifiers.map(identifier => ({ identifier })));

  return list;
};

const mountPanel = (pageStructure: SchemaElementList) => {
  const pinia = createPinia();

  setActivePinia(pinia);
  const store = usePageBuilderStore();

  store.layersPanel.isShow = true;

  const wrapper = mount(LayersPanel as any, {
    props: { pageStructure },
    global: { plugins: [pinia] }
  });

  return { wrapper, store };
};

const bulkDelete = async (wrapper: any) => {
  await wrapper.vm.$nextTick();
  await wrapper.find('.pb-layers-panel__bulk-action--danger').trigger('click');
};

describe('LayersPanel bulk delete — how many were removed', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('shows the number of removed items, not the {count} token', async () => {
    const structure = structureWith('hero', 'cta', 'about');
    const { wrapper, store } = mountPanel(structure);

    const elements = structure.list();

    expect(elements).toHaveLength(3);

    store.multiSelected = elements.slice(0, 2).map(element => ({ id: element.getId(), element }));

    await bulkDelete(wrapper);

    expect(store.notice).not.toBeNull();
    expect(store.notice!.message).toBe('Removed 2 items');
    expect(structure.list().map(el => el.getIdentifier())).toEqual(['about']);

    wrapper.unmount();
  });

  it('a bulk delete the permissions refuse shows no notice and removes nothing', async () => {
    const structure = structureWith('hero', 'cta');
    const { wrapper, store } = mountPanel(structure);

    store.setPermissions({ readonly: true });

    store.multiSelected = structure.list().map(element => ({ id: element.getId(), element }));

    await bulkDelete(wrapper);

    expect(store.notice).toBeNull();
    expect(structure.list().map(el => el.getIdentifier())).toEqual(['hero', 'cta']);

    wrapper.unmount();
  });
});
