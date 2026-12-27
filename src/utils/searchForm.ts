import { pickLocale } from './multiLang';
import { safeUrl } from '../core/sanitize';
import { isExternalUrl } from './links';

export interface ISearchOption {
  value: string;
  label: string;
}

/** A field of the search section, as the schema holds it, ready to render. */
export interface ISearchField {
  key: string;
  label: string;
  placeholder: string;
  /** `text`, `select`, `autocomplete`, or the name of a registered input plugin. */
  type: string;
  required: boolean;
  requiredMessage: string;
  /** Static options (select, autocomplete). */
  options: ISearchOption[];
  /** Options from an endpoint: the URL, the query parameter that carries the typed text, and how to read the rows. */
  optionsUrl: string;
  queryParam: string;
  resultPath: string;
  valueKey: string;
  labelKey: string;
  minChars: number;
}

export const BUILT_IN_FIELD_TYPES = ['text', 'select', 'autocomplete'];

const PLACEHOLDER = /\{([A-Za-z0-9_.-]+)\}/g;

export const readPath = (source: unknown, path: string): unknown =>
  path
    .split('.')
    .filter(Boolean)
    .reduce<unknown>(
      (node, key) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[key] : undefined),
      source
    );

const text = (value: unknown): string => (value == null ? '' : String(value).trim());

/**
 * Static options as an author types them (one per line, `value|label`, or just `value`) or as a schema holds
 * them (`[{ value, label }]`, `['a', 'b']`).
 */
export function parseStaticOptions(raw: unknown): ISearchOption[] {
  const rows: unknown[] = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? raw.split(/\r?\n/).filter(line => line.trim() !== '')
      : [];

  return rows
    .map((row): ISearchOption | null => {
      if (row && typeof row === 'object') {
        const value = text((row as any).value ?? (row as any).label);

        return value ? { value, label: text((row as any).label) || value } : null;
      }

      const [value, ...rest] = String(row).split('|');
      const cleaned = value.trim();

      return cleaned ? { value: cleaned, label: rest.join('|').trim() || cleaned } : null;
    })
    .filter((option): option is ISearchOption => option !== null);
}

/** The fields a section holds; a row without a key is dropped. `locale` picks the language of `{ en, uk }` texts. */
export function normalizeSearchFields(raw: unknown, locale?: string, fallback?: string): ISearchField[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const t = (value: unknown): string => text(pickLocale(value, locale, fallback, ''));

  return raw
    .filter(row => row && typeof row === 'object' && text((row as any).key))
    .map((row: any) => ({
      key: text(row.key),
      label: t(row.label),
      placeholder: t(row.placeholder),
      type: text(row.type) || 'text',
      required: !!row.required,
      requiredMessage: t(row['required-message'] ?? row.requiredMessage),
      options: parseStaticOptions(row.options),
      optionsUrl: text(row['options-url']),
      queryParam: text(row['query-param']) || 'q',
      resultPath: text(row['result-path']),
      valueKey: text(row['value-key']) || 'value',
      labelKey: text(row['label-key']) || 'label',
      minChars: Math.max(0, parseInt(row['min-chars'], 10) || 2)
    }));
}

/** Rows of an endpoint's answer as options. A row may be a string, or an object read through `valueKey` / `labelKey`. */
export function readOptionRows(payload: unknown, valueKey: string, labelKey: string): ISearchOption[] {
  if (!Array.isArray(payload)) {
    return [];
  }

  return payload
    .map((row): ISearchOption | null => {
      if (row && typeof row === 'object') {
        const value = text(readPath(row, valueKey) ?? readPath(row, labelKey));

        return value ? { value, label: text(readPath(row, labelKey)) || value } : null;
      }

      const value = text(row);

      return value ? { value, label: value } : null;
    })
    .filter((option): option is ISearchOption => option !== null);
}

/** The `{name}` placeholders of a template, in order. */
export const placeholdersOf = (template: string): string[] =>
  [...template.matchAll(PLACEHOLDER)].map(match => match[1]);

/**
 * The template with every `{name}` replaced by its URL-encoded value, or null when a value is empty: the template
 * cannot describe this search.
 */
export function fillTemplate(template: string, values: Record<string, string>): string | null {
  if (placeholdersOf(template).some(name => !text(values[name]))) {
    return null;
  }

  return template.replace(PLACEHOLDER, (_match, name: string) => encodeURIComponent(text(values[name])));
}

/** What the builder itself puts into a template: `{locale}` is the page language. */
export interface ISearchUrlContext {
  locale?: string;
}

/**
 * The first template, in order, whose placeholders all have a value: `/{locale}/{service}/{settlement}`, then the
 * fallback `/{locale}/{service}`. Null when none does (or none is given).
 *
 * `{locale}` is reserved: it is always the page language of `context`, never the value of a field that happens to be
 * keyed `locale` (an author could not tell which of the two a URL would get).
 */
export function resolveSearchUrl(
  templates: string[],
  values: Record<string, string>,
  context: ISearchUrlContext = {}
): string | null {
  const filled = { ...values, locale: text(context.locale) };

  for (const template of templates.map(t => t.trim()).filter(Boolean)) {
    const url = fillTemplate(template, filled);

    if (url !== null) {
      return url;
    }
  }

  return null;
}

/** The submit templates of a section: the main one, then the fallbacks (one per line, in order of preference). */
export function submitTemplates(main: unknown, fallbacks: unknown): string[] {
  const lines = Array.isArray(fallbacks) ? fallbacks : String(fallbacks ?? '').split(/\r?\n/);

  return [text(main), ...lines.map(text)].filter(Boolean);
}

export { isExternalUrl };

/** What a field reports as its value: a string, or an object carrying `value` (`{ value, label }`) reduced to that. */
export function plainValue(value: unknown): string {
  const plain =
    value && typeof value === 'object' && 'value' in (value as Record<string, unknown>)
      ? (value as Record<string, unknown>).value
      : value;

  return plain == null ? '' : String(plain);
}

/** Go to a URL: through the host router when there is one and the address is internal, else by the location. */
export function navigateTo(url: string, router?: { push?: (to: string) => unknown } | null): void {
  const target = safeUrl(url);

  if (!target) {
    return;
  }

  if (router && typeof router.push === 'function' && !isExternalUrl(target)) {
    router.push(target);

    return;
  }

  window.location.assign(target);
}
