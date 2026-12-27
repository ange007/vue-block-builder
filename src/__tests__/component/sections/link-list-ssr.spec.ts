import { describe, it, expect, vi } from 'vitest';

import { renderPage } from '../ssrRenderPage';

const linkList = (main: Record<string, unknown>, extra: Record<string, unknown> = {}) => [
  { identifier: 'link-list', data: { main, ...extra } }
];

describe('link-list, server render', () => {
  const items = [
    { label: 'Kyiv', url: '/en/okhorona/kyiv', badge: '124 firms' },
    { label: 'Lviv', url: '/en/okhorona/lviv' }
  ];

  it('draws one link per item with its address and badge in the server markup', async () => {
    const html = await renderPage(linkList({ title: 'Popular cities', items }));

    expect(html).toContain('<a href="/en/okhorona/kyiv"');
    expect(html).toContain('<a href="/en/okhorona/lviv"');
    expect(html).toMatch(/pb-link-list__badge">124 firms</);
    expect(html).toMatch(/<nav[^>]*aria-labelledby="[^"]+"/);
  });

  it('draws an item with an unsafe address as text with no link', async () => {
    const html = await renderPage(linkList({ items: [{ label: 'Evil', url: 'javascript:alert(1)' }] }));

    expect(html).toContain('Evil');
    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('<a ');
  });

  it('puts the chosen number of columns into the grid', async () => {
    const html = await renderPage(linkList({ columns: '5', items }));

    expect(html).toContain('--pb-link-list-cols:5');
  });

  it('draws the show-all link when it has an address, with a default text', async () => {
    const html = await renderPage(linkList({ items, 'show-all-url': '/en/okhorona' }));

    expect(html).toMatch(/<a href="\/en\/okhorona"[^>]*>Show all<\/a>/);
  });

  it('draws no show-all link without an address', async () => {
    const html = await renderPage(linkList({ items, 'show-all-label': 'All cities' }));

    expect(html).not.toContain('All cities');
  });

  it('draws nothing for a list with no links', async () => {
    const html = await renderPage(linkList({ title: 'Popular cities' }));

    expect(html).not.toContain('<section');
    expect(html).not.toContain('Popular cities');
  });

  it('draws the rows of a data source, mapped to the item fields, in the server markup', async () => {
    const dataSourceFetch = vi.fn().mockResolvedValue({
      data: [{ name: 'Odesa', slug: '/en/okhorona/odesa', firms: '87 firms' }]
    });
    const html = await renderPage(
      linkList(
        {},
        {
          'data-source': {
            url: '/api/cities',
            path: 'data',
            mapping: [
              { from: 'name', to: 'label' },
              { from: 'slug', to: 'url' },
              { from: 'firms', to: 'badge' }
            ]
          }
        }
      ),
      { dataSourceFetch }
    );

    expect(dataSourceFetch).toHaveBeenCalledTimes(1);
    expect(html).toContain('<a href="/en/okhorona/odesa"');
    expect(html).toContain('Odesa');
    expect(html).toContain('87 firms');
  });

  it('draws no links when the data source fails, and never rows of its own', async () => {
    const dataSourceFetch = vi.fn().mockRejectedValue(new Error('down'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const html = await renderPage(linkList({}, { 'data-source': { url: '/api/cities' } }), { dataSourceFetch });

    warn.mockRestore();

    expect(html).not.toContain('<ul');
    expect(html).not.toContain('<a ');
  });

  it('says what the author wrote when the data source answers nothing', async () => {
    const html = await renderPage(
      linkList({ title: 'Popular cities' }, { 'data-source': { url: '/api/cities', 'empty-text': 'No cities yet' } }),
      { dataSourceFetch: vi.fn().mockResolvedValue([]) }
    );

    expect(html).toContain('No cities yet');
    expect(html).not.toContain('<ul');
  });

  it('hides the whole section when the data source answers nothing and the author chose to', async () => {
    const html = await renderPage(
      linkList({ title: 'Popular cities' }, { 'data-source': { url: '/api/cities', 'empty-mode': 'section' } }),
      { dataSourceFetch: vi.fn().mockResolvedValue([]) }
    );

    expect(html).not.toContain('Popular cities');
  });

  it('fills {locale} in an address with the page language', async () => {
    const html = await renderPage(linkList({ items: [{ label: 'Kyiv', url: '/{locale}/okhorona/kyiv' }] }));

    expect(html).toContain('<a href="/en/okhorona/kyiv"');
  });

  it('gives every address to the host resolve-url hook', async () => {
    const resolveUrl = vi.fn((url: string) => `/v2${url}`);
    const html = await renderPage(linkList({ items, 'show-all-url': '/en/okhorona' }), { resolveUrl });

    expect(html).toContain('<a href="/v2/en/okhorona/kyiv"');
    expect(html).toContain('<a href="/v2/en/okhorona"');
  });
});
