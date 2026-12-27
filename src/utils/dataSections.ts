import { safeUrl } from '../core/sanitize';
import { pickLocale } from './multiLang';

/*
 * Pure helpers behind the `link-list`, `comparison` and `table` sections: they turn what a page saved (or an endpoint
 * answered) into the plain rows the templates draw. No Vue, no reactivity.
 */

/** The page language the way a section reads it: the exact locale, then the fallback, as `pickLocale` takes them. */
export interface ILocaleContext {
  locale?: string;
  fallback?: string;
  /** The builder's link pipeline (`useBlock().linkUrl`: `{locale}`, the host's `resolve-url`, the sanitiser). */
  linkUrl?: (url: unknown) => string | undefined;
}

const text = (value: unknown, ctx: ILocaleContext): string => {
  const picked = pickLocale(value, ctx.locale, ctx.fallback, '');

  return picked == null || typeof picked === 'object' ? '' : String(picked).trim();
};

/**
 * THE call site for the address of every link these sections draw: the builder's link pipeline when the template
 * handed it over (`{locale}`, the host's `resolve-url`, then the safe-address check), the safe-address check alone
 * otherwise.
 */
export function resolveItemHref(url: unknown, ctx: ILocaleContext = {}): string | undefined {
  return ctx.linkUrl ? ctx.linkUrl(url) : safeUrl(url);
}

/** Words the sections print themselves (not page content); a page can override each with its own setting. */
const WORDS: Record<string, Record<string, string>> = {
  en: { yes: 'Yes', no: 'No', none: 'Not specified', recommended: 'Recommended', 'show-all': 'Show all' },
  uk: { yes: 'Так', no: 'Ні', none: 'Не вказано', recommended: 'Рекомендуємо', 'show-all': 'Показати всі' }
};

export function wordFor(key: string, ctx: ILocaleContext): string {
  const lang = (ctx.locale ?? '').toLowerCase().split(/[-_]/)[0];

  return (WORDS[lang] ?? WORDS.en)[key] ?? WORDS.en[key] ?? '';
}

// ---------------------------------------------------------------- link-list

export interface ILinkItem {
  label: string;
  /** The address as saved: a template hands it to `linkAttrs` for the router click. */
  url: string;
  /** A safe address, or undefined: the item is then drawn as plain text. */
  href?: string;
  badge: string;
  icon: string;
}

export function normalizeLinkItems(raw: unknown, ctx: ILocaleContext): ILinkItem[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw
    .filter(row => row && typeof row === 'object')
    .map(row => ({
      label: text(row.label, ctx),
      url: text(row.url, ctx),
      href: resolveItemHref(text(row.url, ctx), ctx),
      badge: text(row.badge, ctx),
      icon: text(row.icon, ctx)
    }))
    .filter(item => item.label !== '');
}

// --------------------------------------------------------------- comparison

export type TMarkKind = 'yes' | 'no' | 'none' | 'text';

export interface IComparisonColumn {
  title: string;
  note: string;
  highlight: boolean;
  /** Position in the saved list: a row's values are matched to columns by it. */
  index: number;
}

export interface IComparisonCell {
  kind: TMarkKind;
  text: string;
}

export interface IComparisonRow {
  criterion: string;
  cells: IComparisonCell[];
}

const YES = new Set(['check', 'yes', 'true', '+', '✓', '✔', 'y']);
const NO = new Set(['cross', 'no', 'false', '✗', '✘', '×', 'x']);
const NONE = new Set(['', '-', '–', '—', 'dash', 'none']);

/** A saved value as a mark: a word or symbol for a check, a cross or a dash, anything else is short text. */
export function parseMark(value: unknown, ctx: ILocaleContext): IComparisonCell {
  if (value === true) {
    return { kind: 'yes', text: '' };
  }

  if (value === false) {
    return { kind: 'no', text: '' };
  }

  const plain = text(value, ctx);
  const token = plain.toLowerCase();

  if (YES.has(token)) {
    return { kind: 'yes', text: '' };
  }

  if (NO.has(token)) {
    return { kind: 'no', text: '' };
  }

  if (NONE.has(token)) {
    return { kind: 'none', text: '' };
  }

  return { kind: 'text', text: plain };
}

export function normalizeComparisonColumns(raw: unknown, ctx: ILocaleContext): IComparisonColumn[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw
    .map((col, index) => ({
      title: col && typeof col === 'object' ? text(col.title, ctx) : '',
      note: col && typeof col === 'object' ? text(col.note, ctx) : '',
      highlight: !!col && typeof col === 'object' && (col.highlight === true || col.highlight === 'true'),
      index
    }))
    .filter(col => col.title !== '');
}

/** The values of a row: one per line of a text area, or an array (a hand-written schema, an endpoint). */
function rowValues(raw: unknown, ctx: ILocaleContext): unknown[] {
  const picked = Array.isArray(raw) ? raw : pickLocale(raw, ctx.locale, ctx.fallback, '');

  if (Array.isArray(picked)) {
    return picked;
  }

  return typeof picked === 'string' ? picked.split(/\r?\n/) : [];
}

export function normalizeComparisonRows(
  raw: unknown,
  columns: IComparisonColumn[],
  ctx: ILocaleContext
): IComparisonRow[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw
    .filter(row => row && typeof row === 'object')
    .map(row => {
      const values = rowValues(row.values, ctx);

      return {
        criterion: text(row.criterion, ctx),
        cells: columns.map(col => parseMark(values[col.index], ctx))
      };
    })
    .filter(row => row.criterion !== '');
}

// --------------------------------------------------------------------- table

export type TTableFormat = 'text' | 'number' | 'currency' | 'link';
export type TTableAlign = 'left' | 'center' | 'right';

export interface ITableColumn {
  key: string;
  header: string;
  align: TTableAlign;
  format: TTableFormat;
  currency: string;
  decimals: number | null;
  linkText: string;
}

export interface ITableCell {
  kind: 'text' | 'link';
  text: string;
  href?: string;
  /** The address as saved (a link cell). */
  url?: string;
}

const FORMATS: TTableFormat[] = ['text', 'number', 'currency', 'link'];
const ALIGNS: TTableAlign[] = ['left', 'center', 'right'];

export function normalizeTableColumns(raw: unknown, ctx: ILocaleContext): ITableColumn[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw
    .filter(col => col && typeof col === 'object')
    .map(col => {
      const format: TTableFormat = FORMATS.includes(col.format) ? col.format : 'text';
      const decimals = col.decimals === '' || col.decimals == null ? NaN : Number(col.decimals);

      return {
        key: String(col.key ?? '').trim(),
        header: text(col.header, ctx),
        align: ALIGNS.includes(col.align)
          ? (col.align as TTableAlign)
          : format === 'number' || format === 'currency'
            ? 'right'
            : 'left',
        format,
        currency: String(col.currency ?? '')
          .trim()
          .toUpperCase(),
        decimals: Number.isInteger(decimals) && decimals >= 0 && decimals <= 10 ? decimals : null,
        linkText: text(col['link-text'], ctx)
      };
    })
    .filter(col => col.key !== '');
}

/** The rows of a table: objects keyed by column key, or text lines (`a | b | c`) matched to the columns in order. */
export function normalizeTableRows(
  raw: unknown,
  columns: ITableColumn[],
  ctx: ILocaleContext
): Array<Record<string, unknown>> {
  const source: unknown = typeof raw === 'string' ? raw.split(/\r?\n/).filter(line => line.trim() !== '') : raw;

  if (!Array.isArray(source)) {
    return [];
  }

  return source
    .map(row => {
      const cells = typeof row === 'string' ? row.split('|').map(cell => cell.trim()) : Array.isArray(row) ? row : null;

      if (cells) {
        return Object.fromEntries(columns.map((col, i) => [col.key, cells[i] ?? '']));
      }

      return row && typeof row === 'object' ? (row as Record<string, unknown>) : null;
    })
    .filter((row): row is Record<string, unknown> => row !== null);
}

/** "1 200", "1200,5" and 1200 are all numbers; anything else is not. */
function toNumber(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value !== 'string') {
    return null;
  }

  const compact = value.replace(/\s/g, '');

  if (/^-?\d+(,\d+)?$/.test(compact)) {
    return Number(compact.replace(',', '.'));
  }

  return /^-?\d*\.?\d+$/.test(compact) ? Number(compact) : null;
}

/** A locale `Intl` knows, else English: a mistyped page language must not take the page down. */
function intlLocale(locale?: string): string {
  try {
    return locale && Intl.NumberFormat.supportedLocalesOf([locale]).length ? locale : 'en';
  } catch {
    return 'en';
  }
}

export function formatNumber(value: number, column: ITableColumn, locale?: string): string {
  // Without `decimals` a whole amount has none ("1 200 ₴"); any other keeps what the number or currency style gives.
  const fraction =
    column.decimals !== null
      ? { minimumFractionDigits: column.decimals, maximumFractionDigits: column.decimals }
      : Number.isInteger(value)
        ? { minimumFractionDigits: 0, maximumFractionDigits: 0 }
        : {};

  if (column.format === 'currency' && column.currency) {
    try {
      return new Intl.NumberFormat(intlLocale(locale), {
        style: 'currency',
        currency: column.currency,
        ...fraction
      }).format(value);
    } catch {
      // An unknown currency code: show the number and the code as typed.
      return `${new Intl.NumberFormat(intlLocale(locale), fraction).format(value)} ${column.currency}`;
    }
  }

  return new Intl.NumberFormat(intlLocale(locale), fraction).format(value);
}

export function formatCell(value: unknown, column: ITableColumn, ctx: ILocaleContext): ITableCell {
  if (column.format === 'link') {
    const record = value && typeof value === 'object' ? (value as Record<string, unknown>) : null;
    const row = record && 'url' in record ? record : null;
    const url = row ? text(row.url, ctx) : text(value, ctx);
    const label = (row ? text(row.label, ctx) : '') || column.linkText || url;
    const href = resolveItemHref(url, ctx);

    return href ? { kind: 'link', text: label, href, url } : { kind: 'text', text: row ? label : '' };
  }

  if (column.format === 'number' || column.format === 'currency') {
    const number = toNumber(pickLocale(value, ctx.locale, ctx.fallback, ''));

    if (number !== null) {
      return { kind: 'text', text: formatNumber(number, column, ctx.locale) };
    }
  }

  return { kind: 'text', text: text(value, ctx) };
}
