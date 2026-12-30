import { describe, test, expect, vi, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';

// Hoist mutable state so the vi.mock factory can reference it
const { injectStub, onMountedCallbacks, onServerPrefetchCallbacks } = vi.hoisted(() => {
  return {
    injectStub: vi.fn(),
    onMountedCallbacks: [] as (() => void)[],
    onServerPrefetchCallbacks: [] as (() => Promise<any>)[]
  };
});

// The source imports from 'vue', NOT 'vue-demi' (206 imports, 0 from vue-demi across this
// package). Mocking 'vue-demi' mocked a module nothing imports, so the real implementation ran
// and the stubs below were never in effect.
vi.mock('vue', async () => {
  const actual = await vi.importActual<any>('vue');

  return {
    ...actual,
    inject: injectStub,
    onMounted: (cb: () => void) => onMountedCallbacks.push(cb),
    onServerPrefetch: (cb: () => Promise<any>) => onServerPrefetchCallbacks.push(cb)
  };
});

vi.mock('../../../components/PbElement.vue', () => ({ default: {} }));

import { useDataSource } from '../../../composables/useDataSource';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

function makeElement(overrides: Record<string, any> = {}) {
  return {
    getDataSourceConfig: vi.fn().mockReturnValue(null),
    getData: vi.fn().mockReturnValue(undefined),
    getItems: vi.fn().mockReturnValue({
      list: () => [],
      clear: vi.fn(),
      addByName: vi.fn()
    }),
    setData: vi.fn(),
    ...overrides
  } as any;
}

function mockFetch(response: any, ok = true, status = 200) {
  const spy = vi.fn().mockResolvedValue({
    ok,
    status,
    statusText: ok ? 'OK' : 'Not Found',
    json: () => Promise.resolve(response)
  });

  vi.stubGlobal('fetch', spy);

  return spy;
}

async function flushCallbacks() {
  for (const cb of onMountedCallbacks) {
    await cb();
  }

  for (const cb of onServerPrefetchCallbacks) {
    await cb();
  }

  onMountedCallbacks.length = 0;
  onServerPrefetchCallbacks.length = 0;
}

beforeEach(() => {
  setActivePinia(createPinia());
  injectStub.mockReset();
  injectStub.mockReturnValue(undefined);
  onMountedCallbacks.length = 0;
  onServerPrefetchCallbacks.length = 0;
  vi.unstubAllGlobals();
});

describe('useDataSource — early exits', () => {
  test('no-op in editor mode', async () => {
    const store = usePageBuilderStore();

    store.setEditorMode(true);
    const fetchSpy = mockFetch({ items: [] });
    const el = makeElement({
      getDataSourceConfig: vi
        .fn()
        .mockReturnValue({ mode: 'items', childIdentifier: 'card', sample: {}, description: '' }),
      getData: (key: string) => (key === 'additional.dataSource.url' ? 'https://api.test/items' : undefined)
    });

    useDataSource(el);
    await flushCallbacks();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  // Regression: getData must be invoked *on* the element, not extracted to a bare
  // local and called (which detaches `this`, so the real BaseSchemaElement.getData's
  // `this._data` throws and crashes the whole section's setup()). Uses a genuine
  // this-dependent method (not an arrow-fn mock) to actually exercise the binding.
  test('reads url via a this-dependent getData without losing binding', async () => {
    const store = usePageBuilderStore();

    store.setEditorMode(false);
    const fetchSpy = mockFetch({ ok: true });
    const el = makeElement({
      getDataSourceConfig: vi.fn().mockReturnValue({ mode: 'single', sample: {}, description: '' }),
      _data: { 'data-source': { url: 'https://api.test/bound' } },
      getData(this: any, keyPath: string) {
        // Mirrors BaseSchemaElement.getData — depends on `this`.
        return keyPath.split('.').reduce((acc: any, k: string) => acc?.[k], this._data);
      }
    });

    expect(() => useDataSource(el)).not.toThrow();
    await flushCallbacks();
    expect(fetchSpy).toHaveBeenCalledWith('https://api.test/bound', expect.any(Object));
  });

  test('an empty url falls through to the next key that holds one', async () => {
    usePageBuilderStore().setEditorMode(false);
    const fetchSpy = mockFetch({ ok: true });
    const data: Record<string, string> = {
      'data-source.url': '',
      'additional.data-source.url': 'https://api.test/fallback'
    };
    const el = makeElement({
      getDataSourceConfig: vi.fn().mockReturnValue({ mode: 'single', sample: {}, description: '' }),
      getData: (key: string) => data[key]
    });

    useDataSource(el);
    await flushCallbacks();
    expect(fetchSpy).toHaveBeenCalledWith('https://api.test/fallback', expect.any(Object));
  });

  test('no-op when getDataSourceConfig returns null', async () => {
    const store = usePageBuilderStore();

    store.setEditorMode(false);
    const fetchSpy = mockFetch({});
    const el = makeElement(); // getDataSourceConfig → null by default

    useDataSource(el);
    await flushCallbacks();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test('no-op when URL is empty', async () => {
    const store = usePageBuilderStore();

    store.setEditorMode(false);
    const fetchSpy = mockFetch({});
    const el = makeElement({
      getDataSourceConfig: vi.fn().mockReturnValue({ mode: 'single', sample: {}, description: '' }),
      getData: () => '' // empty URL
    });

    useDataSource(el);
    await flushCallbacks();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('useDataSource — mode="items"', () => {
  test('clears existing items and populates from array response', async () => {
    const store = usePageBuilderStore();

    store.setEditorMode(false);
    mockFetch([{ name: 'Alice' }, { name: 'Bob' }]);
    const items = { list: () => [], clear: vi.fn(), addByName: vi.fn() };
    const el = makeElement({
      getDataSourceConfig: vi.fn().mockReturnValue({
        mode: 'items',
        childIdentifier: 'team-member',
        sample: {},
        description: ''
      }),
      getData: (key: string) => (key === 'additional.dataSource.url' ? 'https://api.test/team' : undefined),
      getItems: () => items
    });
    const { loading, error } = useDataSource(el);

    await flushCallbacks();
    expect(items.clear).toHaveBeenCalledOnce();
    expect(items.addByName).toHaveBeenCalledTimes(2);
    expect(items.addByName).toHaveBeenCalledWith('team-member', { data: { main: { name: 'Alice' } } });
    expect(items.addByName).toHaveBeenCalledWith('team-member', { data: { main: { name: 'Bob' } } });
    expect(loading.value).toBe(false);
    expect(error.value).toBeNull();
  });

  describe('field mapping', () => {
    const run = async (rows: unknown[], mapping: unknown) => {
      usePageBuilderStore().setEditorMode(false);
      mockFetch(rows);
      const items = { list: () => [], clear: vi.fn(), addByName: vi.fn() };
      const el = makeElement({
        getDataSourceConfig: vi
          .fn()
          .mockReturnValue({ mode: 'items', childIdentifier: 'faq-item', sample: [], description: '' }),
        getData: (key: string) => ({ 'data-source.url': 'https://api.test/faq', 'data-source.mapping': mapping })[key],
        getItems: () => items
      });

      useDataSource(el);
      await flushCallbacks();

      return items;
    };

    test('a mapped source field fills the item field it is mapped to', async () => {
      const items = await run(
        [{ q: 'Why?', a: 'Because.' }],
        [
          { from: 'q', to: 'question' },
          { from: 'a', to: 'answer' }
        ]
      );

      expect(items.addByName).toHaveBeenCalledTimes(1);
      const main = items.addByName.mock.calls[0][1].data.main;

      expect(main.question).toBe('Why?');
      expect(main.answer).toBe('Because.');
    });

    test('a mapping reads a nested source field through a path', async () => {
      const items = await run([{ meta: { text: 'Deep' } }], [{ from: 'meta.text', to: 'question' }]);

      expect(items.addByName.mock.calls[0][1].data.main.question).toBe('Deep');
    });

    test('a mapping written as an object in the schema works like the list', async () => {
      const items = await run([{ q: 'Why?' }], { q: 'question' });

      expect(items.addByName.mock.calls[0][1].data.main.question).toBe('Why?');
    });

    test('without a mapping the rows are applied unchanged', async () => {
      const items = await run([{ q: 'Why?', a: 'Because.' }], undefined);

      expect(items.addByName).toHaveBeenCalledWith('faq-item', { data: { main: { q: 'Why?', a: 'Because.' } } });
    });
  });

  test('uses JSON path to extract array from nested response', async () => {
    const store = usePageBuilderStore();

    store.setEditorMode(false);
    mockFetch({ data: { items: [{ title: 'Post 1' }] } });
    const items = { list: () => [], clear: vi.fn(), addByName: vi.fn() };
    const el = makeElement({
      getDataSourceConfig: vi.fn().mockReturnValue({
        mode: 'items',
        childIdentifier: 'blog-post',
        sample: {},
        description: ''
      }),
      getData: (key: string) => {
        if (key === 'additional.dataSource.url') {
          return 'https://api.test/posts';
        }

        if (key === 'additional.dataSource.path') {
          return 'data.items';
        }

        return undefined;
      },
      getItems: () => items
    });

    useDataSource(el);
    await flushCallbacks();
    expect(items.addByName).toHaveBeenCalledWith('blog-post', { data: { main: { title: 'Post 1' } } });
  });

  test('warns and skips when response is not array', async () => {
    const store = usePageBuilderStore();

    store.setEditorMode(false);
    mockFetch({ not: 'array' });
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const items = { list: () => [], clear: vi.fn(), addByName: vi.fn() };
    const el = makeElement({
      getDataSourceConfig: vi
        .fn()
        .mockReturnValue({ mode: 'items', childIdentifier: 'card', sample: {}, description: '' }),
      getData: (key: string) => (key === 'additional.dataSource.url' ? 'https://api.test/cards' : undefined),
      getItems: () => items
    });

    useDataSource(el);
    await flushCallbacks();
    expect(items.addByName).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});

describe('useDataSource — mode="single"', () => {
  test('spreads response object into element.data.main', async () => {
    const store = usePageBuilderStore();

    store.setEditorMode(false);
    mockFetch({ phone: '+1 555 0000', email: 'hi@example.com' });
    const el = makeElement({
      getDataSourceConfig: vi.fn().mockReturnValue({ mode: 'single', sample: {}, description: '' }),
      getData: (key: string) => (key === 'additional.dataSource.url' ? 'https://api.test/contact' : undefined)
    });

    useDataSource(el);
    await flushCallbacks();
    expect(el.setData).toHaveBeenCalledWith({ main: { phone: '+1 555 0000', email: 'hi@example.com' } });
  });

  test('maps the fields of the response object to the section settings before they are merged', async () => {
    const store = usePageBuilderStore();

    store.setEditorMode(false);
    mockFetch({ tel: '+1 555 0000', mail: 'hi@example.com', keep: 'x' });
    const el = makeElement({
      getDataSourceConfig: vi.fn().mockReturnValue({ mode: 'single', sample: {}, description: '' }),
      getData: (key: string) =>
        ({
          'additional.dataSource.url': 'https://api.test/contact',
          'data-source.mapping': [
            { from: 'tel', to: 'phone' },
            { from: 'mail', to: 'email' }
          ]
        })[key]
    });

    useDataSource(el);
    await flushCallbacks();
    expect(el.setData).toHaveBeenCalledWith({
      main: expect.objectContaining({ phone: '+1 555 0000', email: 'hi@example.com', keep: 'x' })
    });
  });

  test('warns when response is not plain object', async () => {
    const store = usePageBuilderStore();

    store.setEditorMode(false);
    mockFetch([1, 2, 3]);
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const el = makeElement({
      getDataSourceConfig: vi.fn().mockReturnValue({ mode: 'single', sample: {}, description: '' }),
      getData: (key: string) => (key === 'additional.dataSource.url' ? 'https://api.test/x' : undefined)
    });

    useDataSource(el);
    await flushCallbacks();
    expect(el.setData).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});

describe('useDataSource — mode="custom"', () => {
  test('calls config.apply with element and payload', async () => {
    const store = usePageBuilderStore();

    store.setEditorMode(false);
    mockFetch([{ src: 'a.jpg' }]);
    const applyFn = vi.fn();
    const el = makeElement({
      getDataSourceConfig: vi.fn().mockReturnValue({
        mode: 'custom',
        sample: {},
        description: '',
        apply: applyFn
      }),
      getData: (key: string) => (key === 'additional.dataSource.url' ? 'https://api.test/gallery' : undefined)
    });

    useDataSource(el);
    await flushCallbacks();
    expect(applyFn).toHaveBeenCalledWith(el, [{ src: 'a.jpg' }]);
  });
});

describe('useDataSource — error handling', () => {
  test('sets error.value on non-200 response', async () => {
    const store = usePageBuilderStore();

    store.setEditorMode(false);
    mockFetch({}, false, 404);
    const el = makeElement({
      getDataSourceConfig: vi.fn().mockReturnValue({ mode: 'single', sample: {}, description: '' }),
      getData: (key: string) => (key === 'additional.dataSource.url' ? 'https://api.test/missing' : undefined)
    });
    const { error } = useDataSource(el);

    await flushCallbacks();
    expect(error.value).toBeInstanceOf(Error);
    expect(error.value!.message).toMatch('404');
  });

  test('sets error.value when fetch throws', async () => {
    const store = usePageBuilderStore();

    store.setEditorMode(false);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network error')));
    const el = makeElement({
      getDataSourceConfig: vi.fn().mockReturnValue({ mode: 'single', sample: {}, description: '' }),
      getData: (key: string) => (key === 'additional.dataSource.url' ? 'https://api.test/x' : undefined)
    });
    const { error } = useDataSource(el);

    await flushCallbacks();
    expect(error.value).toBeInstanceOf(Error);
    expect(error.value!.message).toBe('network error');
  });

  test('warns when JSON path misses in response', async () => {
    const store = usePageBuilderStore();

    store.setEditorMode(false);
    mockFetch({ other: 'data' });
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const el = makeElement({
      getDataSourceConfig: vi
        .fn()
        .mockReturnValue({ mode: 'items', childIdentifier: 'card', sample: {}, description: '' }),
      getData: (key: string) => {
        if (key === 'additional.dataSource.url') {
          return 'https://api.test/x';
        }

        if (key === 'additional.dataSource.path') {
          return 'data.missing';
        }

        return undefined;
      },
      getItems: () => ({ list: () => [], clear: vi.fn(), addByName: vi.fn() })
    });

    useDataSource(el);
    await flushCallbacks();
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});

describe('useDataSource — requestFn / headers', () => {
  test('passes injected headers to fetch', async () => {
    const store = usePageBuilderStore();

    store.setEditorMode(false);
    const fetchSpy = mockFetch({ name: 'Alice' });

    // inject: first call = HEADERS_KEY → return auth header; second call = REQUEST_FN_KEY → null
    injectStub.mockReturnValueOnce({ Authorization: 'Bearer token' }).mockReturnValueOnce(null);
    const el = makeElement({
      getDataSourceConfig: vi.fn().mockReturnValue({ mode: 'single', sample: {}, description: '' }),
      getData: (key: string) => (key === 'additional.dataSource.url' ? 'https://api.test/x' : undefined)
    });

    useDataSource(el);
    await flushCallbacks();
    expect(fetchSpy).toHaveBeenCalledWith(
      'https://api.test/x',
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer token' })
      })
    );
  });

  test('requestFn can mutate request before fetch', async () => {
    const store = usePageBuilderStore();

    store.setEditorMode(false);
    const fetchSpy = mockFetch({ name: 'Bob' });
    const requestFn = vi.fn().mockImplementation((req: any) => ({
      ...req,
      url: 'https://internal-api.test/x'
    }));

    injectStub.mockReturnValueOnce({}).mockReturnValueOnce(requestFn);
    const el = makeElement({
      getDataSourceConfig: vi.fn().mockReturnValue({ mode: 'single', sample: {}, description: '' }),
      getData: (key: string) => (key === 'additional.dataSource.url' ? 'https://public-api.test/x' : undefined)
    });

    useDataSource(el);
    await flushCallbacks();
    expect(requestFn).toHaveBeenCalled();
    expect(fetchSpy).toHaveBeenCalledWith('https://internal-api.test/x', expect.anything());
  });
});
