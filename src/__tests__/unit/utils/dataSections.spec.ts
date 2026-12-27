import { describe, it, expect } from 'vitest';
import {
  formatCell,
  normalizeLinkItems,
  normalizeTableColumns,
  normalizeTableRows,
  parseMark,
  resolveItemHref
} from '../../../utils/dataSections';

// Intl writes a no-break or narrow space between a number and its symbol; a test reads them as one plain space.
const plain = (value: string): string => value.replace(/[\u00a0\u202f]/g, ' ');

const column = (patch: Record<string, unknown>) =>
  normalizeTableColumns([{ key: 'v', header: 'V', ...patch }], { locale: 'en' })[0];

describe('the address of a link', () => {
  it.each([
    ['a path', '/en/okhorona/kyiv', '/en/okhorona/kyiv'],
    ['a full address', 'https://example.com/a?b=1', 'https://example.com/a?b=1'],
    ['mailto', 'mailto:hi@example.com', 'mailto:hi@example.com']
  ])('%s is kept', (_name, input, expected) => {
    expect(resolveItemHref(input)).toBe(expected);
  });

  it.each([
    ['javascript:', 'javascript:alert(1)'],
    ['javascript: with a hidden tab', 'java\tscript:alert(1)'],
    ['data:text/html', 'data:text/html,<script>alert(1)</script>'],
    ['empty', '   ']
  ])('%s is refused', (_name, input) => {
    expect(resolveItemHref(input)).toBeUndefined();
  });

  it('a link item with an unsafe address is kept as text without an address', () => {
    const [item] = normalizeLinkItems([{ label: 'Evil', url: 'javascript:alert(1)' }], { locale: 'en' });

    expect(item).toMatchObject({ label: 'Evil', href: undefined });
  });

  it('a link item without a label is dropped', () => {
    expect(normalizeLinkItems([{ url: '/a' }, { label: '  ', url: '/b' }], { locale: 'en' })).toEqual([]);
  });

  it('an item takes its label and badge in the page language', () => {
    const [item] = normalizeLinkItems(
      [{ label: { en: 'Kyiv', uk: 'Київ' }, badge: { en: '3 firms', uk: '3 фірми' } }],
      {
        locale: 'uk'
      }
    );

    expect(item).toMatchObject({ label: 'Київ', badge: '3 фірми' });
  });
});

describe('a comparison value', () => {
  it.each([
    ['check', 'yes'],
    ['Yes', 'yes'],
    ['✓', 'yes'],
    [true, 'yes'],
    ['cross', 'no'],
    ['✗', 'no'],
    [false, 'no'],
    ['dash', 'none'],
    ['-', 'none'],
    ['', 'none'],
    [undefined, 'none']
  ])('%s is read as %s', (input, kind) => {
    expect(parseMark(input, { locale: 'en' }).kind).toBe(kind);
  });

  it('any other value is short text, kept as typed', () => {
    expect(parseMark('from 5 days', { locale: 'en' })).toEqual({ kind: 'text', text: 'from 5 days' });
  });
});

describe('table cells', () => {
  it.each([
    ['en', 'USD', 1200, '$1,200'],
    ['de', 'EUR', 1200, '1.200 €'],
    ['uk', 'UAH', 1200.5, '1 200,50 ₴']
  ])('a currency in %s is written the way %s is written there', (locale, currency, value, expected) => {
    const cell = formatCell(value, column({ format: 'currency', currency }), { locale });

    expect(plain(cell.text)).toBe(expected);
  });

  it.each([
    ['en', '1,234,567.5'],
    ['uk', '1 234 567,5'],
    ['de', '1.234.567,5']
  ])('a number in %s is grouped and separated the way it is written there', (locale, expected) => {
    expect(plain(formatCell(1234567.5, column({ format: 'number' }), { locale }).text)).toBe(expected);
  });

  it('a number typed as text with a comma is read as a number', () => {
    expect(formatCell('1 200,5', column({ format: 'number' }), { locale: 'en' }).text).toBe('1,200.5');
  });

  it('decimals fixes the fraction digits', () => {
    expect(formatCell(12, column({ format: 'number', decimals: 2 }), { locale: 'en' }).text).toBe('12.00');
  });

  it('a value that is not a number stays as typed', () => {
    expect(formatCell('on request', column({ format: 'currency', currency: 'EUR' }), { locale: 'en' }).text).toBe(
      'on request'
    );
  });

  it('an unknown currency code shows the number and the code instead of failing', () => {
    expect(formatCell(5, column({ format: 'currency', currency: 'not-a-code' }), { locale: 'en' }).text).toBe(
      '5 NOT-A-CODE'
    );
  });

  it('a mistyped page language falls back to English', () => {
    expect(formatCell(1234.5, column({ format: 'number' }), { locale: 'not a locale' }).text).toBe('1,234.5');
  });

  it('a link cell is a link with the column text when the value is only an address', () => {
    const cell = formatCell('/prices/kyiv', column({ format: 'link', 'link-text': 'Details' }), { locale: 'en' });

    expect(cell).toMatchObject({ kind: 'link', text: 'Details', href: '/prices/kyiv' });
  });

  it('a link cell takes its own text from an object value', () => {
    const cell = formatCell({ label: 'Kyiv', url: '/k' }, column({ format: 'link' }), { locale: 'en' });

    expect(cell).toMatchObject({ kind: 'link', text: 'Kyiv', href: '/k' });
  });

  it('a link cell with an unsafe address is not a link', () => {
    const cell = formatCell('javascript:alert(1)', column({ format: 'link' }), { locale: 'en' });

    expect(cell.kind).toBe('text');
    expect(cell.href).toBeUndefined();
  });

  it('text lines are matched to the columns in order', () => {
    const columns = normalizeTableColumns(
      [
        { key: 'city', header: 'City' },
        { key: 'price', header: 'Price' }
      ],
      { locale: 'en' }
    );

    expect(normalizeTableRows('Kyiv | 100\n\nLviv | 80', columns, { locale: 'en' })).toEqual([
      { city: 'Kyiv', price: '100' },
      { city: 'Lviv', price: '80' }
    ]);
  });

  it('a column without a key is dropped', () => {
    expect(normalizeTableColumns([{ header: 'No key' }], { locale: 'en' })).toEqual([]);
  });

  it('numbers align right and text left unless the column says otherwise', () => {
    const columns = normalizeTableColumns(
      [
        { key: 'a', format: 'text' },
        { key: 'b', format: 'number' },
        { key: 'c', format: 'number', align: 'center' }
      ],
      { locale: 'en' }
    );

    expect(columns.map(c => c.align)).toEqual(['left', 'right', 'center']);
  });
});
