// @vitest-environment jsdom
import { describe, test, expect, vi, afterEach } from 'vitest';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

import Render from '../../../views/Render.vue';

const tariffs = {
  status: 'ok',
  data: [
    { title: 'Free', price: 'Free', popular: false },
    { title: 'Start', price: '49', popular: true }
  ]
};

function mountPage() {
  const pinia = createPinia();

  setActivePinia(pinia);

  return mount(Render, {
    global: { plugins: [pinia], mocks: { $i18n: { locale: 'en', fallbackLocale: 'en' } } },
    props: {
      adapter: 'bootstrap-vue3',
      schema: [
        {
          identifier: 'price',
          data: { main: { title: 'Pricing', columns: 2 }, 'data-source': { url: '/api/tariffs', path: 'data' } },
          items: []
        }
      ]
    }
  } as any);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('a Price section fed by a data source, inside the renderer', () => {
  test('lists one card per row the endpoint returned, also when its template is already loaded', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, status: 200, statusText: 'OK', json: () => Promise.resolve(tariffs) })
    );

    // First page view loads the lazy section/card templates; the second one draws them in the same tick as the
    // renderer's own mount, which is what a visitor gets on every later navigation.
    const first = mountPage();

    await vi.waitFor(() => expect(first.findAll('.pb-price-card')).toHaveLength(2));
    first.unmount();

    const second = mountPage();

    await vi.waitFor(() => expect(second.findAll('.pb-price-card')).toHaveLength(2));
  });
});
