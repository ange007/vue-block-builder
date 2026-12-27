import { describe, test, expect, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

describe('usePageBuilderStore — activeDevice', () => {
  beforeEach(() => setActivePinia(createPinia()));

  test('defaults to desktop', () => {
    const store = usePageBuilderStore();

    expect(store.activeDevice).toBe('desktop');
  });

  test('setActiveDevice updates state', () => {
    const store = usePageBuilderStore();

    store.setActiveDevice('tablet');
    expect(store.activeDevice).toBe('tablet');
    store.setActiveDevice('mobile');
    expect(store.activeDevice).toBe('mobile');
  });

  test('isDesktop / isTablet / isMobile getters', () => {
    const store = usePageBuilderStore();

    expect(store.isDesktop).toBe(true);
    store.setActiveDevice('tablet');
    expect(store.isTablet).toBe(true);
    expect(store.isDesktop).toBe(false);
  });
});
