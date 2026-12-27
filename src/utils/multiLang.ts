/**
 * The text of a multi-language value (`{ en, uk }`) for the page language: the exact locale, then the fallback
 * locale, then the first non-empty entry. A plain value (string, array) is returned as it is.
 */
export function pickLocale(value: unknown, locale?: string, fallback?: string, defaultValue?: unknown): unknown {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return value;
  }

  const byLocale = value as Record<string, unknown>;

  if (locale && byLocale[locale] != null) {
    return byLocale[locale];
  }

  if (fallback && byLocale[fallback] != null) {
    return byLocale[fallback];
  }

  return Object.values(byLocale).find(v => v != null) ?? defaultValue;
}
