// @vitest-environment jsdom
/**
 * The bootstrap-vue3 adapter's own wrappers render correctly on Vue 3.
 *
 * - Bv3Icon used the `h()` form `attrs: {...}`, which Vue 3 renders as the literal
 *   attribute attrs="[object Object]" and never sets aria-hidden.
 * - NativeCol passed its children as an array where Vue 3 wants a slot function
 *   ("Non-function value encountered for default slot").
 */
import { describe, it, expect } from 'vitest';
import { h } from 'vue';
import { mount } from '@vue/test-utils';
import { createBootstrapVue3Adapter, createNativeAdapter } from '../../adapters';
import { createTailwindVue3Adapter } from '../../adapters/vue3/tailwind-vue3';

describe('bootstrap-vue3 adapter wrappers on Vue 3', () => {
  const adapter: any = createBootstrapVue3Adapter();
  const components = adapter.components ?? adapter;

  it('the icon is aria-hidden and carries no attrs="[object Object]"', () => {
    const w = mount(components.icon, { props: { icon: 'trash' } });
    const i = w.find('i');

    expect(i.attributes('aria-hidden')).toBe('true');
    expect(i.attributes('attrs')).toBeUndefined();
    expect(i.classes()).toEqual(expect.arrayContaining(['bi', 'bi-trash']));
  });

  it('the column passes its default slot as a function (no Vue warning, content rendered)', () => {
    const warnings: string[] = [];
    const w = mount(components.col, {
      props: { cols: 6 },
      slots: { default: () => h('span', { class: 'inner' }, 'x') },
      global: {
        config: {
          warnHandler: (msg: string) => {
            warnings.push(msg);
          }
        },
        components: { BCol: { template: '<div class="b-col"><slot /></div>' } }
      }
    });

    expect(w.find('.inner').exists()).toBe(true);
    expect(warnings.filter(m => m.includes('Non-function value'))).toEqual([]);
  });
});

/**
 * Sections give every column a spacing class (`<ui.col :cols="4" class="pb-mb-4">`). The adapters built their
 * classes as `{ class: [...], ...attrs }`, so the caller's `class` replaced the `pb-col-md-N` / `pb-col-12` pair and
 * the grid collapsed: a `columns: 3` section rendered plain `col` cells (one equal-width row) instead of thirds.
 */
describe.each([
  ['bootstrap-vue3', () => createBootstrapVue3Adapter(), { BCol: { template: '<div class="b-col"><slot /></div>' } }],
  ['native', () => createNativeAdapter(), {}],
  ['tailwind-vue3', () => createTailwindVue3Adapter(), {}]
])('the %s column with a caller class', (_name, create, globalComponents) => {
  it('keeps the width classes of its cols and adds the caller class', () => {
    const col = (create() as any).components.col;
    const w = mount(col, {
      props: { cols: 4 },
      attrs: { class: 'pb-mb-4' },
      slots: { default: () => h('span', 'x') },
      global: { components: globalComponents as any }
    });

    expect(w.classes()).toEqual(expect.arrayContaining(['pb-col-md-4', 'pb-col-12', 'pb-mb-4']));
  });
});
