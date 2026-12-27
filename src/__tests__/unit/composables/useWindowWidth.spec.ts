// @vitest-environment jsdom
import { describe, test, expect, vi } from 'vitest';
import { defineComponent } from 'vue';
import { mount } from '@vue/test-utils';
import { useWindowWidth } from '../../../composables/useWindowWidth';

function mountComponent() {
  const Comp = defineComponent({
    setup() {
      return useWindowWidth();
    },
    template: '<div />'
  });

  return mount(Comp);
}

describe('useWindowWidth', () => {
  test('returns current window.innerWidth on mount', () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1440 });
    const w = mountComponent();

    expect((w.vm as any).width).toBe(1440);
    w.unmount();
  });

  test('updates width on window resize event', () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 768 });
    const w = mountComponent();

    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1024 });
    window.dispatchEvent(new Event('resize'));
    expect((w.vm as any).width).toBe(1024);
    w.unmount();
  });

  test('removes resize listener on unmount', () => {
    const removeSpy = vi.spyOn(window, 'removeEventListener');
    const w = mountComponent();

    w.unmount();
    expect(removeSpy).toHaveBeenCalledWith('resize', expect.any(Function));
    removeSpy.mockRestore();
  });
});
