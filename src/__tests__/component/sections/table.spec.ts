// @vitest-environment jsdom
import { describe, test, expect, vi, afterEach } from 'vitest';
import { flushPromises } from '@vue/test-utils';

import { ADAPTERS, mountSections, respond } from './mountDataSection';

const columns = [
  { key: 'city', header: 'City' },
  { key: 'price', header: 'Price from', format: 'currency', currency: 'UAH' },
  { key: 'firms', header: 'Firms', format: 'number' }
];

afterEach(() => {
  vi.unstubAllGlobals();
});

describe.each(ADAPTERS)('table fed by an endpoint, %s render', adapter => {
  test('draws one row per endpoint row, mapped to the column keys', async () => {
    respond({ data: [{ name: 'Lviv', from: 800, count: 12 }] });
    const page = await mountSections(
      [
        {
          identifier: 'table',
          data: {
            main: { columns },
            'data-source': {
              url: '/api/prices',
              path: 'data',
              mapping: [
                { from: 'name', to: 'city' },
                { from: 'from', to: 'price' },
                { from: 'count', to: 'firms' }
              ]
            }
          }
        }
      ],
      { adapter }
    );

    await vi.waitFor(() => expect(page.findAll('tbody tr')).toHaveLength(1));
    const cells = page.findAll('tbody tr > *').map(cell => cell.text());

    expect(cells[0]).toBe('Lviv');
    expect(cells[2]).toBe('12');
  });

  test('formats a currency and a number in the language of the page', async () => {
    respond({ data: [{ city: 'Kyiv', price: 1200.5, firms: 1234567 }] });
    const page = await mountSections(
      [{ identifier: 'table', data: { main: { columns }, 'data-source': { url: '/api/prices', path: 'data' } } }],
      { adapter, locale: 'uk' }
    );

    await vi.waitFor(() => expect(page.findAll('tbody tr')).toHaveLength(1));
    const cells = page.findAll('tbody tr > *').map(cell => cell.text().replace(/[\u00a0\u202f]/g, ' '));

    expect(cells[1]).toBe('1 200,50 ₴');
    expect(cells[2]).toBe('1 234 567');
  });
});

describe('table in the editor', () => {
  test('does not fetch its data source', async () => {
    const fetchSpy = respond({ data: [{ city: 'Never' }] });
    const page = await mountSections(
      [
        {
          identifier: 'table',
          data: { main: { columns, rows: 'Kyiv | 1 | 2' }, 'data-source': { url: '/api/x', path: 'data' } }
        }
      ],
      { editor: true }
    );

    await vi.waitFor(() => expect(page.findAll('section')).toHaveLength(1));
    await flushPromises();

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(page.text()).toContain('Kyiv');
  });
});
