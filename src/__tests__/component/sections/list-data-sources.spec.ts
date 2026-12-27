// @vitest-environment jsdom
import { describe, test, expect, vi, afterEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

import Render from '../../../views/Render.vue';

const respond = (body: unknown) =>
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ ok: true, status: 200, statusText: 'OK', json: () => Promise.resolve(body) })
  );

function mountSection(adapter: string, identifier: string, dataSource: Record<string, unknown>) {
  const pinia = createPinia();

  setActivePinia(pinia);

  return mount(Render, {
    global: { plugins: [pinia], mocks: { $i18n: { locale: 'en', fallbackLocale: 'en' } } },
    props: { adapter, schema: [{ identifier, data: { main: {}, 'data-source': dataSource }, items: [] }] }
  } as any);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

// One behaviour per section and per render set: the rows the endpoint returned are drawn.
describe.each(['native', 'bootstrap-vue3', 'tailwind-vue3'])(
  'a list section fed by a data source, %s render',
  adapter => {
    test('Statistics draws one stat per row, with the value and label of the row', async () => {
      respond({
        data: [
          { value: '12k', label: 'Visitors' },
          { value: '98%', label: 'Happy' }
        ]
      });
      const page = mountSection(adapter, 'statistics', { url: '/api/stats', path: 'data' });

      await vi.waitFor(() => expect(page.findAll('[data-countup]')).toHaveLength(2));
      expect(page.text()).toContain('12k');
      expect(page.text()).toContain('Visitors');
      expect(page.text()).toContain('98%');
    });

    test('Steps draws one step per row, with its title', async () => {
      respond({ data: [{ title: 'Sign up' }, { title: 'Pay' }, { title: 'Receive' }] });
      const page = mountSection(adapter, 'steps', { url: '/api/steps', path: 'data' });

      await vi.waitFor(() => expect(page.text()).toContain('Receive'));
      expect(page.text()).toContain('Sign up');
      expect(page.text()).toContain('Pay');
    });

    test('Testimonial draws one quote per row, with its author', async () => {
      respond({
        data: [
          { quote: 'Great.', author: 'Alice' },
          { quote: 'Fine.', author: 'Bob' }
        ]
      });
      const page = mountSection(adapter, 'testimonial', { url: '/api/reviews', path: 'data' });

      await vi.waitFor(() => expect(page.text()).toContain('Bob'));
      expect(page.text()).toContain('Alice');
      expect(page.text()).toContain('Great.');
    });

    test('Testimonial maps the fields of the endpoint to the item fields', async () => {
      respond({
        data: [{ text: 'Mapped quote', name: 'Mapped Author' }]
      });
      const page = mountSection(adapter, 'testimonial', {
        url: '/api/reviews',
        path: 'data',
        mapping: [
          { from: 'text', to: 'quote' },
          { from: 'name', to: 'author' }
        ]
      });

      await vi.waitFor(() => expect(page.text()).toContain('Mapped Author'));
      expect(page.text()).toContain('Mapped quote');
    });
  }
);

describe.each(['native', 'bootstrap-vue3', 'tailwind-vue3'])(
  'a section that takes one object from a data source, %s render',
  adapter => {
    test('Contacts maps the fields of the endpoint to its settings in the browser', async () => {
      respond({ data: { tel: '+44 20 7946 0000', mail: 'uk@acme.test' } });
      const page = mountSection(adapter, 'contacts', {
        url: '/api/contacts',
        path: 'data',
        mapping: [
          { from: 'tel', to: 'phone' },
          { from: 'mail', to: 'email' }
        ]
      });

      await vi.waitFor(() => expect(page.text()).toContain('+44 20 7946 0000'));
      expect(page.text()).toContain('uk@acme.test');
    });
  }
);

describe('a list section in the editor', () => {
  test('does not fetch its data source', async () => {
    const { usePageBuilderStore } = await import('../../../store/usePageBuilderStore');
    const pinia = createPinia();

    setActivePinia(pinia);
    usePageBuilderStore().setEditorMode(true);
    respond({ data: [{ title: 'Never' }] });
    const fetchSpy = globalThis.fetch as any;

    const page = mount(Render, {
      global: { plugins: [pinia], mocks: { $i18n: { locale: 'en', fallbackLocale: 'en' } } },
      props: {
        adapter: 'native',
        schema: ['statistics', 'steps', 'testimonial'].map(identifier => ({
          identifier,
          data: { main: {}, 'data-source': { url: '/api/x', path: 'data' } },
          items: []
        }))
      }
    } as any);

    // The sections are drawn (their templates load lazily) and mounted; only then does a fetch have happened or not.
    await vi.waitFor(() => expect(page.findAll('section')).toHaveLength(3));
    await flushPromises();

    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
