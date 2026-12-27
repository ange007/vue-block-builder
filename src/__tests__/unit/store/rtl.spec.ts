import { describe, test, expect, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

beforeEach(() => {
  setActivePinia(createPinia());
});

describe('usePageBuilderStore — RTL', () => {
  test('rtl is false by default', () => {
    const store = usePageBuilderStore();

    expect(store.rtl).toBe(false);
  });

  test('toggleRtl flips the flag', () => {
    const store = usePageBuilderStore();

    store.toggleRtl();
    expect(store.rtl).toBe(true);

    store.toggleRtl();
    expect(store.rtl).toBe(false);
  });

  test('setRtl(true) enables RTL', () => {
    const store = usePageBuilderStore();

    store.setRtl(true);
    expect(store.rtl).toBe(true);
  });

  test('setRtl(false) disables RTL', () => {
    const store = usePageBuilderStore();

    store.setRtl(true);
    store.setRtl(false);
    expect(store.rtl).toBe(false);
  });

  test('setRtl coerces truthy values', () => {
    const store = usePageBuilderStore();

    store.setRtl('yes' as any);
    expect(store.rtl).toBe(true);

    store.setRtl(0 as any);
    expect(store.rtl).toBe(false);
  });
});
