import { describe, it, expect } from 'vitest';
import { setQueryParam, withPage, hasMorePages, readPaging } from '../../../utils/dataSourcePaging';

const paging = (over: Record<string, unknown> = {}) => readPaging(key => ({ 'page-param': 'page', ...over })[key]);

describe('data-source paging', () => {
  it('sets a query parameter on a URL with and without a query, replacing one that is there', () => {
    expect(setQueryParam('/api/rows', 'page', 2)).toBe('/api/rows?page=2');
    expect(setQueryParam('/api/rows?kind=a', 'page', 2)).toBe('/api/rows?kind=a&page=2');
    expect(setQueryParam('/api/rows?page=1&kind=a', 'page', 3)).toBe('/api/rows?kind=a&page=3');
  });

  it('adds the page size only when a limit parameter and a size are both set', () => {
    expect(withPage('/r', paging({ 'limit-param': 'limit', 'page-size': 5 }), 2)).toBe('/r?page=2&limit=5');
    expect(withPage('/r', paging({ 'limit-param': 'limit' }), 2)).toBe('/r?page=2');
    expect(
      withPage(
        '/r',
        readPaging(() => undefined),
        2
      )
    ).toBe('/r');
  });

  it('a short page is the last one, a full page is not', () => {
    expect(hasMorePages(paging({ 'page-size': 5 }), 3, 3, undefined)).toBe(false);
    expect(hasMorePages(paging({ 'page-size': 5 }), 5, 5, undefined)).toBe(true);
  });

  it('the total, when the response has one, decides over the page length', () => {
    expect(hasMorePages(paging({ 'page-size': 5 }), 2, 2, 4)).toBe(true);
    expect(hasMorePages(paging({ 'page-size': 5 }), 5, 4, 4)).toBe(false);
  });

  it('an empty page ends the run, and without a page parameter there is no run', () => {
    expect(hasMorePages(paging(), 0, 4, undefined)).toBe(false);
    expect(
      hasMorePages(
        readPaging(() => undefined),
        5,
        5,
        undefined
      )
    ).toBe(false);
  });
});
