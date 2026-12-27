/**
 * Picks a legible text colour for an authored background.
 *
 * A section background set without a text colour inherits the page ink, which is unreadable when
 * page and section disagree on lightness (e.g. a light heading on a pale section in the dark theme).
 * The ink is derived from the WCAG relative luminance of the background, the measure the contrast
 * check itself uses.
 *
 * Only plain colours (`#rgb`, `#rrggbb`, `rgb()`, `rgba()`) are handled; gradients, `currentColor`,
 * CSS variables and anything else return `null`: a guess would look authored while being arbitrary.
 */

const DARK_INK = '#111827';
const LIGHT_INK = '#f8fafc';

type Rgb = { r: number; g: number; b: number };

const DARK_LUMINANCE = relativeLuminance(parseColor(DARK_INK) as Rgb);
const LIGHT_LUMINANCE = relativeLuminance(parseColor(LIGHT_INK) as Rgb);

/** sRGB channel → linear, per WCAG 2.1 relative luminance. */
function channel(value: number): number {
  const c = value / 255;

  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function parseColor(input: unknown): { r: number; g: number; b: number; a: number } | null {
  if (typeof input !== 'string') {
    return null;
  }

  const value = input.trim().toLowerCase();

  const short = value.match(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/);

  if (short) {
    return {
      r: parseInt(short[1] + short[1], 16),
      g: parseInt(short[2] + short[2], 16),
      b: parseInt(short[3] + short[3], 16),
      a: 1
    };
  }

  const long = value.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/);

  if (long) {
    return {
      r: parseInt(long[1], 16),
      g: parseInt(long[2], 16),
      b: parseInt(long[3], 16),
      a: 1
    };
  }

  const rgb = value.match(/^rgba?\(([^)]+)\)$/);

  if (rgb) {
    const parts = rgb[1]
      .split(/[,\s/]+/)
      .filter(Boolean)
      .map(Number);

    if (parts.length >= 3 && parts.slice(0, 3).every(n => Number.isFinite(n))) {
      return {
        r: parts[0],
        g: parts[1],
        b: parts[2],
        a: parts.length > 3 && Number.isFinite(parts[3]) ? parts[3] : 1
      };
    }
  }

  return null;
}

export function relativeLuminance(color: { r: number; g: number; b: number }): number {
  return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
}

export function readableOn(background: unknown): string | null {
  const color = parseColor(background);

  if (!color) {
    return null;
  }

  // A background you can see through is not a background: the ink has to work against whatever is
  // behind it, which this function cannot know. Inheriting is the honest answer.
  if (color.a < 0.9) {
    return null;
  }

  // Compare the actual contrast of both inks instead of a luminance threshold: the inks are not pure
  // black and white, so a fixed crossover would pick the weaker one on mid tones.
  const luminance = relativeLuminance(color);

  return contrastRatio(luminance, DARK_LUMINANCE) >= contrastRatio(luminance, LIGHT_LUMINANCE) ? DARK_INK : LIGHT_INK;
}

function contrastRatio(a: number, b: number): number {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export default readableOn;
