// @vitest-environment jsdom
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { h } from 'vue';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia, type Pinia } from 'pinia';

vi.mock('../../composables/useUIAdapter', () => ({ useUIAdapter: () => ({ components: {} }) }));

import PbElement from '../../components/PbElement.vue';
import { usePageBuilderStore } from '../../store/usePageBuilderStore';

describe('PbElement keyboard access', () => {
  let store: ReturnType<typeof usePageBuilderStore>;

  let pinia: Pinia;

  beforeEach(() => {
    pinia = createPinia();
    setActivePinia(pinia);
    store = usePageBuilderStore();
    store.setEditorMode(true);
  });

  const render = () =>
    mount(PbElement, {
      global: { plugins: [pinia] },
      props: { id: 'a', element: { canBeSelected: () => true, getData: () => ({}) } },
      slots: { default: () => h('p', 'text') }
    });

  test.each(['Enter', ' '])('the %j key selects a focused element in the editor', async key => {
    const wrapper = render();

    expect(wrapper.attributes('tabindex')).toBe('0');
    await wrapper.trigger('keydown', { key });

    expect(store.selected.id).toBe('a');
  });

  test('a key pressed inside the element does not select it', async () => {
    const wrapper = render();

    await wrapper.find('p').trigger('keydown', { key: 'Enter' });

    expect(store.selected.id).toBeFalsy();
  });

  test('preview mode puts no element in the tab order', () => {
    store.setPreviewMode(true);

    expect(render().attributes('tabindex')).toBeUndefined();
  });

  test('the published render puts no element in the tab order', () => {
    store.setEditorMode(false);

    expect(render().html()).toBe('<p>text</p>');
  });
});
