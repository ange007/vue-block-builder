import { describe, test, expect, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';
import Hero from '../../../sections/Hero';

describe('BaseElement edit-form device scoping', () => {
  beforeEach(() => setActivePinia(createPinia()));

  test('on Desktop returns all main-tab inputs (not filtered)', () => {
    const store = usePageBuilderStore();

    store.setActiveDevice('desktop');
    const h = new Hero(undefined, {});
    const opts = h.getEditOptions() as any[];

    // Desktop: return all inputs unchanged
    expect(opts).toBeDefined();
    expect(opts.length).toBeGreaterThan(0);
  });

  test('on Tablet — responsive-aware inputs get device-resolved value', () => {
    const store = usePageBuilderStore();

    store.setActiveDevice('tablet');
    const h = new Hero(undefined, {
      data: { main: { 'min-height': 400, responsive: { tablet: { 'min-height': 200 } } } }
    });
    const opts = h.getEditOptions() as any[];

    // Find any input with key 'min-height' anywhere in opts tree
    function findInput(tree: any[], key: string): any {
      for (const item of tree) {
        if (item.key === key) {
          return item;
        }

        if (item.inputs) {
          const r = findInput(item.inputs, key);

          if (r) {
            return r;
          }
        }

        if (Array.isArray(item.items)) {
          for (const tab of item.items) {
            const r = findInput(tab.inputs ?? [], key);

            if (r) {
              return r;
            }
          }
        }
      }

      return null;
    }

    const minH = findInput(opts, 'min-height');

    expect(minH).toBeDefined();
    expect(minH.value).toBe(200);
    expect(minH.responsiveOverride).toBe(true);
  });

  test('onInherit removes the tablet override', () => {
    const store = usePageBuilderStore();

    store.setActiveDevice('tablet');
    const h = new Hero(undefined, {
      data: { main: { 'min-height': 400, responsive: { tablet: { 'min-height': 200 } } } }
    });
    const opts = h.getEditOptions() as any[];

    function findInput(tree: any[], key: string): any {
      for (const item of tree) {
        if (item.key === key) {
          return item;
        }

        if (item.inputs) {
          const r = findInput(item.inputs, key);

          if (r) {
            return r;
          }
        }

        if (Array.isArray(item.items)) {
          for (const tab of item.items) {
            const r = findInput(tab.inputs ?? [], key);

            if (r) {
              return r;
            }
          }
        }
      }

      return null;
    }

    const minH = findInput(opts, 'min-height');

    expect(minH).toBeDefined();
    expect(minH.onInherit).toBeDefined();
    minH.onInherit();
    const main = h.getData('main') as any;

    expect(main?.responsive?.tablet?.['min-height']).toBeUndefined();
  });
});
