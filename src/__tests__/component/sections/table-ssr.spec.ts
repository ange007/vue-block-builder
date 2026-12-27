import { describe, it, expect, vi } from 'vitest';

import { renderPage } from '../ssrRenderPage';

const table = (main: Record<string, unknown>, extra: Record<string, unknown> = {}) => [
  { identifier: 'table', data: { main, ...extra } }
];

describe('table, server render', () => {
  const columns = [
    { key: 'city', header: 'City' },
    { key: 'price', header: 'Price from', format: 'currency', currency: 'USD' },
    { key: 'page', header: 'Page', format: 'link', 'link-text': 'Open' }
  ];

  it('is a real table with column headers, a row header and one row per line', async () => {
    const html = await renderPage(table({ columns, rows: 'Kyiv | 1200 | /en/kyiv\nLviv | 900 | /en/lviv' }));

    expect(html).toMatch(/<th scope="col"[^>]*>\s*City\s*<\/th>/);
    expect(html).toMatch(/<th scope="row"[^>]*>Kyiv<\/th>/);
    expect(html).toContain('$1,200');
    expect(html).toContain('$900');
    expect(html).toContain('<a href="/en/lviv">Open</a>');
  });

  it('keeps the first column a plain cell when the row-header option is off', async () => {
    const html = await renderPage(table({ columns, rows: 'Kyiv | 1 | /a', 'row-header': false }));

    expect(html).not.toContain('scope="row"');
  });

  it('shows the caption, or names the table by its title for assistive technology', async () => {
    const withCaption = await renderPage(table({ columns, rows: 'Kyiv | 1 | /a', caption: 'Prices, 2026' }));
    const withTitle = await renderPage(table({ columns, rows: 'Kyiv | 1 | /a', title: 'City prices' }));

    expect(withCaption).toMatch(/<caption class="pb-table__caption">\s*Prices, 2026\s*<\/caption>/);
    expect(withTitle).toMatch(/<caption class="pb-ds-sr">\s*City prices\s*<\/caption>/);
  });

  it('adds zebra stripes and a sticky header only when asked', async () => {
    const plain = await renderPage(table({ columns, rows: 'Kyiv | 1 | /a' }));
    const styled = await renderPage(table({ columns, rows: 'Kyiv | 1 | /a', striped: true, 'sticky-header': true }));

    expect(plain).not.toContain('pb-table--striped');
    expect(plain).not.toContain('pb-table-wrap--sticky');
    expect(styled).toContain('pb-table--striped');
    expect(styled).toContain('pb-table-wrap--sticky');
  });

  it('draws a link cell with an unsafe address as text', async () => {
    const html = await renderPage(table({ columns, rows: 'Kyiv | 1 | javascript:alert(1)' }));

    expect(html).not.toContain('javascript:');
    expect(html).not.toContain('<a ');
  });

  it('fills {locale} in a link cell with the page language', async () => {
    const html = await renderPage(table({ columns, rows: 'Kyiv | 1 | /{locale}/kyiv' }));

    expect(html).toContain('<a href="/en/kyiv">Open</a>');
  });

  it('draws the rows of a data source, mapped to the column keys, in the server markup', async () => {
    const dataSourceFetch = vi.fn().mockResolvedValue([{ name: 'Odesa', from: 750, href: '/en/odesa' }]);
    const html = await renderPage(
      table(
        { columns },
        {
          'data-source': {
            url: '/api/prices',
            mapping: [
              { from: 'name', to: 'city' },
              { from: 'from', to: 'price' },
              { from: 'href', to: 'page' }
            ]
          }
        }
      ),
      { dataSourceFetch }
    );

    expect(html).toMatch(/<th scope="row"[^>]*>Odesa<\/th>/);
    expect(html).toContain('$750');
    expect(html).toContain('<a href="/en/odesa">Open</a>');
  });

  it('draws no table, only the empty text, for a source that answers nothing', async () => {
    const dataSourceFetch = vi.fn().mockResolvedValue([]);
    const html = await renderPage(
      table({ columns, title: 'Prices' }, { 'data-source': { url: '/api/prices', 'empty-text': 'No prices yet' } }),
      { dataSourceFetch }
    );

    expect(html).toContain('No prices yet');
    expect(html).not.toContain('<table');
  });

  it('draws nothing for an empty source, and no sample rows', async () => {
    const dataSourceFetch = vi.fn().mockResolvedValue([]);
    const html = await renderPage(table({ columns }, { 'data-source': { url: '/api/prices' } }), { dataSourceFetch });

    expect(html).not.toContain('<table');
    expect(html).not.toContain('<td');
  });
});
