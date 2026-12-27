import type { TBaseElementStructure } from '../../core/interfaces';

/**
 * Schema helpers for design-variant definitions (see ISectionVariant): a role-tagged child ("slot") and a plain
 * structural child ("block"). No `id` fields: the element constructor generates fresh uuids on insertion.
 */

export function slot(identifier: string, role: string, main: Record<string, unknown> = {}): TBaseElementStructure {
  return {
    identifier,
    props: { role },
    data: { main }
  };
}

export function block(
  identifier: string,
  main: Record<string, unknown>,
  additional: Record<string, unknown> = {}
): TBaseElementStructure {
  return {
    identifier,
    data: { main, additional }
  };
}

/** Multi-lang text value in the two locales the library ships. */
export function ml(en: string, uk: string): Record<string, string> {
  return { en, uk };
}

/** Neutral inline-SVG image placeholder (data URI, no asset pipeline dependency) for variants with an image slot. */
export const IMAGE_PLACEHOLDER =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">' +
      '<rect width="640" height="480" rx="24" fill="#e5e7eb"/>' +
      '<circle cx="216" cy="176" r="48" fill="#cbd5e1"/>' +
      '<path d="M96 400 L256 240 L368 352 L448 272 L544 368 L544 400 Z" fill="#cbd5e1"/>' +
      '</svg>'
  );
