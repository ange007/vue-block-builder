const RGB_RE = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i;

/**
 * Parses #rgb / #rrggbb / rgb() / rgba() into [r,g,b] (0-255).
 * Returns null for unparseable input or fully-transparent colors
 * (alpha === 0). Names like "red" not supported — feed CSS computed
 * values which always come back as rgb()/rgba().
 */
export function parseColor(input: string): [number, number, number] | null {
  if (!input) {
    return null;
  }

  const trimmed = input.trim();

  if (trimmed.startsWith('#')) {
    const clean = trimmed.slice(1);

    if (clean.length === 3) {
      return [parseInt(clean[0] + clean[0], 16), parseInt(clean[1] + clean[1], 16), parseInt(clean[2] + clean[2], 16)];
    }

    if (clean.length === 6) {
      return [parseInt(clean.slice(0, 2), 16), parseInt(clean.slice(2, 4), 16), parseInt(clean.slice(4, 6), 16)];
    }

    return null;
  }

  const m = trimmed.match(RGB_RE);

  if (m) {
    const alpha = m[4] !== undefined ? parseFloat(m[4]) : 1;

    if (alpha === 0) {
      return null;
    }

    return [Math.round(parseFloat(m[1])), Math.round(parseFloat(m[2])), Math.round(parseFloat(m[3]))];
  }

  return null;
}

function toLinear(c: number): number {
  const s = c / 255;

  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(r: number, g: number, b: number): number {
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function toHex(r: number, g: number, b: number): string {
  const h = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');

  return `#${h(r)}${h(g)}${h(b)}`;
}

/**
 * Suggest an accessible foreground meeting `targetRatio` (default WCAG AA 4.5:1) against `bg`, changed
 * as little as possible: blends fg toward black (light bg) or white (dark bg) and binary-searches the
 * smallest blend that clears the target, so the hue is broadly preserved. Returns `#rrggbb`, or null
 * when inputs are unparseable or the target is already met.
 */
export function suggestAccessibleColor(fg: string, bg: string, targetRatio = 4.5): string | null {
  const fgRgb = parseColor(fg);
  const bgRgb = parseColor(bg);

  if (!fgRgb || !bgRgb) {
    return null;
  }

  const current = getContrastRatio(fg, bg);

  if (current != null && current >= targetRatio) {
    return null; // already accessible — no recommendation needed
  }

  const bgLum = relativeLuminance(...bgRgb);
  // Light background → darken the text toward black; dark background →
  // lighten toward white. (0.4 rather than 0.5 biases toward darkening,
  // which reads better against the common light-surface case.)
  const endpoint: [number, number, number] = bgLum > 0.4 ? [0, 0, 0] : [255, 255, 255];

  const lerp = (t: number): [number, number, number] => [
    fgRgb[0] + (endpoint[0] - fgRgb[0]) * t,
    fgRgb[1] + (endpoint[1] - fgRgb[1]) * t,
    fgRgb[2] + (endpoint[2] - fgRgb[2]) * t
  ];

  // Binary-search the smallest blend factor t∈[0,1] that meets the target.
  let lo = 0;
  let hi = 1;
  let best: [number, number, number] | null = null;

  // The endpoint (pure black/white) gives max contrast in this direction;
  // if even that can't reach the target the pair is unfixable by fg alone.
  if ((getContrastRatio(toHex(...endpoint), bg) ?? 0) < targetRatio) {
    return toHex(...endpoint); // best achievable — still an improvement
  }

  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    const candidate = lerp(mid);

    if ((getContrastRatio(toHex(...candidate), bg) ?? 0) >= targetRatio) {
      best = candidate;
      hi = mid;
    } else {
      lo = mid;
    }
  }

  return best ? toHex(...best) : toHex(...endpoint);
}

/**
 * WCAG 2.1 contrast ratio between two CSS color strings.
 * Accepts #rgb / #rrggbb / rgb() / rgba(). Returns a value in [1, 21],
 * or null if either color is unparseable / transparent.
 */
export function getContrastRatio(fg: string, bg: string): number | null {
  const fgRgb = parseColor(fg);
  const bgRgb = parseColor(bg);

  if (!fgRgb || !bgRgb) {
    return null;
  }

  const L1 = relativeLuminance(...fgRgb);
  const L2 = relativeLuminance(...bgRgb);
  const lighter = Math.max(L1, L2);
  const darker = Math.min(L1, L2);

  return (lighter + 0.05) / (darker + 0.05);
}

export type WCAGLevel = 'AAA' | 'AA' | 'AA-large' | 'fail';

/**
 * WCAG 2.1 conformance level for normal-weight body text.
 *  - AAA      : ratio >= 7
 *  - AA       : ratio >= 4.5
 *  - AA-large : ratio >= 3   (only valid for >= 18pt, or 14pt bold)
 *  - fail     : below 3
 */
export function checkWCAG(ratio: number | null): WCAGLevel {
  if (ratio == null) {
    return 'fail';
  }

  if (ratio >= 7) {
    return 'AAA';
  }

  if (ratio >= 4.5) {
    return 'AA';
  }

  if (ratio >= 3) {
    return 'AA-large';
  }

  return 'fail';
}
