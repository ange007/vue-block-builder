import { describe, test, expect, vi, beforeEach } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';

const { injectStub, mounted, prefetch } = vi.hoisted(() => ({
  injectStub: vi.fn(),
  mounted: [] as (() => void)[],
  prefetch: [] as (() => Promise<any>)[]
}));

vi.mock('vue', async () => {
  const actual = await vi.importActual<any>('vue');

  return {
    ...actual,
    inject: injectStub,
    // The page runs in Ukrainian: this is what `?lang=` used to be taken from.
    getCurrentInstance: () => ({ proxy: { $i18n: { locale: 'uk' } } }),
    onMounted: (cb: () => void) => mounted.push(cb),
    onServerPrefetch: (cb: () => Promise<any>) => prefetch.push(cb)
  };
});

vi.mock('../../../components/PbElement.vue', () => ({ default: {} }));

import { useDataSource, CACHE_KEY, FETCH_FN_KEY, LOCALE_PARAM_KEY } from '../../../composables/useDataSource';
import { usePageBuilderStore } from '../../../store/usePageBuilderStore';

const element = (items = { list: () => [], clear: vi.fn(), addByName: vi.fn() }) =>
  ({
    getDataSourceConfig: () => ({ mode: 'items', childIdentifier: 'team-member', sample: {}, description: '' }),
    getData: (key: string) =>
      (({ 'data-source.url': 'https://api.test/team?x=1', 'data-source.path': 'data' }) as Record<string, string>)[key],
    getItems: () => items,
    setData: vi.fn()
  }) as any;

const provided = (values: Record<string, unknown>) =>
  injectStub.mockImplementation((key: string, fallback: unknown) => (key in values ? values[key] : fallback));

async function run() {
  for (const cb of mounted) {
    await cb();
  }

  for (const cb of prefetch) {
    await cb();
  }

  mounted.length = 0;
  prefetch.length = 0;
}

const stubFetch = () => {
  const spy = vi
    .fn()
    .mockResolvedValue({ ok: true, status: 200, statusText: 'OK', json: async () => ({ data: [{ name: 'A' }] }) });

  vi.stubGlobal('fetch', spy);

  return spy;
};

beforeEach(() => {
  setActivePinia(createPinia());
  usePageBuilderStore().setEditorMode(false);
  injectStub.mockReset();
  injectStub.mockImplementation((_key: string, fallback: unknown) => fallback);
  mounted.length = 0;
  prefetch.length = 0;
  vi.unstubAllGlobals();
});

describe('data source: no forced ?lang=', () => {
  test('by default the URL is requested as the page author wrote it', async () => {
    const fetchSpy = stubFetch();

    useDataSource(element());
    await run();

    expect(fetchSpy).toHaveBeenCalledWith('https://api.test/team?x=1', expect.any(Object));
  });

  test('dataSourceLocaleParam: true opts in to lang=<locale>', async () => {
    const fetchSpy = stubFetch();

    provided({ [LOCALE_PARAM_KEY]: true });
    useDataSource(element());
    await run();

    expect(fetchSpy.mock.calls[0][0]).toBe('https://api.test/team?x=1&lang=uk');
  });

  test('a string names the parameter; an existing one is not duplicated', async () => {
    const fetchSpy = stubFetch();

    provided({ [LOCALE_PARAM_KEY]: 'locale' });
    useDataSource(element());
    await run();
    expect(fetchSpy.mock.calls[0][0]).toBe('https://api.test/team?x=1&locale=uk');

    fetchSpy.mockClear();
    const withParam = element();

    withParam.getData = (key: string) => (key === 'data-source.url' ? 'https://api.test/t?locale=en' : undefined);
    useDataSource(withParam);
    await run();
    expect(fetchSpy.mock.calls[0][0]).toBe('https://api.test/t?locale=en');
  });
});

describe('data source: the host fetches (dataSourceFetch)', () => {
  test('the hook gets the request and a context; globalThis.fetch is never called; path is applied to its result', async () => {
    const fetchSpy = stubFetch();
    const hook = vi.fn().mockResolvedValue({ data: [{ name: 'Ann' }, { name: 'Bo' }] });
    const items = { list: () => [], clear: vi.fn(), addByName: vi.fn() };
    const el = element(items);

    provided({ [FETCH_FN_KEY]: hook, 'pb-data-source-headers': { 'X-Tenant': 't1' } });
    useDataSource(el);
    await run();

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(hook).toHaveBeenCalledOnce();
    expect(hook.mock.calls[0][0]).toEqual({
      url: 'https://api.test/team?x=1',
      headers: { 'X-Tenant': 't1' },
      method: 'GET'
    });
    expect(hook.mock.calls[0][1]).toMatchObject({ path: 'data', locale: 'uk', ssr: expect.any(Boolean) });
    expect(hook.mock.calls[0][1].element).toBe(el);
    expect(items.addByName).toHaveBeenCalledTimes(2);
    expect(items.addByName).toHaveBeenCalledWith('team-member', { data: { main: { name: 'Ann' } } });
  });

  test('dataSourceRequestFn still runs first and the hook receives its result', async () => {
    const hook = vi.fn().mockResolvedValue({ data: [] });
    const requestFn = vi.fn((r: any) => ({ ...r, url: 'https://internal/team' }));

    provided({ [FETCH_FN_KEY]: hook, 'pb-data-source-request-fn': requestFn });
    useDataSource(element());
    await run();

    expect(hook.mock.calls[0][0].url).toBe('https://internal/team');
  });

  test('a rejecting hook leaves the section as it is and reports the error', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    provided({ [FETCH_FN_KEY]: () => Promise.reject(new Error('gateway')) });

    const { error } = useDataSource(element());

    await run();
    expect(error.value?.message).toBe('gateway');
    warn.mockRestore();
  });
});

describe('data source: the server hands its data to the browser (dataSourceCache)', () => {
  // The browser used to render the section empty and fetch after mount, while the server had rendered the
  // rows: Vue reported a hydration mismatch and the section flashed.
  test('the server leaves what it fetched where the page carries it to the browser', async () => {
    stubFetch();
    const carried = new Map<string, unknown>();

    provided({
      [CACHE_KEY]: {
        get: (k: string) => carried.get(k),
        set: (k: string, v: unknown) => carried.set(k, v),
        delete: (k: string) => carried.delete(k)
      }
    });

    useDataSource(element());
    await run();

    expect([...carried.values()]).toEqual([[{ name: 'A' }]]);
  });
});
