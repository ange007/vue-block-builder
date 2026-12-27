import { ref, computed } from 'vue';
import * as _ from 'lodash-es';

export interface BuilderImageBrowseItem {
  /** Value written into the field / used as the grid thumbnail's <img src>. */
  url: string;
  name?: string;
  /** Optional smaller preview image; falls back to `url` when absent. */
  thumb?: string;
  /** The picture's natural size, when the listing knows it: saves the editor from downloading the file to measure it. */
  width?: number;
  height?: number;
}

export interface BuilderImageBrowseDir {
  /** Opaque to the plugin — whatever the host puts here is echoed back as
   *  `path` on the next request when the user navigates into it. */
  path: string;
  name?: string;
}

export interface BuilderImageBrowsePage {
  items: BuilderImageBrowseItem[];
  directories?: BuilderImageBrowseDir[];
  /** Total matching files — server-paginated hosts only. Drives page controls. */
  total?: number;
  /** Alternative to `total` for cursor-ish backends (only "is there a next page?"). */
  hasMore?: boolean;
}

export interface BrowseRequestState {
  page: number;
  pageSize: number;
  query: string;
  path: string;
}

/**
 * The host's own listing: called with the current page, query and folder, resolves with a page (or just an array
 * of items). The host pages and searches; the builder shows what it gets and drives the page controls from
 * `total` / `hasMore`.
 */
export type BuilderImageBrowseFn = (
  state: BrowseRequestState
) => Promise<BuilderImageBrowsePage | BuilderImageBrowseItem[]> | BuilderImageBrowsePage | BuilderImageBrowseItem[];

export interface BuilderImageBrowseConfig {
  /** GET endpoint (the REST default implementation). Required to enable Browse unless `fetch` is given. */
  url?: string;
  /** The host's own listing function; replaces the GET request (and `url`, `params`, `serverParams`, `extractor`). */
  fetch?: BuilderImageBrowseFn;
  /** Static query params sent with every request (e.g. `{ type: 'images' }`). */
  params?: Record<string, string>;
  /** Where the browser UI lives. Default 'both': inline grid + a button opening the modal. */
  mode?: 'inline' | 'modal' | 'both';
  /** Default 24. */
  pageSize?: number;
  /** Show the search box. Default true — client-side filtering works against any endpoint. */
  searchable?: boolean;
  /** Show folder navigation. Default false. */
  directories?: boolean;
  /**
   * Server-capability opt-in. When given, every page/query/path change refetches with `params` + these merged on
   * top and nothing is sliced or filtered client-side; the extractor's `total`/`hasMore` drive paging.
   * When absent: one fetch per path, then client-side search and pagination over the cached list.
   */
  serverParams?: (state: BrowseRequestState) => Record<string, string | number>;
  /**
   * Maps the raw response into a page. The default understands `{ items, directories, total, hasMore }`, a bare
   * array, and (for hosts that already use it) `{ data: { files: [{path,name}], directories: [{path,name}] } }`
   * with an optional top-level `total`.
   */
  extractor?: (resp: any) => BuilderImageBrowsePage;
}

export interface UseImageBrowserOptions {
  headers?: Record<string, string>;
  /** Prepended to any item/thumb url that doesn't already look absolute. */
  urlPrefix?: string;
}

function defaultExtractor(resp: any): BuilderImageBrowsePage {
  const data = resp?.data ?? resp ?? {};
  // Neutral shapes first: `{ items, directories, total, hasMore }` or a bare array. `{ data: { files } }` (the
  // shape of one CMS) is still understood, so hosts that rely on it are not broken.
  const files = Array.isArray(data.files)
    ? data.files
    : Array.isArray(data.items)
      ? data.items
      : Array.isArray(data)
        ? data
        : Array.isArray(resp)
          ? resp
          : [];
  const dirs = Array.isArray(data.directories) ? data.directories : [];

  return {
    items: files
      .map((f: any) => ({
        url: f.url ?? f.path ?? '',
        name: f.name ?? f.filename ?? '',
        thumb: f.thumb ?? f.thumbnail ?? undefined,
        width: typeof f.width === 'number' ? f.width : undefined,
        height: typeof f.height === 'number' ? f.height : undefined
      }))
      .filter((item: BuilderImageBrowseItem) => !!item.url),
    directories: dirs
      .map((d: any) => ({ path: d.path ?? '', name: d.name ?? '' }))
      .filter((d: BuilderImageBrowseDir) => !!d.path),
    total: typeof resp?.total === 'number' ? resp.total : typeof data?.total === 'number' ? data.total : undefined,
    hasMore: typeof data?.hasMore === 'boolean' ? data.hasMore : undefined
  };
}

export function resolveImageUrl(rawUrl: string, urlPrefix?: string): string {
  if (!rawUrl) {
    return rawUrl;
  }

  const looksAbsolute = /^(https?:)?\/\//.test(rawUrl) || rawUrl.startsWith('/') || rawUrl.startsWith('data:');

  if (looksAbsolute || !urlPrefix) {
    return rawUrl;
  }

  return urlPrefix.replace(/\/$/, '') + '/' + rawUrl.replace(/^\//, '');
}

/**
 * Drives the "Browse existing files" grid (presentational counterpart: BuilderImageBrowser.vue).
 * CLIENT mode (no `config.serverParams`): one cached fetch per directory, search and paging computed locally.
 * SERVER mode: every page/query/path change refetches with host-computed params; the response is the page.
 */
interface BrowserState {
  page: any;
  query: any;
  path: any;
  loading: any;
  error: any;
  items: any;
  directories: any;
  total: any;
  hasMore: any;
  pageSize: number;
  directoriesEnabled: boolean;
  cache: Map<string, BuilderImageBrowsePage>;
}

interface BrowserRuntime {
  config: BuilderImageBrowseConfig;
  options: UseImageBrowserOptions;
  extractor: (resp: any) => BuilderImageBrowsePage;
  state: BrowserState;
}

function _applyUrlPrefix(pageResult: BuilderImageBrowsePage, urlPrefix?: string): BuilderImageBrowsePage {
  return {
    ...pageResult,
    items: (pageResult.items || []).map(item => ({
      ...item,
      url: resolveImageUrl(item.url, urlPrefix),
      thumb: item.thumb ? resolveImageUrl(item.thumb, urlPrefix) : item.thumb
    }))
  };
}

async function _fetchRaw(rt: BrowserRuntime, params: Record<string, any>): Promise<BuilderImageBrowsePage> {
  const query_ = new URLSearchParams(params as any).toString();
  const baseUrl = rt.config.url as string;
  const requestUrl = query_ ? `${baseUrl}?${query_}` : baseUrl;
  const resp = await fetch(requestUrl, { headers: rt.options.headers || {} });

  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status}`);
  }

  const json = await resp.json().catch(() => ({}));

  return _applyUrlPrefix(rt.extractor(json), rt.options.urlPrefix);
}

function _applyClientView(rt: BrowserRuntime, full: BuilderImageBrowsePage): void {
  const { state } = rt;
  const q = state.query.value.trim().toLowerCase();
  const filtered = q ? full.items.filter(item => (item.name || '').toLowerCase().includes(q)) : full.items;

  state.total.value = filtered.length;
  state.hasMore.value = null;
  state.directories.value = state.directoriesEnabled ? full.directories || [] : [];
  state.items.value = filtered.slice((state.page.value - 1) * state.pageSize, state.page.value * state.pageSize);
}

/** A page (or bare item array) returned by the host's `fetch` function, normalised, with `urlPrefix` applied. */
function _fromHost(
  result: BuilderImageBrowsePage | BuilderImageBrowseItem[] | null | undefined,
  urlPrefix?: string
): BuilderImageBrowsePage {
  const page: BuilderImageBrowsePage = Array.isArray(result) ? { items: result } : { items: [], ...(result ?? {}) };

  return _applyUrlPrefix({ ...page, items: (page.items ?? []).filter(item => !!item?.url) }, urlPrefix);
}

async function _loadServer(rt: BrowserRuntime): Promise<void> {
  const { state, config } = rt;

  state.loading.value = true;
  state.error.value = '';
  try {
    const request: BrowseRequestState = {
      page: state.page.value,
      pageSize: state.pageSize,
      query: state.query.value,
      path: state.path.value
    };
    const result =
      typeof config.fetch === 'function'
        ? _fromHost(await config.fetch(request), rt.options.urlPrefix)
        : await _fetchRaw(rt, { ...(config.params || {}), ...config.serverParams!(request) });

    state.items.value = result.items;
    state.directories.value = state.directoriesEnabled ? result.directories || [] : [];
    state.total.value = typeof result.total === 'number' ? result.total : null;
    state.hasMore.value = typeof result.hasMore === 'boolean' ? result.hasMore : null;
  } catch (err: any) {
    state.error.value = err?.message || 'error';
  } finally {
    state.loading.value = false;
  }
}

async function _loadClientPath(rt: BrowserRuntime): Promise<void> {
  const { state, config } = rt;

  state.loading.value = true;
  state.error.value = '';
  try {
    const cached = state.cache.get(state.path.value);
    const full = cached || (await _fetchRaw(rt, { ...(config.params || {}), path: state.path.value }));

    if (!cached) {
      state.cache.set(state.path.value, full);
    }

    _applyClientView(rt, full);
  } catch (err: any) {
    state.error.value = err?.message || 'error';
  } finally {
    state.loading.value = false;
  }
}

/** A bare function is the host's own listing: it pages and searches itself (server mode) and may return folders. */
function normalizeBrowseSource(
  source: BuilderImageBrowseConfig | BuilderImageBrowseFn | null
): BuilderImageBrowseConfig | null {
  return typeof source === 'function' ? { fetch: source, directories: true } : source;
}

export function useImageBrowser(
  source: BuilderImageBrowseConfig | BuilderImageBrowseFn | null,
  options: UseImageBrowserOptions = {}
) {
  const config = normalizeBrowseSource(source);
  const enabled = !!(config?.url || config?.fetch);
  const isServerMode = enabled && (typeof config?.fetch === 'function' || typeof config?.serverParams === 'function');
  const pageSize = config?.pageSize ?? 24;
  const directoriesEnabled = !!config?.directories;
  const searchable = config?.searchable !== false;

  const state: BrowserState = {
    page: ref(1),
    query: ref(''),
    path: ref(''),
    loading: ref(false),
    error: ref(''),
    items: ref([]),
    directories: ref([]),
    total: ref(null),
    hasMore: ref(null),
    pageSize,
    directoriesEnabled,
    // CLIENT mode only: full result per visited path, so folder switches and cleared searches do not refetch.
    cache: new Map()
  };

  const rt: BrowserRuntime = {
    config: config as BuilderImageBrowseConfig,
    options,
    extractor: config?.extractor || defaultExtractor,
    state
  };

  async function load(): Promise<void> {
    if (!enabled) {
      return;
    }

    await (isServerMode ? _loadServer(rt) : _loadClientPath(rt));
  }

  const _debouncedServerLoad = _.debounce(() => {
    state.page.value = 1;
    _loadServer(rt);
  }, 300);

  function setQuery(value: string): void {
    state.query.value = value;

    if (isServerMode) {
      _debouncedServerLoad();

      return;
    }

    // Client mode: re-filter the already-cached path immediately, no fetch.
    const cached = state.cache.get(state.path.value);

    state.page.value = 1;
    if (cached) {
      _applyClientView(rt, cached);
    }
  }

  function setPage(next: number): void {
    state.page.value = Math.max(1, next);
    if (isServerMode) {
      _loadServer(rt);

      return;
    }

    const cached = state.cache.get(state.path.value);

    if (cached) {
      _applyClientView(rt, cached);
    }
  }

  function nextPage(): void {
    setPage(state.page.value + 1);
  }

  function prevPage(): void {
    setPage(state.page.value - 1);
  }

  function enterDir(dirPath: string): Promise<void> {
    state.path.value = dirPath;
    state.page.value = 1;
    state.query.value = '';

    return load();
  }

  function upDir(): Promise<void> {
    const segments = state.path.value.split('/').filter(Boolean);

    segments.pop();

    return enterDir(segments.join('/'));
  }

  /** Call after an upload succeeds so the new file shows up next time Browse opens. */
  function refresh(): Promise<void> {
    state.cache.delete(state.path.value);

    return load();
  }

  const hasPrevPage = computed(() => state.page.value > 1);
  const hasNextPage = computed(() => {
    if (state.hasMore.value !== null) {
      return state.hasMore.value;
    }

    if (state.total.value !== null) {
      return state.page.value * pageSize < state.total.value;
    }

    return false;
  });
  const pageCount = computed(() =>
    state.total.value !== null ? Math.max(1, Math.ceil(state.total.value / pageSize)) : null
  );
  const atRoot = computed(() => !state.path.value);

  return {
    enabled,
    searchable,
    directoriesEnabled,

    page: state.page,
    query: state.query,
    path: state.path,
    pageSize,

    loading: state.loading,
    error: state.error,
    items: state.items,
    directories: state.directories,
    total: state.total,
    hasPrevPage,
    hasNextPage,
    pageCount,
    atRoot,

    load,
    setQuery,
    setPage,
    nextPage,
    prevPage,
    enterDir,
    upDir,
    refresh
  };
}
