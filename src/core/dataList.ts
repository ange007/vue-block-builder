import { reactive } from 'vue';

/** What a list section draws around its rows. `idle`: no data source (or the editor): the section draws as it always did. */
export type TDataListState = 'idle' | 'loading' | 'empty' | 'error' | 'ready';

/**
 * The data-list state of a section, for its template: bind `listAttrs` and `showList` to the list, `hideSection` to
 * the section, and hand the whole object to `<pb-data-list-state>`.
 */
export interface IDataList {
  state: TDataListState;
  /** False once the request settled with nothing to show (empty or failed). */
  showList: boolean;
  /** The author chose to hide the whole section when it has no rows. */
  hideSection: boolean;
  /** `aria-busy` while the client fetches. */
  listAttrs: Record<string, string>;
  /** The empty text (the error text for a failed request, when there is one) in the page language; '' = nothing to draw. */
  statusText: string;
  /** Skeleton placeholders: how many, in how many columns. */
  skeletonCount: number;
  skeletonColumns: number;
  /** Paging is on (a page parameter is set). */
  paging: boolean;
  hasMore: boolean;
  loadingMore: boolean;
  /** The author's "Load more" label in the page language; '' = the builder's own. */
  loadMoreText: string;
  /** How many rows the last "Load more" added; `seq` changes on every load, so an equal count is announced again. */
  added: { count: number; seq: number };
  loadMore: () => Promise<void>;
}

export function idleList(): IDataList {
  return reactive({
    state: 'idle',
    showList: true,
    hideSection: false,
    listAttrs: {},
    statusText: '',
    skeletonCount: 0,
    skeletonColumns: 1,
    paging: false,
    hasMore: false,
    loadingMore: false,
    loadMoreText: '',
    added: { count: 0, seq: 0 },
    loadMore: () => Promise.resolve()
  }) as IDataList;
}
