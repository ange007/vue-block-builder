/** The tags a header may use: the six heading levels and a paragraph (a big line that is not a heading). */
export const HEADING_TAGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p'] as const;

export type HeadingTag = (typeof HEADING_TAGS)[number];

/** The visual size 1-6 of a header, from its saved `size` (`3`, `'3'` or `'h3'`); 3 when it is not a size. */
export function headingSize(raw: unknown): number {
  const n = parseInt(String(raw ?? 3).replace(/^h/i, ''), 10);

  return Math.min(6, Math.max(1, Number.isFinite(n) ? n : 3));
}

/**
 * The tag of a header. A saved `tag` (one of HEADING_TAGS) is used as it is; without one the tag follows the
 * size (`h` + size), which is what every header saved before the tag existed rendered.
 */
export function headingTag(size: number, tag?: unknown): HeadingTag {
  const chosen = typeof tag === 'string' ? tag.toLowerCase() : '';

  return (HEADING_TAGS as readonly string[]).includes(chosen) ? (chosen as HeadingTag) : (`h${size}` as HeadingTag);
}

const SIZE_EM = ['2em', '1.5em', '1.17em', '1em', '0.83em', '0.67em'];

/**
 * The look of size `size` for a tag that is not the matching `h<size>`: the browser's own heading sizes, since the
 * element no longer brings them. Empty for the default tag, so those pages render exactly as before.
 */
export function headingLookStyle(size: number, tag: HeadingTag): Record<string, string> {
  if (tag === `h${size}`) {
    return {};
  }

  return { 'font-size': SIZE_EM[size - 1], 'font-weight': 'bold' };
}
