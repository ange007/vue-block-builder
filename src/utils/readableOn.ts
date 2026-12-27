const LIGHT_THEME_VAR = /^var\(\s*--[\w-]*?(light|white|warning|info)\s*[,)]/i;

/**
 * Readable label colour for a given fill: white or dark ink by WCAG relative luminance, so a `solid`
 * button without an explicit `text-color` stays legible on light fills (a constant `#fff` is not).
 */
export function readableOn(background: string): string {
  // A theme variant arrives as `var(--bs-light)`: its value is the host's and unknown here (and on the
  // server), but which end of the scale it sits on is not — light, white, warning and info are light
  // fills in every Bootstrap-derived palette, and white on them is unreadable.
  if (typeof background === 'string' && LIGHT_THEME_VAR.test(background.trim())) {
    return '#1f1a17';
  }

  const rgb = parseColor(background);

  if (!rgb) {
    return '#fff';
  }

  const channel = (value: number): number => {
    const v = value / 255;

    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };

  const luminance = 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);

  // Threshold is derived: white and dark ink have equal contrast where (L + 0.05)^2 = 1.05 * (L_ink + 0.05).
  // For #1f1a17 (L = 0.0106) that is L = 0.202; above it dark ink wins, below it white wins.
  return luminance > 0.202 ? '#1f1a17' : '#fff';
}

/** '#rgb' | '#rrggbb' | 'rgb(r, g, b)' -> [r, g, b]; null on parse failure. */
function parseColor(value: string): [number, number, number] | null {
  if (typeof value !== 'string') {
    return null;
  }

  const text = value.trim();

  if (text.startsWith('#')) {
    const hex = text.slice(1);
    const full =
      hex.length === 3
        ? hex
            .split('')
            .map(c => c + c)
            .join('')
        : hex;

    if (full.length !== 6 || /[^0-9a-f]/i.test(full)) {
      return null;
    }

    return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
  }

  const match = text.match(/rgba?\(([^)]+)\)/i);

  if (!match) {
    return null;
  }

  const parts = match[1].split(',').map(p => parseFloat(p.trim()));

  return parts.length >= 3 ? [parts[0], parts[1], parts[2]] : null;
}
