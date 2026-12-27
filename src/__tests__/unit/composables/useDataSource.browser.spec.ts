// @vitest-environment jsdom
// The browser half of the data-source hand-over; backend-hooks-data-source.spec.ts covers the server half.
import { test, expect, vi, beforeEach, afterEach } from 'vitest';
import { defineComponent, h, provide, reactive } from 'vue';
import { mount, flushPromises } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';

import { useDataSource, CACHE_KEY } from '../../../composables/useDataSource';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

const URL = 'https://api.test/tariffs';

let pinia: ReturnType<typeof createPinia>;

beforeEach(() => {
  pinia = createPinia();
  setActivePinia(pinia);
  usePageBuilderStore().setEditorMode(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const section = (rendered: string[][]) => {
  const rows: string[] = [];
  const element = {
    getDataSourceConfig: () => ({ mode: 'items', childIdentifier: 'price-item', sample: {}, description: '' }),
    getData: (key: string) => ({ 'data-source.url': URL, 'data-source.path': 'data' })[key],
    getItems: () => ({
      list: () => [],
      clear: () => rows.splice(0),
      addByName: (_name: string, item: { data: { main: { title: string } } }) => rows.push(item.data.main.title)
    })
  };

  return defineComponent({
    setup() {
      useDataSource(element as any);

      return () => {
        rendered.push([...rows]);

        return h(
          'ul',
          rows.map(title => h('li', title))
        );
      };
    }
  });
};

test('the first render in the browser holds the rows the server fetched, and nothing is fetched again', async () => {
  const fetchSpy = vi.fn();

  vi.stubGlobal('fetch', fetchSpy);
  const carried = new Map<string, unknown>([[`${URL}#data`, [{ title: 'Free' }, { title: 'Pro' }]]]);
  const rendered: string[][] = [];
  const Section = section(rendered);

  mount(
    defineComponent({
      setup() {
        provide(CACHE_KEY, {
          get: (k: string) => carried.get(k),
          set: (k: string, v: unknown) => carried.set(k, v),
          delete: (k: string) => carried.delete(k)
        });

        return () => h(Section);
      }
    }),
    { global: { plugins: [pinia] } }
  );
  await flushPromises();

  expect(rendered[0]).toEqual(['Free', 'Pro']);
  expect(fetchSpy).not.toHaveBeenCalled();
  // Taken once: the next visit to the page fetches fresh data.
  expect(carried.size).toBe(0);
});

// A host that replaces the page schema leaves the section mounted with a new  prop.

const makeElement = (url: string, rows: string[], urlSource?: { url: string }) => ({
  getDataSourceConfig: () => ({ mode: 'items', childIdentifier: 'price-item', sample: {}, description: '' }),
  getData: (key: string) => ({ 'data-source.url': urlSource ? urlSource.url : url, 'data-source.path': 'data' })[key],
  getItems: () => ({
    list: () => [],
    clear: () => rows.splice(0),
    addByName: (_name: string, item: { data: { main: { title: string } } }) => rows.push(item.data.main.title)
  })
});

const mountReplaceable = (first: unknown) =>
  mount(
    defineComponent({
      props: { element: { type: Object, required: true } },
      setup(props) {
        useDataSource(() => props.element as any);

        return () => h('div');
      }
    }),
    { props: { element: first as Record<string, unknown> }, global: { plugins: [pinia] } }
  );

const deferredFetch = () => {
  const pending = new Map<string, (rows: { title: string }[]) => void>();
  const spy = vi.fn(
    (url: string) =>
      new Promise(resolve => {
        pending.set(url, rows => resolve({ ok: true, json: () => Promise.resolve({ data: rows }) }));
      })
  );

  vi.stubGlobal('fetch', spy);

  return { spy, answer: (url: string, rows: { title: string }[]) => pending.get(url)!(rows) };
};

test('a section whose element prop is replaced fetches the rows into the new element', async () => {
  const { spy, answer } = deferredFetch();
  const rowsA: string[] = [];
  const rowsB: string[] = [];
  const wrapper = mountReplaceable(makeElement('https://api.test/a', rowsA));

  await flushPromises();
  answer('https://api.test/a', [{ title: 'A1' }]);
  await flushPromises();

  await wrapper.setProps({ element: makeElement('https://api.test/b', rowsB) });
  await flushPromises();
  answer('https://api.test/b', [{ title: 'B1' }, { title: 'B2' }]);
  await flushPromises();

  expect(spy).toHaveBeenCalledWith('https://api.test/b', expect.anything());
  expect(rowsB).toEqual(['B1', 'B2']);
  expect(rowsA).toEqual(['A1']);
});

test('a late response for a replaced element is not written into the new element', async () => {
  const { answer } = deferredFetch();
  const rowsA: string[] = [];
  const rowsB: string[] = [];
  const wrapper = mountReplaceable(makeElement('https://api.test/a', rowsA));

  await flushPromises();
  await wrapper.setProps({ element: makeElement('https://api.test/b', rowsB) });
  await flushPromises();
  answer('https://api.test/b', [{ title: 'B1' }]);
  await flushPromises();
  answer('https://api.test/a', [{ title: 'A-late' }]);
  await flushPromises();

  expect(rowsB).toEqual(['B1']);
  expect(rowsA).toEqual([]);
});

test('a changed data-source url on the same element fetches again', async () => {
  const { spy, answer } = deferredFetch();
  const rows: string[] = [];
  const source = reactive({ url: 'https://api.test/one' });

  mountReplaceable(makeElement('', rows, source));
  await flushPromises();
  answer('https://api.test/one', [{ title: 'One' }]);
  await flushPromises();

  source.url = 'https://api.test/two';
  await flushPromises();
  answer('https://api.test/two', [{ title: 'Two' }]);
  await flushPromises();

  expect(spy).toHaveBeenCalledTimes(2);
  expect(rows).toEqual(['Two']);
});

test('the editor mode does not fetch for a replaced element either', async () => {
  usePageBuilderStore().setEditorMode(true);
  const { spy } = deferredFetch();
  const wrapper = mountReplaceable(makeElement('https://api.test/a', []));

  await wrapper.setProps({ element: makeElement('https://api.test/b', []) });
  await flushPromises();

  expect(spy).not.toHaveBeenCalled();
});
