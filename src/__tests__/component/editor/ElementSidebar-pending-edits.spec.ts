// @vitest-environment jsdom
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { markRaw, ref } from 'vue';
import { shallowMount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { EditFormInputs } from 'vue-edit-form-inputs';

vi.mock('../../../composables/useUIAdapter', () => ({
  useUIAdapter: () => ({ components: { button: 'button', icon: 'i', sidebar: 'div' } })
}));
vi.mock('../../../composables/useViewport', () => ({ useViewport: () => ({ isWide: ref(true) }) }));

import ElementSidebar from '../../../editor/ElementSidebar.vue';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

function makeElement(identifier: string) {
  return markRaw({
    setData: vi.fn(),
    getAllData: () => ({ main: { text: 'old' }, additional: {} }),
    getMainData: () => ({ text: 'old' }),
    getAdditionalData: () => ({}),
    getEditOptions: () => [],
    isHaveOptions: () => true,
    getIdentifier: () => identifier,
    getMetaField: () => '',
    getTitle: () => identifier
  });
}

describe('ElementSidebar pending edits', () => {
  let store: ReturnType<typeof usePageBuilderStore>;

  beforeEach(() => {
    vi.useFakeTimers();
    setActivePinia(createPinia());
    store = usePageBuilderStore();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function select(id: string, element: ReturnType<typeof makeElement>): void {
    store.isSelected = true;
    store.selected = { id, element, vue: null } as any;
  }

  async function typeIntoFirstElement() {
    const first = makeElement('first');

    select('a', first);

    const wrapper = shallowMount(ElementSidebar, {
      global: { mocks: { $t: (key: string) => key, $i18n: { locale: 'en' } } }
    });

    store.showOptionsPanel();
    await vi.advanceTimersByTimeAsync(0);
    wrapper.findComponent(EditFormInputs).vm.$emit('update:modelValue', { main: { text: 'new' }, additional: {} });

    return { wrapper, first };
  }

  const saved = expect.objectContaining({ main: { text: 'new' } });

  test('an edit is saved to the element it was made on when the selection changes', async () => {
    const { wrapper, first } = await typeIntoFirstElement();
    const second = makeElement('second');

    select('b', second);
    await vi.advanceTimersByTimeAsync(1000);

    expect(first.setData).toHaveBeenCalledWith(saved);
    expect(second.setData).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  test('a pending edit is saved at once when the panel closes', async () => {
    const { wrapper, first } = await typeIntoFirstElement();

    store.hideOptionsPanel();
    await vi.advanceTimersByTimeAsync(0);

    expect(first.setData).toHaveBeenCalledWith(saved);
    wrapper.unmount();
  });

  test('a pending edit is not written onto the element that an undo rebuilt', async () => {
    const { wrapper } = await typeIntoFirstElement();
    const rebuilt = makeElement('first');

    select('a', rebuilt);
    await vi.advanceTimersByTimeAsync(1000);

    expect(rebuilt.setData).not.toHaveBeenCalled();
    wrapper.unmount();
  });
});
