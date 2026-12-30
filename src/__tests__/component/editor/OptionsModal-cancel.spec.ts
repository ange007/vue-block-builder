// @vitest-environment jsdom
import { describe, test, expect, vi, beforeEach } from 'vitest';
import { nextTick } from 'vue';
import { shallowMount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

vi.mock('../../../composables/useUIAdapter', () => ({
  useUIAdapter: () => ({ components: { modal: { name: 'ModalStub', template: '<div />' } } })
}));

import OptionsModal from '../../../editor/OptionsModal.vue';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

const rootVar = (name: string) => document.documentElement.style.getPropertyValue(name);

describe('OptionsModal live preview edits', () => {
  let store: ReturnType<typeof usePageBuilderStore>;

  beforeEach(() => {
    setActivePinia(createPinia());
    document.documentElement.removeAttribute('style');
    store = usePageBuilderStore();
    store.setProfiles([
      { id: 'light', name: 'Light' },
      { id: 'dark', name: 'Dark' }
    ]);
    store.setBrandKit({ colors: ['#111111'], fonts: { heading: '', body: '' }, radius: 'md' });
  });

  async function openAndEdit() {
    const wrapper = shallowMount(OptionsModal, {
      props: { data: {} },
      global: { mocks: { $t: (key: string) => key, $i18n: { locale: 'en', availableLocales: ['en'] } } }
    });
    const vm = wrapper.vm as any;

    store.showOptionsModal();
    await nextTick();
    vm.currentData = {
      ...vm.currentData,
      brand: { color1: '#222222', 'font-heading': 'Serif', 'role-primary': '#333333' },
      profiles: { _activeProfileId: 'light', items: [{ id: 'light', name: 'Renamed' }] }
    };
    await nextTick();
    await nextTick();

    return wrapper;
  }

  async function close(): Promise<void> {
    store.hideOptionsModal();
    await nextTick();
    await nextTick();
  }

  test('closing without saving restores the profiles, the brand kit and the palettes', async () => {
    const before = JSON.parse(JSON.stringify([store.profiles, store.brandKit, store.profilePalettes]));
    const wrapper = await openAndEdit();

    expect(store.brandKit.colors).toEqual(['#222222']);
    await close();

    expect([store.profiles, store.brandKit, store.profilePalettes]).toEqual(before);
    expect(rootVar('--pb-brand-color-1')).toBe('#111111');
    expect(rootVar('--pb-brand-font-heading')).toBe('');
    wrapper.unmount();
  });

  test('saving keeps the edited profiles and brand kit', async () => {
    const wrapper = await openAndEdit();

    wrapper.findComponent({ name: 'ModalStub' }).vm.$emit('ok');
    await close();

    expect(store.profiles.map((p: any) => p.name)).toEqual(['Renamed']);
    expect(store.brandKit.colors).toEqual(['#222222']);
    expect(wrapper.emitted('update')).toHaveLength(1);
    wrapper.unmount();
  });
});
