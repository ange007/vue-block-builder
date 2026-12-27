export interface IDataSourcePaging {
  /** Query parameter that carries the page number; empty = no paging. */
  pageParam: string;
  /** Query parameter that carries the page size; empty = the endpoint chooses the size. */
  limitParam: string;
  /** Rows per page: sent as `limitParam` and used to tell a short (last) page from a full one. 0 = unknown. */
  pageSize: number;
  /** JSON path of the total number of rows in the response; empty = judge by the page length. */
  totalPath: string;
}

/** The paging settings of the `data-source` tab; `pageParam` is the opt-in switch. */
export function readPaging(read: (key: string) => unknown): IDataSourcePaging {
  const text = (key: string): string => (typeof read(key) === 'string' ? (read(key) as string).trim() : '');
  const size = Number(read('page-size'));

  return {
    pageParam: text('page-param'),
    limitParam: text('limit-param'),
    pageSize: Number.isFinite(size) && size > 0 ? Math.floor(size) : 0,
    totalPath: text('total-path')
  };
}

/** Sets a query parameter, replacing one the URL already has. */
export function setQueryParam(url: string, name: string, value: string | number): string {
  const hashAt = url.indexOf('#');
  const hash = hashAt >= 0 ? url.slice(hashAt) : '';
  const base = hashAt >= 0 ? url.slice(0, hashAt) : url;
  const [path, query = ''] = base.split(/\?(.*)/s);
  const pairs = query.split('&').filter(pair => pair && decodeURIComponent(pair.split('=')[0]) !== name);

  pairs.push(`${encodeURIComponent(name)}=${encodeURIComponent(String(value))}`);

  return `${path}?${pairs.join('&')}${hash}`;
}

/** The URL of one page: the page number, and the page size when the endpoint takes one. */
export function withPage(url: string, paging: IDataSourcePaging, page: number): string {
  if (!paging.pageParam) {
    return url;
  }

  const paged = setQueryParam(url, paging.pageParam, page);

  return paging.limitParam && paging.pageSize ? setQueryParam(paged, paging.limitParam, paging.pageSize) : paged;
}

/**
 * Whether another page can exist: the total when the response carries one, else a full page (a short page is
 * the last), else any non-empty page (an empty one ends it).
 */
export function hasMorePages(paging: IDataSourcePaging, pageRows: number, loadedRows: number, total: unknown): boolean {
  if (!paging.pageParam || pageRows === 0) {
    return false;
  }

  const totalRows = Number(total);

  if (total != null && total !== '' && Number.isFinite(totalRows)) {
    return loadedRows < totalRows;
  }

  return paging.pageSize > 0 ? pageRows >= paging.pageSize : true;
}
