// CSS helpers shared by BaseElement and the element modules. Nothing here may
// import BaseElement (it imports these).
// @ts-ignore
import * as _ from 'lodash-es';
import { isBrowser } from '../ssr';

export const RESPONSIVE_KEYS = new Set<string>([
  'padding',
  'margin',
  'columns',
  'gap',
  'min-height',
  'content-max-width',
  'image-position',
  'content-align',
  'size',
  'font-size',
  'line-height',
  'letter-spacing',
  'text-align',
  'button-size',
  'hidden',
  'classes'
]);

export function isResponsiveKey(key: string): boolean {
  return RESPONSIVE_KEYS.has(key);
}

function rgbToHex(raw: string, defaultValue: any): any {
  const m = raw.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);

  if (m) {
    const aMatch = raw.match(/rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([0-9.]+)\s*\)/i);

    if (aMatch && parseFloat(aMatch[1]) === 0) {
      return defaultValue;
    }

    const hex = (n: string) => Number(n).toString(16).padStart(2, '0');

    return '#' + hex(m[1]) + hex(m[2]) + hex(m[3]);
  }

  if (raw === 'transparent') {
    return defaultValue;
  }

  return raw;
}

/**
 * Normalize a value returned by `getComputedStyle().getPropertyValue()` to the
 * shape expected by edit-form inputs:
 *   - color/*-color → 6-digit hex (#rrggbb); transparent/rgba(...,0) → defaultValue
 *   - "Npx" → N (number)
 *   - bare numeric ("400") → number
 *   - other (keywords like "none", "auto") → as-is
 */
export function normalizeCssValue(key: string, raw: string, defaultValue: any = null): any {
  if (raw == null) {
    return defaultValue;
  }

  raw = String(raw).trim();

  if (raw === '') {
    return defaultValue;
  }

  if (key === 'color' || key.endsWith('color')) {
    return rgbToHex(raw, defaultValue);
  }

  if (raw.endsWith('px')) {
    const n = parseFloat(raw);

    return Number.isFinite(n) ? n : defaultValue;
  }

  if (/^-?\d+(\.\d+)?$/.test(raw)) {
    return parseFloat(raw);
  }

  return raw;
}

/** Computed-style read of `key` from the element bound to `view` (SSR-safe). */
export function readComputedValue(view: any, key: string, defaultValue: any = null): any {
  if (!isBrowser) {
    return defaultValue;
  }

  const el = view?.$el as HTMLElement | undefined;

  if (!el || el.nodeType !== 1) {
    return defaultValue;
  }

  const computed = typeof window !== 'undefined' && window.getComputedStyle ? window.getComputedStyle(el) : null;

  if (!computed) {
    return defaultValue;
  }

  return normalizeCssValue(key, computed.getPropertyValue(key), defaultValue);
}

export function readUnitValueOf(
  object: Record<string, unknown>,
  key: string,
  { unit = 'px', defaultValue = null, hasNull = false }: { unit?: string; defaultValue?: any; hasNull?: boolean } = {}
) {
  const value = _.get(object, key, defaultValue);

  if (!Number.isInteger(value) && !value) {
    return hasNull ? null : undefined;
  }

  return `${value}${unit}`;
}
