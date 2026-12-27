import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import { useImageBrowser, resolveImageUrl } from '../../../composables/useImageBrowser';

function mockFetchOnce(body: any, ok = true) {
  (global.fetch as any).mockResolvedValueOnce({
    ok,
    status: ok ? 200 : 500,
    json: async () => body
  });
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('resolveImageUrl', () => {
  test('passes through absolute urls unchanged', () => {
    expect(resolveImageUrl('https://cdn.example.com/x.jpg', '/prefix')).toBe('https://cdn.example.com/x.jpg');
    expect(resolveImageUrl('/already/absolute.jpg', '/prefix')).toBe('/already/absolute.jpg');
    expect(resolveImageUrl('data:image/png;base64,xx', '/prefix')).toBe('data:image/png;base64,xx');
  });

  test('prepends a relative prefix to a relative path', () => {
    expect(resolveImageUrl('images/hash.jpg', '/')).toBe('/images/hash.jpg');
    expect(resolveImageUrl('images/hash.jpg', '/storage')).toBe('/storage/images/hash.jpg');
    expect(resolveImageUrl('images/hash.jpg', '/storage/')).toBe('/storage/images/hash.jpg');
  });

  test('returns the raw path unchanged when no prefix is configured', () => {
    expect(resolveImageUrl('images/hash.jpg')).toBe('images/hash.jpg');
  });

  test('passes through falsy/empty input untouched', () => {
    expect(resolveImageUrl('', '/prefix')).toBe('');
  });
});

describe('useImageBrowser — disabled (no config)', () => {
  test('enabled is false and load() is a no-op', async () => {
    const browser = useImageBrowser(null);

    expect(browser.enabled).toBe(false);
    await browser.load();
    expect(global.fetch).not.toHaveBeenCalled();
  });
});

describe('useImageBrowser — client mode (no serverParams)', () => {
  test('fetches once per path and caches on repeat load()', async () => {
    mockFetchOnce({ data: { files: [{ path: 'images/a.jpg', name: 'a.jpg' }], directories: [] } });

    const browser = useImageBrowser({ url: '/api/attachments', params: { type: 'images' } });

    await browser.load();
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(browser.items.value).toEqual([{ url: 'images/a.jpg', name: 'a.jpg', thumb: undefined }]);

    await browser.load();
    expect(global.fetch).toHaveBeenCalledTimes(1); // still 1 — served from cache
  });

  test('search filters the cached list locally, without a refetch', async () => {
    mockFetchOnce({
      data: {
        files: [
          { path: 'images/cat.jpg', name: 'cat.jpg' },
          { path: 'images/dog.jpg', name: 'dog.jpg' }
        ],
        directories: []
      }
    });

    const browser = useImageBrowser({ url: '/api/attachments' });

    await browser.load();
    expect(browser.items.value).toHaveLength(2);

    browser.setQuery('cat');
    expect(global.fetch).toHaveBeenCalledTimes(1); // no network call for client-side filtering
    expect(browser.items.value).toEqual([{ url: 'images/cat.jpg', name: 'cat.jpg', thumb: undefined }]);
    expect(browser.total.value).toBe(1);
  });

  test('paginates the cached list locally', async () => {
    const files = Array.from({ length: 5 }, (_, i) => ({ path: `images/${i}.jpg`, name: `${i}.jpg` }));

    mockFetchOnce({ data: { files, directories: [] } });

    const browser = useImageBrowser({ url: '/api/attachments', pageSize: 2 });

    await browser.load();
    expect(browser.items.value).toHaveLength(2);
    expect(browser.total.value).toBe(5);
    expect(browser.pageCount.value).toBe(3);
    expect(browser.hasNextPage.value).toBe(true);
    expect(browser.hasPrevPage.value).toBe(false);

    browser.nextPage();
    expect(global.fetch).toHaveBeenCalledTimes(1); // still cached, no refetch
    expect(browser.items.value.map(i => i.name)).toEqual(['2.jpg', '3.jpg']);
    expect(browser.hasPrevPage.value).toBe(true);
  });

  test('entering a directory fetches that path and resets page/query', async () => {
    mockFetchOnce({
      data: {
        files: [{ path: 'images/root.jpg', name: 'root.jpg' }],
        directories: [{ path: 'images/sub', name: 'sub' }]
      }
    });
    mockFetchOnce({ data: { files: [{ path: 'images/sub/nested.jpg', name: 'nested.jpg' }], directories: [] } });

    const browser = useImageBrowser({ url: '/api/attachments', directories: true });

    await browser.load();
    expect(browser.directories.value).toEqual([{ path: 'images/sub', name: 'sub' }]);

    browser.setQuery('root');
    browser.setPage(1);

    await browser.enterDir('images/sub');
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(browser.path.value).toBe('images/sub');
    expect(browser.query.value).toBe('');
    expect(browser.page.value).toBe(1);
    expect(browser.items.value).toEqual([{ url: 'images/sub/nested.jpg', name: 'nested.jpg', thumb: undefined }]);
  });

  test('upDir strips the last path segment', async () => {
    mockFetchOnce({ data: { files: [], directories: [] } }); // initial load()
    mockFetchOnce({ data: { files: [], directories: [] } }); // enterDir
    mockFetchOnce({ data: { files: [], directories: [] } }); // upDir

    const browser = useImageBrowser({ url: '/api/attachments', directories: true });

    await browser.load();
    await browser.enterDir('a/b');
    expect(browser.path.value).toBe('a/b');

    await browser.upDir();
    expect(browser.path.value).toBe('a');
  });

  test('refresh() invalidates the cache for the current path', async () => {
    mockFetchOnce({ data: { files: [{ path: 'images/a.jpg', name: 'a.jpg' }], directories: [] } });
    mockFetchOnce({
      data: {
        files: [
          { path: 'images/a.jpg', name: 'a.jpg' },
          { path: 'images/b.jpg', name: 'b.jpg' }
        ],
        directories: []
      }
    });

    const browser = useImageBrowser({ url: '/api/attachments' });

    await browser.load();
    expect(browser.items.value).toHaveLength(1);

    await browser.refresh();
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(browser.items.value).toHaveLength(2);
  });

  test('resolves item/thumb urls through urlPrefix', async () => {
    mockFetchOnce({ data: { files: [{ path: 'images/a.jpg', name: 'a.jpg' }], directories: [] } });

    const browser = useImageBrowser({ url: '/api/attachments' }, { urlPrefix: '/' });

    await browser.load();
    expect(browser.items.value[0].url).toBe('/images/a.jpg');
  });
});

describe('useImageBrowser — server mode (serverParams provided)', () => {
  test('every state change triggers a fresh fetch with host-computed params', async () => {
    mockFetchOnce({ data: { files: [{ path: 'images/a.jpg', name: 'a.jpg' }], directories: [] }, total: 40 });

    const serverParams = vi.fn(({ page, pageSize, query, path }) => ({ page, limit: pageSize, query, path }));
    const browser = useImageBrowser({
      url: '/api/attachments',
      params: { type: 'images' },
      pageSize: 24,
      serverParams
    });

    await browser.load();
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(serverParams).toHaveBeenLastCalledWith({ page: 1, pageSize: 24, query: '', path: '' });

    const requestedUrl = (global.fetch as any).mock.calls[0][0];

    expect(requestedUrl).toContain('type=images');
    expect(requestedUrl).toContain('page=1');
    expect(requestedUrl).toContain('limit=24');

    mockFetchOnce({ data: { files: [], directories: [] }, total: 40 });
    browser.setPage(2);
    expect(global.fetch).toHaveBeenCalledTimes(2); // paging refetches immediately, no debounce
  });

  test('query changes are debounced before refetching', async () => {
    mockFetchOnce({ data: { files: [], directories: [] }, total: 0 }); // initial load()

    const browser = useImageBrowser({
      url: '/api/attachments',
      serverParams: ({ page, pageSize, query, path }) => ({ page, limit: pageSize, query, path })
    });

    await browser.load();
    expect(global.fetch).toHaveBeenCalledTimes(1);

    mockFetchOnce({ data: { files: [{ path: 'images/x.jpg', name: 'x.jpg' }], directories: [] }, total: 1 });
    browser.setQuery('x');
    expect(global.fetch).toHaveBeenCalledTimes(1); // not yet — debounced

    await vi.advanceTimersByTimeAsync(300);
    expect(global.fetch).toHaveBeenCalledTimes(2);
    expect(browser.items.value).toEqual([{ url: 'images/x.jpg', name: 'x.jpg', thumb: undefined }]);
  });

  test('total/hasMore drive paging state exactly as the host reports it (no client slicing)', async () => {
    mockFetchOnce({
      data: { files: [{ path: 'images/a.jpg', name: 'a.jpg' }], directories: [] },
      total: 100
    });

    const browser = useImageBrowser({
      url: '/api/attachments',
      pageSize: 10,
      serverParams: state => state
    });

    await browser.load();
    expect(browser.total.value).toBe(100);
    expect(browser.pageCount.value).toBe(10);
    expect(browser.items.value).toHaveLength(1); // exactly what the host returned, no re-slicing
  });
});
