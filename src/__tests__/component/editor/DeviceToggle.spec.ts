// @vitest-environment jsdom
import { describe, test, expect, beforeEach, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { setActivePinia, createPinia } from 'pinia';

const _testAdapter = {
  name: 'test',
  vueVersion: 2 as const,
  components: {
    button: 'button',
    buttonGroup: 'div',
    dropdown: 'div',
    dropdownItem: 'button',
    dropdownDivider: 'hr',
    card: 'div',
    cardBody: 'div',
    cardText: 'p',
    modal: 'div',
    tabs: 'div',
    tab: 'div',
    icon: 'span',
    link: 'a',
    tooltip: 'span',
    sidebar: 'div',
    row: 'div',
    col: 'div',
    container: 'div',
    avatar: 'div',
    badge: 'span',
    listGroup: 'ul',
    listGroupItem: 'li'
  }
};

vi.mock('../../../composables/useUIAdapter', () => ({
  useUIAdapter: () => _testAdapter,
  provideUIAdapter: () => {},
  useAdapterComponent: (key: string) => (_testAdapter.components as any)[key]
}));

import DeviceToggle from '../../../editor/DeviceToggle.vue';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

describe('DeviceToggle', () => {
  beforeEach(() => setActivePinia(createPinia()));

  test('renders 3 buttons (desktop/tablet/mobile)', () => {
    const w = mount(DeviceToggle);

    expect(w.findAll('button').length).toBe(3);
  });

  test('clicking Tablet sets store.activeDevice', async () => {
    const store = usePageBuilderStore();
    const w = mount(DeviceToggle);
    const buttons = w.findAll('button');

    await buttons.at(1)!.trigger('click');
    expect(store.activeDevice).toBe('tablet');
  });

  test('active button has aria-pressed=true', async () => {
    const store = usePageBuilderStore();

    store.setActiveDevice('mobile');
    const w = mount(DeviceToggle);
    const buttons = w.findAll('button');

    expect(buttons.at(2)!.attributes('aria-pressed')).toBe('true');
    expect(buttons.at(0)!.attributes('aria-pressed')).toBe('false');
  });
});
