// @vitest-environment jsdom
import { describe, it, expect, beforeEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia } from 'pinia';
import { defineComponent, h } from 'vue';

import PageBuilder from '../../Index.vue';
import { resolveDefaultAdapter, clearAdapterRegistry, getAdapter } from '../../adapters/registry';
import { useUIAdapter } from '../../composables/useUIAdapter';

/** With no `:adapter`, the builder uses the bootstrap-vue3 (bootstrap-vue-next) adapter. */
const expected = 'bootstrap-vue3';

describe('the default adapter', () => {
  beforeEach(() => clearAdapterRegistry());

  it('resolveDefaultAdapter()', () => {
    expect(resolveDefaultAdapter().name).toBe(expected);
  });

  it('<PageBuilder> without :adapter defaults to it', () => {
    const prop: any = (PageBuilder as any).props.adapter;

    expect(prop.default().name).toBe(expected);
  });

  it('<PageBuilder> without :adapter selects it as the active adapter', () => {
    mount(PageBuilder as any, { props: { mode: 'render', schema: [] }, global: { plugins: [createPinia()] } });

    expect(getAdapter()?.name).toBe(expected);
  });

  it('useUIAdapter() last resort is the default', () => {
    let name = '';

    mount(
      defineComponent({
        setup() {
          name = useUIAdapter().name;

          return () => h('div');
        }
      }) as any
    );

    expect(name).toBe(expected);
  });
});
