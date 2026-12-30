// @ts-ignore
import * as _ from 'lodash-es';
import { ref, reactive, computed, inject, watch, onMounted, onServerPrefetch, getCurrentInstance } from 'vue';
import { isBrowser } from '../core/ssr';
import { useEditorMode } from './useEditorMode';
import { childrenRevOf } from './useBlock';
import { applyItems, applySingle } from '../core/dataSourceRows';
import { normalizeMapping, mapPayload, type IDataSourceMappingRow } from '../utils/dataSourceMapping';
import { readPaging, withPage, hasMorePages, type IDataSourcePaging } from '../utils/dataSourcePaging';
import { pickLocale } from '../utils/multiLang';
import { idleList, type IDataList, type TDataListState } from '../core/dataList';
import type {
  IBaseElement,
  IDataSourceConfig,
  IDataSourceRequest,
  TDataSourceRequestFn,
  TDataSourceFetchFn,
  IDataSourceFetchContext
} from '../core/interfaces';

export type { IDataList, TDataListState };

export const HEADERS_KEY = 'pb-data-source-headers';
export const REQUEST_FN_KEY = 'pb-data-source-request-fn';

/** The host's own transport for data-source requests (`dataSourceFetch` prop). */
export const FETCH_FN_KEY = 'pb-data-source-fetch';
/** Name of the query parameter that carries the page language, or false for none (`dataSourceLocaleParam` prop). */
export const LOCALE_PARAM_KEY = 'pb-data-source-locale-param';
/** The host's hand-over of server-fetched data to the browser (`dataSourceCache` prop). */
export const CACHE_KEY = 'pb-data-source-cache';

/**
 * Where the server leaves what a section fetched, for the browser to render the same rows on its first render.
 * The host makes it travel with the page (a store that is serialised into the HTML, for instance).
 */
export interface IDataSourceCache {
  get(key: string): unknown;
  set(key: string, payload: unknown): void;
  delete(key: string): void;
}

/** Opt-in language parameter (`dataSourceLocaleParam`): `true` adds `lang=<locale>`, a string names the parameter, `false` adds nothing. */
export function withLocaleParam(url: string, localeParam: string | boolean, locale: string | undefined): string {
  const param = localeParam === true ? 'lang' : typeof localeParam === 'string' ? localeParam : '';

  if (!locale || !param || new RegExp(`[?&]${param}=`).test(url)) {
    return url;
  }

  return `${url}${url.includes('?') ? '&' : '?'}${encodeURIComponent(param)}=${encodeURIComponent(locale)}`;
}

/** The response body: from the host's own transport when it gave one, else from `fetch`. */
export async function requestBody(
  request: IDataSourceRequest,
  fetchFn: TDataSourceFetchFn | null,
  context: IDataSourceFetchContext
): Promise<any> {
  if (typeof fetchFn === 'function') {
    // The host's own client (axios, GraphQL, a cache, an SSR-local call): globalThis.fetch is not used.
    return fetchFn(request, context);
  }

  const res = await fetch(request.url, { method: request.method, headers: request.headers });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText}`);
  }

  return res.json();
}

/** A section element, or a getter of it (`() => props.element`) for a section whose element prop can be replaced. */
export type TDataSourceElementSource = IBaseElement | (() => IBaseElement);

interface IDataSourceTarget {
  element: IBaseElement;
  config: IDataSourceConfig;
  url: string;
  path: string;
  mapping: IDataSourceMappingRow[];
  paging: IDataSourcePaging;
}

/**
 * The element's data-source settings, or null when it does not opt in or has no URL.
 * Reads the `data-source` tab bucket, falling back to the legacy `additional.dataSource.*` path of schemas
 * saved before the tab move. Call getData on the element: a detached method loses `this`.
 */
function resolveTarget(element: IBaseElement | null | undefined): IDataSourceTarget | null {
  if (!element) {
    return null;
  }

  const config: IDataSourceConfig | null =
    typeof (element as any).getDataSourceConfig === 'function' ? (element as any).getDataSourceConfig() : null;

  if (!config) {
    return null;
  }

  const getData = (path: string): any =>
    typeof (element as any).getData === 'function' ? (element as any).getData(path) : undefined;
  const url: string =
    getData('data-source.url') || getData('additional.dataSource.url') || getData('additional.data-source.url') || '';

  if (!url) {
    return null;
  }

  return {
    element,
    config,
    url,
    path:
      getData('data-source.path') ||
      getData('additional.dataSource.path') ||
      getData('additional.data-source.path') ||
      '',
    mapping: normalizeMapping(getData('data-source.mapping')),
    // Rows of a `single` response do not come in pages
    paging: readPaging(key => (config.mode === 'single' ? undefined : getData(`data-source.${key}`)))
  };
}

/**
 * Section-level data fetch; call after useBlock(props) in a render template's setup(). No-op in the editor.
 * In render mode with a URL set it fetches on mount (and in onServerPrefetch under SSR, returning the promise so
 * the server HTML holds real data), extracts via the JSON path and applies through the section's
 * IDataSourceConfig (or the default apply for known modes). With a `dataSourceCache` the server leaves the data
 * there and the browser renders it on its first render instead of fetching; without one the browser fetches on mount.
 * `dataSourceRequestFn` can mutate the request; `dataSourceHeaders` are merged in.
 *
 * Pass a getter (`useDataSource(() => props.element)`) when the host can replace the element under a mounted
 * section: the rows are then fetched into the new element, and a response that arrives for an element that has
 * since been replaced is dropped. A plain element is captured once.
 *
 * `list` is the loading / empty / error / "Load more" state of the rows (see `IDataList`). A failed request keeps
 * whatever rows the section already holds; with none, the list is empty and shows the error text (or the empty text).
 */
export function useDataSource(source: TDataSourceElementSource) {
  const loading = ref<boolean>(false);
  const error = ref<Error | null>(null);
  const editorMode = useEditorMode();
  // Settles when the server-side fetch is done and its rows are applied; already settled in the browser and in the editor.
  let ready: Promise<void> = Promise.resolve();

  if (editorMode.value) {
    return { loading, error, ready, list: idleList() };
  }

  const instance = getCurrentInstance();
  const currentElement = (): IBaseElement => (typeof source === 'function' ? source() : source);

  const headers = inject<Record<string, string>>(HEADERS_KEY, {});
  const requestFn = inject<TDataSourceRequestFn | null>(REQUEST_FN_KEY, null);
  const fetchFn = inject<TDataSourceFetchFn | null>(FETCH_FN_KEY, null);
  const localeParam = inject<string | boolean>(LOCALE_PARAM_KEY, false);
  const cache = inject<IDataSourceCache | null>(CACHE_KEY, null);

  const i18n = (): any => (instance?.proxy as any)?.$i18n;
  const currentLocale = (): string | undefined => i18n()?.locale;
  const cacheKey = (target: IDataSourceTarget, locale: string | undefined): string =>
    `${withLocaleParam(target.url, localeParam, locale)}#${target.path}`;

  const applyPayload = ({ element, config, mapping }: IDataSourceTarget, raw: any): void => {
    // The server caches the response as it came; the mapping runs here, on both sides, so they agree.
    const payload = mapPayload(raw, mapping, config.mode === 'single');

    if (config.apply) {
      config.apply(element, payload);
    } else if (config.mode === 'items' && config.childIdentifier) {
      applyItems(element, config.childIdentifier, payload);
    } else if (config.mode === 'single') {
      applySingle(element, payload);
    } else {
      console.warn('[PB][DataSource] No apply strategy for config:', config);
    }

    // Bump useBlock's reactive counter: the non-reactive SchemaElementList was just mutated after mount.
    childrenRevOf(element).value++;
  };

  // A section that saved a data source but no rows of its own still holds the sample rows of its default schema.
  // They are for the editor; a visitor never sees them, whatever the endpoint answers (or fails to).
  const dropSampleRows = (target: IDataSourceTarget | null): void => {
    const element = target?.element as any;

    if (target && target.config.mode !== 'single' && element.hasSampleRows?.()) {
      applyPayload({ ...target, mapping: [] }, []);
      element.forgetSampleRows();
    }
  };

  // The rows the section holds now, wherever it keeps them.
  const rowCount = (): number => {
    const element: any = currentElement();

    void childrenRevOf(element).value;

    const rowsKey = element?.getDataSourceConfig?.()?.rowsKey;

    if (rowsKey) {
      const rows = element.getData?.(`main.${rowsKey}`);

      return Array.isArray(rows) ? rows.length : 0;
    }

    const children: any[] = element?.getItems?.()?.list?.() ?? [];

    return children.filter(child => !child?.getProp?.('role')).length;
  };

  const settled = ref(false);
  const loadingMore = ref(false);
  const hasMore = ref(false);
  const added = ref({ count: 0, seq: 0 });
  // The rows fetched so far, as the endpoint sent them: "Load more" applies the whole run again, so every
  // section mode (child rows, a list in its own data, a custom apply) appends the same way.
  let loadedRows: unknown[] = [];
  let loadedPage = 1;
  let warned = false;

  const warnOnce = (err: unknown): void => {
    if (!warned) {
      warned = true;
      console.warn('[PB][DataSource] Fetch failed:', err);
    }
  };

  const dataText = (key: string): string => {
    const element: any = currentElement();
    const value = pickLocale(element?.getData?.(`data-source.${key}`), currentLocale(), i18n()?.fallbackLocale, '');

    return typeof value === 'string' ? value.trim() : '';
  };

  // Not a computed: the element's data is not reactive, so a cached target would outlive a changed URL.
  const currentTarget = (): IDataSourceTarget | null => resolveTarget(currentElement());

  const state = computed<TDataListState>(() => {
    if (!currentTarget()) {
      return 'idle';
    }

    if (rowCount() > 0) {
      return 'ready';
    }

    if (loading.value || !settled.value) {
      return 'loading';
    }

    return error.value ? 'error' : 'empty';
  });

  const columns = computed(() => parseInt(String((currentElement() as any)?.getData?.('main.columns'))) || 1);

  // Each fetch takes a number; only the latest one may write rows or settle loading/error, so a response that
  // outlives its element (or a superseded URL) is dropped.
  let latestFetch = 0;

  /** One request: the page's URL through the host's hooks, then the rows (after the JSON path) and the raw response. */
  const requestPage = async (
    target: IDataSourceTarget,
    page: number
  ): Promise<{ json: any; payload: any; locale: string | undefined }> => {
    const locale = currentLocale();

    let request: IDataSourceRequest = {
      url: withPage(withLocaleParam(target.url, localeParam, locale), target.paging, page),
      headers: { ...(headers || {}) },
      method: 'GET'
    };

    if (typeof requestFn === 'function') {
      request = await requestFn(request);
    }

    const json: any = await requestBody(request, fetchFn, {
      path: target.path,
      locale,
      ssr: !isBrowser,
      element: target.element
    });

    return { json, payload: target.path ? _.get(json, target.path) : json, locale };
  };

  const totalOf = (target: IDataSourceTarget, json: any): unknown =>
    target.paging.totalPath ? _.get(json, target.paging.totalPath) : undefined;

  const loadMore = async (): Promise<void> => {
    const target = resolveTarget(currentElement());

    if (!target || !hasMore.value || loadingMore.value) {
      return;
    }

    const mine = latestFetch;

    loadingMore.value = true;
    try {
      const { json, payload } = await requestPage(target, loadedPage + 1);

      if (mine !== latestFetch) {
        return;
      }

      const rows = Array.isArray(payload) ? payload : [];

      if (rows.length > 0) {
        loadedRows = [...loadedRows, ...rows];
        loadedPage += 1;
        applyPayload(target, loadedRows);
        added.value = { count: rows.length, seq: added.value.seq + 1 };
      }

      hasMore.value = hasMorePages(target.paging, rows.length, loadedRows.length, totalOf(target, json));
    } catch (err) {
      // The button stays: another click tries again.
      warnOnce(err);
    } finally {
      if (mine === latestFetch) {
        loadingMore.value = false;
      }
    }
  };

  const list = reactive({
    state,
    showList: computed(() => state.value !== 'empty' && state.value !== 'error'),
    hideSection: computed(
      () => dataText('empty-mode') === 'section' && (state.value === 'empty' || state.value === 'error')
    ),
    listAttrs: computed<Record<string, string>>(() =>
      loading.value || loadingMore.value || state.value === 'loading' ? { 'aria-busy': 'true' } : {}
    ),
    statusText: computed(() => (state.value === 'error' && dataText('error-text')) || dataText('empty-text')),
    skeletonColumns: columns,
    skeletonCount: computed(() => {
      const size = currentTarget()?.paging.pageSize ?? 0;

      return size > 0 ? Math.min(size, 12) : Math.max(columns.value, 3);
    }),
    paging: computed(() => !!currentTarget()?.paging.pageParam),
    hasMore,
    loadingMore,
    loadMoreText: computed(() => dataText('load-more-text')),
    added,
    loadMore
  }) as unknown as IDataList;

  const performFetch = async (target: IDataSourceTarget | null): Promise<void> => {
    const mine = ++latestFetch;
    const isLatest = (): boolean => mine === latestFetch;

    dropSampleRows(target);

    if (!target) {
      loading.value = false;
      settled.value = true;

      return;
    }

    loading.value = true;
    error.value = null;
    loadingMore.value = false;
    try {
      const { json, payload, locale } = await requestPage(target, 1);

      if (!isLatest()) {
        return;
      }

      if (payload == null) {
        console.warn(`[PB][DataSource] Path "${target.path}" missed in response`);

        return;
      }

      applyPayload(target, payload);

      loadedRows = Array.isArray(payload) ? payload : [];
      loadedPage = 1;
      hasMore.value = hasMorePages(target.paging, loadedRows.length, loadedRows.length, totalOf(target, json));

      if (!isBrowser) {
        const key = cacheKey(target, locale);

        cache?.set(key, payload);

        if (target.paging.totalPath) {
          cache?.set(`${key}#total`, totalOf(target, json));
        }
      }
    } catch (err) {
      if (isLatest()) {
        error.value = err as Error;
      }

      warnOnce(err);
    } finally {
      if (isLatest()) {
        loading.value = false;
        settled.value = true;
      }
    }
  };

  // Before the first render, on the server and in the browser alike.
  dropSampleRows(resolveTarget(currentElement()));

  // SSR: the server renders only after this promise resolves.
  onServerPrefetch(() => {
    ready = performFetch(resolveTarget(currentElement()));

    return ready;
  });

  // Browser: the rows the server rendered, applied before the first render so hydration meets the same markup.
  // Taken once - a later visit to the page fetches.
  let adopted = false;

  if (isBrowser && cache) {
    const adoptable = resolveTarget(currentElement());

    if (adoptable) {
      const key = cacheKey(adoptable, currentLocale());
      const payload = cache.get(key);

      if (payload != null) {
        applyPayload(adoptable, payload);
        loadedRows = Array.isArray(payload) ? payload : [];
        hasMore.value = hasMorePages(adoptable.paging, loadedRows.length, loadedRows.length, cache.get(`${key}#total`));
        cache.delete(key);
        cache.delete(`${key}#total`);
        settled.value = true;
        adopted = true;
      }
    }
  }

  // Client: fetch after mount, unless the server's data was just adopted
  onMounted(() => {
    if (!isBrowser || adopted) {
      return;
    }

    performFetch(resolveTarget(currentElement()));
  });

  // The host replaced the element under the mounted section, or changed its data-source url/path: fetch into the
  // element that is current now.
  if (isBrowser) {
    watch(
      [
        currentElement,
        () => {
          const next = resolveTarget(currentElement());

          return next ? `${next.url}#${next.path}` : '';
        }
      ],
      () => {
        if (!editorMode.value) {
          performFetch(resolveTarget(currentElement()));
        }
      }
    );
  }

  return {
    loading,
    error,
    list,
    get ready(): Promise<void> {
      return ready;
    }
  };
}
